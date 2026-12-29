/**
 * Free data first (docs/patterns/run-budget.md): τ²-bench ships its own published runs, four trials per task with
 * GPT-4.1 as the simulated user, inside the release (data/tau2/results/final). This reads the retail ones inside the
 * τ²-bench image with the network off, keeps the 40 test tasks, trims each conversation to what the lab's summariser
 * needs, and summarises them with the same code as our own runs. No model calls.
 *
 *   pnpm --filter sim-lab import:public   → src/traces/public.json
 */
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { TAU2_IMAGE } from '../sim/tau2'
import { summariseResults, type RawResults } from '../src/lib/summary'
import type { PublicAgent } from '../src/lib/analysis'
import { RETAIL_TEST } from './record-grid'

const LAB = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Published list prices at the time of those runs, $ per million tokens, for the cost column only. */
const PRICES: Record<string, { inPerM: number; outPerM: number }> = {
  'gpt-4.1-2025-04-14': { inPerM: 2, outPerM: 8 },
  'gpt-4.1-mini-2025-04-14': { inPerM: 0.4, outPerM: 1.6 },
  'o4-mini-2025-04-16': { inPerM: 1.1, outPerM: 4.4 },
  'claude-3-7-sonnet-20250219': { inPerM: 3, outPerM: 15 },
}

// Runs inside the image: reads each published retail file and prints one compact JSON document.
const PY = `
import glob, json, os, sys
test = set(sys.argv[1].split(','))
out = []
for f in sorted(glob.glob('/opt/tau2/data/tau2/results/final/*_retail_*.json')):
    d = json.load(open(f))
    info = d.get('info', {})
    agent = (info.get('agent_info') or {}).get('llm') or os.path.basename(f).split('_retail_')[0]
    user = (info.get('user_info') or {}).get('llm') or ''
    sims = []
    for s in d['simulations']:
        if str(s['task_id']) not in test:
            continue
        msgs = []
        first_user = True
        for m in s.get('messages', []):
            role = m.get('role')
            if role not in ('assistant', 'user', 'tool'):
                continue
            content = ''
            if role == 'user' and first_user:
                content, first_user = (m.get('content') or ''), False
            msgs.append({'role': role, 'content': content, 'tool_calls': [{'name': 'x'}] * len(m.get('tool_calls') or []), 'usage': m.get('usage')})
        ri = s.get('reward_info') or {}
        sims.append({'task_id': str(s['task_id']), 'trial': s.get('trial', 0), 'termination_reason': s.get('termination_reason', ''), 'duration': s.get('duration') or 0,
                     'reward_info': {'reward': ri.get('reward', 0), 'db_check': ri.get('db_check')}, 'messages': msgs})
    out.append({'file': os.path.basename(f), 'agent': agent, 'user': user, 'simulations': sims})
print(json.dumps(out))
`

const r = spawnSync('docker', ['run', '--rm', '--network', 'none', '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--tmpfs', '/tmp', '--entrypoint', 'python', TAU2_IMAGE, '-c', PY, RETAIL_TEST.join(',')], { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 })
if (r.status !== 0) throw new Error(`import failed: ${r.stderr.slice(-1500)}`)
const files = JSON.parse(r.stdout.slice(r.stdout.indexOf('['))) as { file: string; agent: string; user: string; simulations: RawResults['simulations'] }[]

const agents: (PublicAgent & { file: string })[] = files.map((f) => {
  const p = PRICES[f.agent] ?? { inPerM: 0, outPerM: 0 }
  const u = PRICES[f.user] ?? { inPerM: 0, outPerM: 0 }
  return { file: f.file, agent: f.agent, user: f.user, runs: summariseResults({ simulations: f.simulations }, p, u).runs }
})
writeFileSync(
  join(LAB, 'src', 'traces', 'public.json'),
  JSON.stringify({ source: 'τ²-bench 2.0.0 release, data/tau2/results/final (Sierra, MIT)', tasks: RETAIL_TEST, agents }) + '\n',
)
for (const a of agents) console.log(`${a.file}: ${a.runs.length} runs, ${a.runs.filter((x) => x.pass).length} passed (agent ${a.agent}, user ${a.user})`)
