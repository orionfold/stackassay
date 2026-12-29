/**
 * Run one task in the sandbox from the command line.
 *   tsx sandbox/try.ts <harness> <model> "<prompt>" [--offline]
 */
import { HARNESSES } from './harnesses'
import { runInSandbox } from './sandbox'

const args = process.argv.slice(2).filter((a) => a !== '--')
const offline = args.includes('--offline')
const [harness, model, prompt] = args.filter((a) => a !== '--offline')
const spec = HARNESSES[harness ?? '']
if (!spec || !model || !prompt) {
  console.error(`usage: try <${Object.keys(HARNESSES).join('|')}> <model> "<prompt>" [--offline]`)
  process.exit(1)
}
const r = await runInSandbox(spec, { prompt, model, network: offline ? 'none' : 'egress', timeoutMs: 240_000 })
console.log(`exit ${r.exitCode}${r.timedOut ? ' (timed out)' : ''} in ${r.durationMs} ms · run ${r.runId}`)
console.log('--- stdout ---\n' + r.stdout.slice(-4000))
if (r.stderr.trim()) console.log('--- stderr ---\n' + r.stderr.slice(-2000))
