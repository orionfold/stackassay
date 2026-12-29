/**
 * Record Experiment 1 (turn-end arena) on the clips from fetch:clips.
 *
 *   pnpm --filter voice-lab record:turn [-- --limit 20]
 *
 * Smart Turn v3.2 runs locally (onnxruntime-node). Whisper base.en (transformers.js) transcribes each clip, then three
 * judges get the same question about the transcript through the model bridge (:8787 must be running):
 * Jev 1.14 and GPT-6 Luna Decisions via OpenRouter's Decisions API, Haiku 5.5 via a direct chat call.
 * Calls run one at a time so latencies are not inflated by our own concurrency. Results: src/traces/turn.json.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { env, pipeline } from '@huggingface/transformers'
import * as ort from 'onnxruntime-node'
import { smartTurnFeatures, wavToFloat32 } from '../src/turn/smart-turn'
import { haikuJudge, JUDGE_QUESTION, judgeState, parsePercent } from '../src/turn/judges'
import type { Clip, JudgeId, JudgeResult, TurnRecord } from '../src/traces/types'

const CACHE = new URL('../.cache/', import.meta.url).pathname
const OUT = new URL('../src/traces/turn.json', import.meta.url)
const BRIDGE = 'http://127.0.0.1:8787'
const args = process.argv.slice(2).filter((a) => a !== '--')
const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : Infinity

env.cacheDir = `${CACHE}models/`
const clips = (JSON.parse(readFileSync(new URL('../src/traces/clips.json', import.meta.url), 'utf8')) as { clips: Clip[] }).clips.slice(0, limit)
const prev: TurnRecord[] = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { records: TurnRecord[] }).records : []
const done = new Map(prev.map((r) => [r.id, r]))

const session = await ort.InferenceSession.create(`${CACHE}smart-turn-v3.2-cpu.onnx`, { executionMode: 'sequential', intraOpNumThreads: 1, interOpNumThreads: 1 })
const stt = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base.en', { dtype: 'fp32' })

async function post(path: string, body: unknown) {
  const t = performance.now()
  const r = await fetch(`${BRIDGE}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const json = (await r.json()) as Record<string, unknown>
  return { json, ms: Math.round(performance.now() - t), ok: r.ok }
}

async function decisionJudge(model: string, transcript: string): Promise<JudgeResult> {
  const { json, ms, ok } = await post('/api/decisions', { model, state: judgeState(transcript), questions: { finished: { type: 'noul', instructions: JUDGE_QUESTION } } })
  const noul = (json.response as { answers?: { finished?: { noul?: number } } } | undefined)?.answers?.finished?.noul
  const meta = json.meta as { costUsd?: number } | undefined
  return { p: ok && typeof noul === 'number' ? noul : null, ms, costUsd: meta?.costUsd ?? null, raw: JSON.stringify(ok ? (json.response as { answers?: unknown })?.answers : json).slice(0, 300) }
}

async function chatJudge(transcript: string): Promise<JudgeResult> {
  const { json, ms, ok } = await post('/api/or-turn', { model: 'anthropic/claude-haiku-5.5', effort: 'none', ...haikuJudge(transcript) })
  const text = typeof json.text === 'string' ? json.text : JSON.stringify(json)
  return { p: ok ? parsePercent(text) : null, ms, costUsd: (json.meta as { costUsd?: number } | undefined)?.costUsd ?? null, raw: text.slice(0, 300) }
}

let n = 0
for (const c of clips) {
  n++
  if (done.has(c.id)) continue
  const audio = wavToFloat32(readFileSync(`${CACHE}clips/${c.id}.wav`))

  let t = performance.now()
  const features = await smartTurnFeatures(audio)
  const featureMs = performance.now() - t
  t = performance.now()
  const out = await session.run({ input_features: new ort.Tensor('float32', features, [1, 80, 800]) })
  const modelMs = performance.now() - t
  const p = Number(Object.values(out)[0].data[0])

  t = performance.now()
  const res = (await stt(audio)) as { text: string }
  const sttMs = performance.now() - t
  const transcript = res.text.trim()

  const judges: Record<JudgeId, JudgeResult> = {
    jev: await decisionJudge('typesafe/jev-1.14', transcript),
    luna: await decisionJudge('openai/gpt-6-luna-decisions', transcript),
    haiku: await chatJudge(transcript),
  }
  const rec: TurnRecord = { id: c.id, complete: c.complete, smartTurn: { p: round(p, 4), featureMs: round(featureMs, 1), modelMs: round(modelMs, 1) }, transcript, sttMs: Math.round(sttMs), judges }
  done.set(c.id, rec)
  writeFileSync(OUT, JSON.stringify({ judgeQuestion: JUDGE_QUESTION, records: [...done.values()] }, null, 1) + '\n')
  const f = (x: number | null) => (x === null ? ' -- ' : x.toFixed(2))
  console.log(`[${n}/${clips.length}] ${c.complete ? 'done ' : 'cont.'} st=${p.toFixed(2)} jev=${f(judges.jev.p)} luna=${f(judges.luna.p)} haiku=${f(judges.haiku.p)}  "${transcript.slice(0, 60)}"`)
}

function round(x: number, d: number) {
  return Math.round(x * 10 ** d) / 10 ** d
}
