/**
 * The lab's recording, built from what is on file: the raw answers in `records/` (one line per call) and the
 * Model migration Stack's reports in `reports/` (its grading of those answers, one file per pair, and what a single
 * run of each model would have shown). Nothing is graded here; the lab's test checks the reports against the rule
 * they state. Run: `pnpm --filter migration-lab build:traces`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { recordLines, type RecordLine } from '../src/lib/record-line'
import type { CaseRow, Kind, Pair, Recording, SideRow, Totals } from '../src/traces/types'

const root = join(import.meta.dirname, '..')
const json = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'))

/** The pairs, in order of retirement, with the dates read on the vendors' deprecation pages on 2026-11-29. */
const PAIRS: { file: string; vendor: string; retires: string }[] = [
  { file: 'claude-sonnet-4.5--claude-sonnet-5.5', vendor: 'Anthropic', retires: '2026-11-30' },
  { file: 'gemini-2.5-pro--gemini-3.8-flash', vendor: 'Google', retires: '2026-12-01' },
  { file: 'gemini-2.5-flash--gemini-3.5-flash-lite', vendor: 'Google', retires: '2026-12-01' },
  { file: 'gpt-5-mini--gpt-6.1-terra', vendor: 'OpenAI', retires: '2026-12-11' },
  { file: 'gpt-5-nano--gpt-6-luna', vendor: 'OpenAI', retires: '2026-12-11' },
  { file: 'gpt-4o-mini--gpt-6-luna', vendor: 'OpenAI', retires: '2027-01-14' },
]

const LABELS: Record<string, string> = {
  'anthropic/claude-sonnet-4.5': 'Claude Sonnet 4.5',
  'anthropic/claude-sonnet-5.5': 'Claude Sonnet 5.5',
  'google/gemini-2.5-pro': 'Gemini 2.5 Pro',
  'google/gemini-3.8-flash': 'Gemini 3.8 Flash',
  'google/gemini-2.5-flash': 'Gemini 2.5 Flash',
  'google/gemini-3.5-flash-lite': 'Gemini 3.5 Flash-Lite',
  'openai/gpt-5-mini': 'GPT-5 mini',
  'openai/gpt-6.1-terra': 'GPT-6.1 Terra',
  'openai/gpt-5-nano': 'GPT-5 nano',
  'openai/gpt-6-luna': 'GPT-6 Luna',
  'openai/gpt-4o-mini': 'GPT-4o mini',
}

type Line = RecordLine
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

/** One answer as a reader would see it: the tool call with its arguments, or the text. */
function show(a: Line['answer']): string {
  if (a.toolCalls?.length) return a.toolCalls.map((t) => `${t.name}(${clip(JSON.stringify(t.args ?? {}), 140)})`).join(' then ')
  return clip(a.text ?? '', 320) || '(empty)'
}

const records = new Map<string, Line[]>()
let calls = 0
let usd = 0
let recordedOn = ''
let engine = ''
for (const f of readdirSync(join(root, 'records')).filter((x) => x.endsWith('.jsonl'))) {
  const lines: Line[] = recordLines(readFileSync(join(root, 'records', f), 'utf8'))
  records.set(lines[0].model, lines)
  calls += lines.length
  usd += lines.reduce((s, l) => s + (l.usd ?? 0), 0)
  for (const l of lines) if (l.at.slice(0, 10) > recordedOn) recordedOn = l.at.slice(0, 10)
  engine = lines[0].stack
}

interface SuiteCase {
  id: string
  messages: { role: string; content: string }[]
  checks: { type: string; name?: string }[]
  expected: { text: string }
}
const suite: SuiteCase[] = [...json('cases/triage.json'), ...json('cases/tools.json')]

interface Single {
  pairs: { current: string; candidate: string; passesPerTrial: { current: number[]; candidate: number[] }; apparentLossesOneRunEach: { min: number; max: number; all16: number[] } }[]
}
const single: Single = json('reports/single-run.json')

function answers(model: string, id: string): SideRow['answers'] {
  const seen = new Map<string, number>()
  for (const l of records.get(model)!.filter((x) => x.case === id)) seen.set(show(l.answer), (seen.get(show(l.answer)) ?? 0) + 1)
  return [...seen.entries()].sort((a, b) => b[1] - a[1]).map(([text, n]) => ({ text, n }))
}

interface ReportTotals {
  model: string
  passRate: number
  refusals: number
  shape: { jsonBare: number; jsonFenced: number; jsonInProse: number }
  usd: number
  usdPerCall: number
  medianMs: number
  outTokensPerCall: number
}
function totals(t: ReportTotals): Totals {
  return { model: t.model, label: LABELS[t.model], passRate: t.passRate, refusals: t.refusals, shape: { bare: t.shape.jsonBare, fenced: t.shape.jsonFenced, inProse: t.shape.jsonInProse }, usd: t.usd, usdPerCall: t.usdPerCall, medianMs: t.medianMs, outTokens: t.outTokensPerCall }
}

interface ReportCase {
  id: string
  kind: Kind
  current: Omit<SideRow, 'answers'>
  candidate: Omit<SideRow, 'answers'>
}
const KINDS: Kind[] = ['held', 'regression', 'unsteady', 'noise', 'fixed', 'better-unsteady', 'fails-both']

const pairs: Pair[] = PAIRS.map((p) => {
  const r = json(`reports/${p.file}.json`).reports[0].report
  const key = (m: string) => m.replace('/', '-')
  const one = single.pairs.find((s) => s.current === key(r.current.model) && s.candidate === key(r.candidate.model))!
  const cases: CaseRow[] = (r.cases as ReportCase[]).map((c) => {
    const s = suite.find((x) => x.id === c.id)!
    const tool = s.checks.find((k) => k.type === 'tool')
    return {
      id: c.id,
      set: c.id.startsWith('triage') ? 'triage' : 'tools',
      ask: clip(s.messages.find((m) => m.role === 'user')!.content, 400),
      want: tool ? `calls ${tool.name}` : s.expected.text,
      kind: c.kind,
      before: { ...c.current, answers: answers(r.current.model, c.id) },
      after: { ...c.candidate, answers: answers(r.candidate.model, c.id) },
    }
  })
  const counts = Object.fromEntries(KINDS.map((k) => [k, r.counts[k] as number])) as Record<Kind, number>
  return {
    id: p.file,
    retires: p.retires,
    vendor: p.vendor,
    current: totals(r.current),
    candidate: totals(r.candidate),
    trials: r.trials,
    counts,
    verdict: r.verdict,
    reason: r.reason,
    notes: r.notes,
    cases,
    oneRun: { current: one.passesPerTrial.current, candidate: one.passesPerTrial.candidate, apparentLosses: one.apparentLossesOneRunEach.all16, min: one.apparentLossesOneRunEach.min, max: one.apparentLossesOneRunEach.max },
  }
})

const recording: Recording = { recordedOn, engine, cases: suite.length, trials: 4, calls, usd: Math.round(usd * 100) / 100, pairs }
writeFileSync(join(root, 'src', 'traces', 'recording.json'), JSON.stringify(recording) + '\n')
console.log(`recording.json: ${pairs.length} pairs, ${calls} calls, $${recording.usd}`)
