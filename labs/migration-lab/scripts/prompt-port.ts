/**
 * Experiment 4, prompt port: does a rewritten system prompt win back the cases a successor lost, and what does it
 * break? Two steps here, with the paid replay between them run by the Model migration Stack.
 *
 *   port   For each successor that got a no-go and each suite it lost cases in, a porter model rewrites the suite's
 *          system prompt for that successor. Two arms: `blind` (the porter sees the prompt, the tools and the model's
 *          name) and `informed` (it also sees each lost case: the request, what the retiring model did, what the
 *          successor did). Only the system prompt changes; cases, tools and checks stay as they are. The porter runs
 *          on the Claude Code subscription through the model bridge (tools off), so this step is not metered.
 *          Writes `ports/<arm>/<model>/<suite>.json` (the ported cases) and `ports/ports.json` (what the porter was
 *          sent and what it wrote).
 *   build  Grades the successors' answers on the ported cases (`ports/<arm>/records/<model>.jsonl`, recorded with
 *          the Stack's `swap baseline --cases ports/<arm>/<model>`) with the lab's own grader, against the same
 *          checks, and writes `src/traces/prompt-port.json`.
 *
 * Run: `pnpm --filter migration-lab exec tsx scripts/prompt-port.ts port|build` (bridge running for `port`).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { passes, type Check, type StoredAnswer } from '../src/lib/grade'
import { recordLines } from '../src/lib/record-line'

const root = join(import.meta.dirname, '..')
const json = <T>(p: string): T => JSON.parse(readFileSync(join(root, p), 'utf8')) as T
const BRIDGE = process.env.BRIDGE_URL ?? 'http://127.0.0.1:8787'
const PORTER = 'claude-sonnet-5-5'

export const ARMS = ['blind', 'informed'] as const
export type Arm = (typeof ARMS)[number]
const SUITES = ['tools', 'triage'] as const
type Suite = (typeof SUITES)[number]

/** The pairs that got a no-go, by report file. Two share a successor: its port is written once, from both. */
const NO_GO = ['gemini-2.5-flash--gemini-3.5-flash-lite', 'gpt-5-nano--gpt-6-luna', 'gpt-4o-mini--gpt-6-luna']

interface Case {
  id: string
  title: string
  messages: { role: string; content: string }[]
  tools?: { function: { name: string; description: string } }[]
  checks: Check[]
  expected: StoredAnswer
}
interface Side {
  trials: number
  passed: number
  reasons: string[]
}
interface PairReport {
  current: { model: string }
  candidate: { model: string }
  cases: { id: string; current: Side; candidate: Side }[]
}

const report = (file: string) => json<{ reports: { report: PairReport }[] }>(`reports/${file}.json`).reports[0].report
const key = (model: string) => model.replace('/', '-')
const suiteOf = (id: string): Suite => (id.startsWith('tools-') ? 'tools' : 'triage')
/** A case the retiring model passed on every trial and the successor failed on every trial. */
const lost = (c: PairReport['cases'][number]) => c.current.trials > 0 && c.current.passed === c.current.trials && c.candidate.trials > 0 && c.candidate.passed === 0

/** Each no-go successor with the cases it lost, over every pair it is the successor in. */
function successors(): { model: string; from: string[]; lost: { id: string; reasons: string[] }[] }[] {
  const out = new Map<string, { model: string; from: string[]; lost: Map<string, string[]> }>()
  for (const f of NO_GO) {
    const r = report(f)
    const s = out.get(r.candidate.model) ?? { model: r.candidate.model, from: [], lost: new Map<string, string[]>() }
    s.from.push(r.current.model)
    for (const c of r.cases.filter(lost)) s.lost.set(c.id, c.candidate.reasons)
    out.set(r.candidate.model, s)
  }
  return [...out.values()].map((s) => ({ model: s.model, from: s.from, lost: [...s.lost].map(([id, reasons]) => ({ id, reasons })) }))
}

const SYSTEM = `You port prompts between language models. You are given the system prompt an application sends today, written for a model that is being retired, and the name of the model that replaces it. Rewrite the system prompt so the application behaves on the new model as it did on the old one.

Rules:
- Only the system prompt changes. The user messages, the tools and their descriptions, and the output format stay exactly as they are.
- Keep every instruction and every definition the prompt has. You may add, reorder and reword. Do not remove a requirement.
- Write general instructions. Do not name a specific user request, file, person or answer from an example.
- Reply with the new system prompt between <prompt> and </prompt> and nothing else.`

