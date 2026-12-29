/**
 * Record Experiment 2 (backchannel or interruption?).
 *
 *   pnpm --filter voice-lab record:barge
 *
 * Each utterance is synthesised with a macOS voice (`say`, rotating voices), converted to 16 kHz WAV with ffmpeg,
 * transcribed by Whisper base.en, then classified by the phrase-list rule and by three judges through the model bridge
 * (:8787): Jev 1.14 and GPT-6 Luna Decisions (Decisions API) and Haiku 5.5 (chat). One call at a time.
 * Results: src/traces/barge.json.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { env, pipeline } from '@huggingface/transformers'
import { BARGE_QUESTION, bargeState, haikuBarge } from '../src/barge/judges'
import { ruleIsBackchannel, UTTERANCES } from '../src/barge/utterances'
import { parsePercent } from '../src/turn/judges'
import { wavToFloat32 } from '../src/turn/smart-turn'
import type { BargeRecord, JudgeId, JudgeResult } from '../src/traces/types'

const CACHE = new URL('../.cache/', import.meta.url).pathname
const DIR = `${CACHE}barge/`
const OUT = new URL('../src/traces/barge.json', import.meta.url)
const BRIDGE = 'http://127.0.0.1:8787'
const VOICES = ['Samantha', 'Daniel', 'Eddy (English (US))', 'Flo (English (US))', 'Reed (English (UK))', 'Sandy (English (US))', 'Shelley (English (UK))', 'Rocko (English (US))']

env.cacheDir = `${CACHE}models/`
mkdirSync(DIR, { recursive: true })
const stt = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base.en', { dtype: 'fp32' })

async function post(path: string, body: unknown) {
  const t = performance.now()
  const r = await fetch(`${BRIDGE}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  return { json: (await r.json()) as Record<string, unknown>, ms: Math.round(performance.now() - t), ok: r.ok }
}

async function decision(model: string, agent: string, transcript: string): Promise<JudgeResult> {
  const { json, ms, ok } = await post('/api/decisions', { model, state: bargeState(agent, transcript), questions: { interrupt: { type: 'noul', instructions: BARGE_QUESTION } } })
  const noul = (json.response as { answers?: { interrupt?: { noul?: number } } } | undefined)?.answers?.interrupt?.noul
  return { p: ok && typeof noul === 'number' ? noul : null, ms, costUsd: (json.meta as { costUsd?: number } | undefined)?.costUsd ?? null, raw: JSON.stringify(ok ? (json.response as { answers?: unknown })?.answers : json).slice(0, 300) }
}

async function haiku(agent: string, transcript: string): Promise<JudgeResult> {
  const { json, ms, ok } = await post('/api/or-turn', { model: 'anthropic/claude-haiku-5.5', effort: 'none', ...haikuBarge(agent, transcript) })
  const text = typeof json.text === 'string' ? json.text : JSON.stringify(json)
  return { p: ok ? parsePercent(text) : null, ms, costUsd: (json.meta as { costUsd?: number } | undefined)?.costUsd ?? null, raw: text.slice(0, 300) }
}

const records: BargeRecord[] = []
for (const [i, u] of UTTERANCES.entries()) {
  const voice = VOICES[i % VOICES.length]
  const wav = `${DIR}${u.id}.wav`
  if (!existsSync(wav)) {
    const aiff = `${DIR}${u.id}.aiff`
    const s = spawnSync('say', ['-v', voice, '-o', aiff, u.user])
    if (s.status !== 0) throw new Error(`say failed for ${u.id}: ${s.stderr}`)
    const f = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', aiff, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav])
    if (f.status !== 0) throw new Error(`ffmpeg failed for ${u.id}: ${f.stderr}`)
  }
  const audio = wavToFloat32(readFileSync(wav))
  const t = performance.now()
  const transcript = ((await stt(audio)) as { text: string }).text.trim()
  const sttMs = Math.round(performance.now() - t)
  const judges: Record<JudgeId, JudgeResult> = {
    jev: await decision('typesafe/jev-1.14', u.agent, transcript),
    luna: await decision('openai/gpt-6-luna-decisions', u.agent, transcript),
    haiku: await haiku(u.agent, transcript),
  }
  const rec: BargeRecord = { id: u.id, label: u.label, user: u.user, voice, audioMs: Math.round((audio.length / 16000) * 1000), transcript, sttMs, rule: !ruleIsBackchannel(transcript), judges }
  records.push(rec)
  const f = (x: number | null) => (x === null ? ' -- ' : x.toFixed(2))
  console.log(`${u.id} ${u.label.padEnd(11)} "${u.user}" → "${transcript}"  rule=${rec.rule ? 'stop' : 'go  '} jev=${f(judges.jev.p)} luna=${f(judges.luna.p)} haiku=${f(judges.haiku.p)}`)
}
writeFileSync(OUT, JSON.stringify({ question: BARGE_QUESTION, records }, null, 1) + '\n')
