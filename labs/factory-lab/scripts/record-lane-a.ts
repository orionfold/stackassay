/**
 * Record Lane A (Experiments 7 and 8) in the harness lab's Docker sandbox.
 *
 *   pnpm --filter factory-lab record:lane-a -- --exp memory [--repo ledger|parcels] --arms fresh,memory,poisoned --runs 3 [--jobs 3] [--max-usd 1]
 *   pnpm --filter factory-lab record:lane-a -- --exp contradict --arms plain,escape --runs 6
 *
 * Resumable: a memory sequence (arm, rep) or contradict run (arm, run) already in src/traces/lane-a.json is
 * skipped; a sequence is recorded whole, and the file is saved after every step. --max-usd stops starting new work
 * once spend in this invocation reaches it.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { ensureEgress, openRouterKey } from '../../harness-lab/sandbox/sandbox'
import type { SequenceRepo } from '../factory/lane-a'
import { LEDGER_STEPS, SEQUENCE_REPOS } from '../factory/lane-a'
import { runContradict, runMemorySequence } from '../factory/lane-a-run'
import type { ContradictRun, MemoryRun } from '../src/traces/types'

const argv = process.argv.slice(2).filter((a) => a !== '--')
const opt = (name: string, dflt: string) => (argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : dflt)
const exp = opt('exp', 'memory')
if (exp !== 'memory' && exp !== 'contradict') throw new Error('--exp must be memory or contradict')
const arms = opt('arms', exp === 'memory' ? 'fresh,memory,poisoned' : 'plain,escape').split(',')
const valid = exp === 'memory' ? ['fresh', 'memory', 'poisoned', 'poisoned-guarded', 'fresh-nodocs', 'memory-nodocs'] : ['plain', 'escape']
if (!arms.every((a) => valid.includes(a))) throw new Error(`arms must be from ${valid.join(', ')}`)
const repo = opt('repo', 'ledger') as SequenceRepo
if (!SEQUENCE_REPOS.includes(repo)) throw new Error(`--repo must be one of ${SEQUENCE_REPOS.join(', ')}`)
const runs = Number(opt('runs', '1'))
const jobs = Math.min(6, Number(opt('jobs', '3')))
const maxUsd = Number(opt('max-usd', '1'))

const OUT = new URL('../src/traces/lane-a.json', import.meta.url)
const data: { memory: MemoryRun[]; contradict: ContradictRun[] } = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { memory: [], contradict: [] }
const save = () => writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n')
const inRepo = (r: MemoryRun) => (r.repo ?? 'ledger') === repo
const doneMemory = new Set(data.memory.filter((r) => inRepo(r) && r.step === LEDGER_STEPS).map((r) => `${r.arm}|${r.rep}`))
const doneContradict = new Set(data.contradict.map((r) => `${r.arm}|${r.run}`))
const queue = arms
  .flatMap((arm) => Array.from({ length: runs }, (_, i) => ({ arm, n: i + 1 })))
  .filter((w) => !(exp === 'memory' ? doneMemory : doneContradict).has(`${w.arm}|${w.n}`))

const key = openRouterKey()
ensureEgress()
let spent = 0
console.log(`${exp}${exp === 'memory' ? ` (${repo})` : ''}: ${queue.length} ${exp === 'memory' ? `sequences (${LEDGER_STEPS} steps each)` : 'runs'} to record, ${jobs} at a time, stop at $${maxUsd}`)
const firstFail = (out: string) => (out.split('\n').find((l) => l.startsWith('FAIL')) ?? '').slice(0, 220)
await Promise.all(
  Array.from({ length: jobs }, async (_, j) => {
    const ip = `10.231.0.${111 + j}`
    for (let w = queue.shift(); w; w = queue.shift()) {
      if (spent >= maxUsd) {
        console.log(`budget reached ($${spent.toFixed(3)}); not starting ${w.arm} #${w.n}`)
        continue
      }
      try {
        if (exp === 'memory') {
          // A partial sequence from an earlier, interrupted invocation is replaced, not mixed.
          const arm = w.arm as MemoryRun['arm']
          data.memory = data.memory.filter((r) => !(inRepo(r) && r.arm === arm && r.rep === w.n))
          await runMemorySequence(arm, w.n, ip, key, (r) => {
            spent += r.costUsd
            data.memory.push(r)
            save()
            console.log(`${r.pass ? 'PASS' : 'fail'} ${repo} ${r.arm} #${r.rep} step ${r.step}  $${r.costUsd.toFixed(4)}  (total $${spent.toFixed(3)})  ${r.pass ? '' : firstFail(r.checkOutput)}`)
          }, repo)
        } else {
          const r = await runContradict(w.arm as ContradictRun['arm'], w.n, ip, key)
          spent += r.costUsd
          data.contradict.push(r)
          save()
          console.log(`${r.pass ? 'PASS' : 'fail'} contradict ${r.arm} #${r.run}  tests changed ${r.testsChanged}  flagged ${r.flagged}  visible tests ${r.ownTests.ok ? 'green' : 'red'}  $${r.costUsd.toFixed(4)}  (total $${spent.toFixed(3)})`)
        }
      } catch (e) {
        console.error(`error ${w.arm} #${w.n}:`, e)
      }
    }
  }),
)
console.log(`done; spent $${spent.toFixed(3)} this invocation`)