function porterPrompt(arm: Arm, model: string, suite: Suite, cases: Case[], lostHere: { id: string; reasons: string[] }[]): string {
  const system = cases[0].messages[0].content
  const tools = new Map<string, string>()
  for (const c of cases) for (const t of c.tools ?? []) tools.set(t.function.name, t.function.description)
  const parts = [`The new model: ${model}`, `The system prompt today:\n<prompt>\n${system}\n</prompt>`]
  if (tools.size) parts.push(`The tools the application may offer (each request offers 30 of them):\n${[...tools].map(([n, d]) => `- ${n}: ${d}`).join('\n')}`)
  if (arm === 'informed') {
    const byId = new Map(cases.map((c) => [c.id, c]))
    parts.push(
      `Requests the old model handled correctly on every trial and the new model got wrong on every trial:\n${lostHere
        .map(({ id, reasons }) => {
          const c = byId.get(id)!
          const did = c.expected.toolCalls?.length ? `called ${c.expected.toolCalls[0].name}` : `answered ${c.expected.text}`
          return `- Request: ${c.messages.at(-1)!.content}\n  The old model ${did}.\n  The new model: ${[...new Set(reasons)].join('; ')}.`
        })
        .join('\n')}`,
    )
  }
  return parts.join('\n\n')
}

async function ask(prompt: string): Promise<string> {
  const r = await fetch(`${BRIDGE}/api/turn`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: PORTER, effort: 'low', system: SYSTEM, prompt }) })
  if (!r.ok) throw new Error(`bridge ${r.status}: ${await r.text()}`)
  const text = ((await r.json()) as { text: string }).text
  const m = /<prompt>\s*([\s\S]*?)\s*<\/prompt>/.exec(text)
  if (!m) throw new Error(`the porter did not return a prompt: ${text.slice(0, 200)}`)
  return m[1]
}

async function port(): Promise<void> {
  const log: unknown[] = []
  for (const s of successors()) {
    for (const suite of SUITES) {
      const lostHere = s.lost.filter((l) => suiteOf(l.id) === suite)
      // A suite the successor lost nothing in keeps its prompt: there is nothing to win back.
      if (!lostHere.length) continue
      const cases = json<Case[]>(`cases/${suite}.json`)
      for (const arm of ARMS) {
        const prompt = porterPrompt(arm, s.model, suite, cases, lostHere)
        const ported = await ask(prompt)
        const dir = join(root, 'ports', arm, key(s.model))
        mkdirSync(dir, { recursive: true })
        writeFileSync(join(dir, `${suite}.json`), JSON.stringify(cases.map((c) => ({ ...c, messages: [{ role: 'system', content: ported }, ...c.messages.slice(1)] })), null, 1) + '\n')
        log.push({ arm, model: s.model, suite, lost: lostHere.map((l) => l.id), porter: PORTER, sent: prompt, before: cases[0].messages[0].content, after: ported })
        console.log(`${arm} ${s.model} ${suite}: ${cases[0].messages[0].content.length} to ${ported.length} characters`)
      }
    }
  }
  writeFileSync(join(root, 'ports', 'ports.json'), JSON.stringify({ at: new Date().toISOString().slice(0, 10), porter: PORTER, via: 'the Claude Code subscription, tools off', system: SYSTEM, ports: log }, null, 1) + '\n')
}

/** A case under one arm: the successor's passes before the port and after it, of the same number of trials. */
export interface PortedCase {
  id: string
  /** Lost before the port: the retiring model passed every trial and the successor none. */
  lost: boolean
  before: number
  after: number
  trials: number
}

function build(): void {
  const cells: unknown[] = []
  const ports = json<{ at: string; porter: string; ports: { arm: Arm; model: string; suite: Suite; before: string; after: string }[] }>('ports/ports.json')
  for (const s of successors()) {
    for (const arm of ARMS) {
      const file = join(root, 'ports', arm, 'records', `${key(s.model)}.jsonl`)
      if (!existsSync(file)) throw new Error(`${file} is missing: record it with the Stack's swap baseline first`)
      const after = recordLines(readFileSync(file, 'utf8'))
      const before = recordLines(readFileSync(join(root, 'records', `${key(s.model)}.jsonl`), 'utf8'))
      const suites = ports.ports.filter((p) => p.arm === arm && p.model === s.model).map((p) => p.suite)
      const lostIds = new Set(s.lost.map((l) => l.id))
      const cases: PortedCase[] = suites
        .flatMap((suite) => json<Case[]>(`cases/${suite}.json`))
        .map((c) => {
          const graded = (lines: typeof after) => lines.filter((l) => l.case === c.id).map((l) => passes(c.checks, l.answer))
          const [b, a] = [graded(before), graded(after)]
          return { id: c.id, lost: lostIds.has(c.id), before: b.filter(Boolean).length, after: a.filter(Boolean).length, trials: a.length }
        })
      const usd = after.reduce((n, l) => n + (l.usd ?? 0), 0)
      cells.push({ arm, model: s.model, from: s.from, suites, cases, usd: +usd.toFixed(4), calls: after.length })
    }
  }
  writeFileSync(join(root, 'src', 'traces', 'prompt-port.json'), JSON.stringify({ at: ports.at, porter: ports.porter, ports: ports.ports.map(({ arm, model, suite, before, after }) => ({ arm, model, suite, before, after })), cells }, null, 1) + '\n')
  console.log(`wrote src/traces/prompt-port.json: ${cells.length} cells`)
}

const cmd = process.argv[2]
if (cmd === 'port') await port()
else if (cmd === 'build') build()
else throw new Error('usage: prompt-port.ts port|build')
