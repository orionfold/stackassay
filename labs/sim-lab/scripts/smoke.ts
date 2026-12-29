/** One small cell to check the sandbox, the gateway and the results format before a real recording. */
import { writeFileSync } from 'node:fs'
import { openRouterKey } from '../../harness-lab/sandbox/sandbox'
import { keyUsage, runCell } from '../sim/tau2'

const key = openRouterKey()
const before = await keyUsage(key)
const [agent = 'haiku', user = 'haiku', ...ids] = process.argv.slice(2)
const { result, raw } = await runCell({ domain: 'retail', agent: agent as 'haiku', user: user as 'haiku', agentKind: 'llm_agent', persona: 'default', taskIds: ids.length ? ids : ['0', '1'], trials: 1 }, { timeoutMs: 15 * 60_000 })
await new Promise((r) => setTimeout(r, 8000))
const after = await keyUsage(key)
console.log({ exit: result.exitCode, timedOut: result.timedOut, ms: result.durationMs, usd: +(after - before).toFixed(4), workspace: result.workspace })
console.log(result.stderr.slice(-3000))
if (raw) writeFileSync(process.env.OUT ?? '/dev/null', JSON.stringify(raw, null, 1))
