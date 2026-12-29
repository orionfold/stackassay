/**
 * Record Experiment 3 (talker and thinker): every scenario × setup × run, one at a time, in real time.
 *
 *   pnpm --filter voice-lab record:duplex [-- --runs 3]
 *
 * Thinker and talker are Haiku 5.5 through the model bridge's direct OpenRouter route (:8787), effort none.
 * Cancelling a call aborts the HTTP request, which the bridge passes on to OpenRouter. Results: src/traces/duplex.json.
 */
import { writeFileSync } from 'node:fs'
import { SCENARIOS } from '../src/duplex/scenarios'
import { ARCHS, runScenario, type CallModel, type DuplexRun } from '../src/duplex/sim'

const args = process.argv.slice(2).filter((a) => a !== '--')
const runs = args.includes('--runs') ? Number(args[args.indexOf('--runs') + 1]) : 3
const MODEL = 'anthropic/claude-haiku-5.5'

const callModel: CallModel = async ({ system, prompt }, signal) => {
  const r = await fetch('http://127.0.0.1:8787/api/or-turn', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, effort: 'none', system, prompt }),
    signal,
  })
  const json = (await r.json()) as { text?: string; error?: string; meta?: { costUsd?: number } }
  if (!r.ok || typeof json.text !== 'string') throw new Error(json.error ?? `bridge ${r.status}`)
  return { text: json.text, costUsd: json.meta?.costUsd ?? null }
}

const out: DuplexRun[] = []
for (let run = 1; run <= runs; run++) {
  for (const scn of SCENARIOS) {
    for (const arch of ARCHS) {
      const r = await runScenario(scn, arch, callModel, run)
      out.push(r)
      writeFileSync(new URL('../src/traces/duplex.json', import.meta.url), JSON.stringify({ model: MODEL, runs: out }, null, 1) + '\n')
      console.log(
        `run ${run} ${scn.id.padEnd(12)} ${arch.padEnd(15)} first=${r.firstResponseMs ?? '-'}ms change=${r.changeResponseMs ?? '-'}ms correct=${r.correct} orphans=${r.orphans} mention=${r.mentioned.toFixed(2)} total=${(r.totalMs / 1000).toFixed(1)}s${r.error ? ' ERROR ' + r.error : ''}`,
      )
    }
  }
}
