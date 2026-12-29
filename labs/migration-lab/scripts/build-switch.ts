/**
 * Experiments 7 and 8, from stored answers only (free and offline).
 *
 * Request breaks (7): the request cases (`cases/requests`, one request feature added to a case every model passed)
 * answered four times by all eleven models (`requests/records`). A cell is rejected when the endpoint refused every
 * call, and a break is a feature the old model passed on every trial that the new model rejected or failed on every
 * trial.
 *
 * Switching provider (8): every retiring model against every successor, the vendor's own and the other two vendors',
 * and each current model against the other vendors' current models (a switch made for a better model, with no
 * retirement behind it), on the 100-case suite (`records/`) and on the request cases. The lab's grader and sorting rule, no new calls.
 *
 * Run: `pnpm --filter migration-lab build:switch`. Writes `src/traces/switch.json`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { kindOf, verdictOf } from '../src/lib/analysis'
import { type Check, passes, type StoredAnswer } from '../src/lib/grade'
import type { Kind, Switch } from '../src/traces/types'
import { ADAPTED, FEATURES } from './build-request-cases'

const root = join(import.meta.dirname, '..')
const json = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'))

/** Each model, its vendor, and for a retiring model the successor its vendor names. */
const MODELS: Switch['models'] = [
  {
    id: 'anthropic/claude-sonnet-4.5',
    label: 'Claude Sonnet 4.5',
    vendor: 'Anthropic',
    successor: 'anthropic/claude-sonnet-5.5',
  },
  {
    id: 'google/gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    vendor: 'Google',
    successor: 'google/gemini-3.8-flash',
  },
  {
    id: 'google/gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
    vendor: 'Google',
    successor: 'google/gemini-3.5-flash-lite',
  },
  {
    id: 'openai/gpt-5-mini',
    label: 'GPT-5 mini',
    vendor: 'OpenAI',
    successor: 'openai/gpt-6.1-terra',
  },
  {
    id: 'openai/gpt-5-nano',
    label: 'GPT-5 nano',
    vendor: 'OpenAI',
    successor: 'openai/gpt-6-luna',
  },
  {
    id: 'openai/gpt-4o-mini',
    label: 'GPT-4o mini',
    vendor: 'OpenAI',
    successor: 'openai/gpt-6-luna',
  },
  {
    id: 'anthropic/claude-sonnet-5.5',
    label: 'Claude Sonnet 5.5',
    vendor: 'Anthropic',
  },
  {
    id: 'google/gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    vendor: 'Google',
  },
  {
    id: 'google/gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    vendor: 'Google',
  },
  { id: 'openai/gpt-6.1-terra', label: 'GPT-6.1 Terra', vendor: 'OpenAI' },
  { id: 'openai/gpt-6-luna', label: 'GPT-6 Luna', vendor: 'OpenAI' },
]
const OLD = MODELS.filter((m) => m.successor)
const NEW = MODELS.filter((m) => !m.successor)
const KINDS: Kind[] = ['held', 'regression', 'unsteady', 'noise', 'fixed', 'better-unsteady', 'fails-both']
const TRIALS = 4

interface Cell {
  passed: number
  rejected: number
  trials: number
  /** Trials that stopped at the reply limit. */
  cut: number
}
interface Raw {
  task?: string
  case?: string
  name?: string
  model: string
  infraError?: boolean
  answer?: StoredAnswer & { finish?: string }
  costUsd?: number
  usd?: number
  recordedAt?: string
  at?: string
}

/** Passes per model and case for one folder of records, graded by the lab's grader. */
function grade(dir: string, cases: { id: string; checks: Check[] }[]) {
  const cells = new Map<string, Map<string, Cell>>()
  let calls = 0
  let usd = 0
  let on = ''
  for (const f of readdirSync(join(root, dir)).filter((x) => x.endsWith('.jsonl'))) {
    for (const text of readFileSync(join(root, dir, f), 'utf8')
      .split('\n')
      .filter(Boolean)) {
      const l = JSON.parse(text) as Raw
      const model = l.name ?? l.model
      const id = String(l.task ?? l.case)
      const c = cases.find((x) => x.id === id)
      if (!c) throw new Error(`${dir}/${f}: no case ${id}`)
      const m = cells.get(model) ?? new Map<string, Cell>()
      const cell = m.get(id) ?? { passed: 0, rejected: 0, trials: 0, cut: 0 }
      cell.trials++
      if (l.infraError || !l.answer) cell.rejected++
      else {
        if (passes(c.checks, l.answer)) cell.passed++
        if (l.answer.finish === 'length') cell.cut++
      }
      m.set(id, cell)
      cells.set(model, m)
      calls++
      usd += Number(l.costUsd ?? l.usd ?? 0)
      const at = String(l.recordedAt ?? l.at ?? '').slice(0, 10)
      if (at > on) on = at
    }
  }
  return { cells, calls, usd: Math.round(usd * 100) / 100, on }
}

const suite: { id: string; checks: Check[] }[] = [...json('cases/triage.json'), ...json('cases/tools.json')]
const requestCases: { id: string; title: string; checks: Check[] }[] = json('cases/requests/requests.json')
const s = grade('records', suite)
const r = grade('requests/records', requestCases)

const features: Switch['features'] = FEATURES.map((f) => ({
  id: f.id,
  title: f.title,
  on: f.on,
  guides: f.guides,
  cells: Object.fromEntries(MODELS.map((m) => [m.id, r.cells.get(m.id)!.get(`request-${f.id}`)!])),
}))

/** The adapted arm: the reply-limit cases with the request changed, on the models that failed them. */
const adaptedCases: { id: string; title: string; checks: Check[] }[] = json('cases/adapted/adapted.json')
const ad = grade('requests/adapted', adaptedCases)
const adapted: Switch['adapted'] = {
  calls: ad.calls,
  usd: ad.usd,
  cases: ADAPTED.map((f) => ({
    id: f.id,
    title: f.title,
    fixes: f.fixes,
    cells: Object.fromEntries([...ad.cells].map(([model, m]) => [model, m.get(`adapted-${f.id}`)!])),
  })),
}

/** What a request feature does when the old model's request is sent to the new model. */
function requestBreak(f: Switch['features'][number], from: string, to: string): 'rejected' | 'cut' | 'failed' | null {
  const a = f.cells[from]
  const b = f.cells[to]
  if (a.passed !== a.trials || b.passed > 0) return null
  return b.rejected === b.trials ? 'rejected' : b.cut === b.trials ? 'cut' : 'failed'
}

/** A retiring model to every successor, then each current model to the other vendors' current models. */
const ROUTES = [...OLD.flatMap((o) => NEW.map((n) => [o, n] as const)), ...NEW.flatMap((o) => NEW.filter((n) => n.vendor !== o.vendor).map((n) => [o, n] as const))]
const pairs: Switch['pairs'] = ROUTES.map(([o, n]) => {
  const counts = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>
  const lost: string[] = []
  let before = 0
  let after = 0
  for (const c of suite) {
    const a = s.cells.get(o.id)!.get(c.id)!
    const b = s.cells.get(n.id)!.get(c.id)!
    const kind = kindOf(a, b)
    counts[kind]++
    if (kind === 'regression') lost.push(c.id)
    before += a.passed
    after += b.passed
  }
  const breaks = features.flatMap((f) => {
    const how = requestBreak(f, o.id, n.id)
    return how ? [{ feature: f.id, how }] : []
  })
  return {
    from: o.id,
    to: n.id,
    sameVendor: o.vendor === n.vendor,
    named: o.successor === n.id,
    latest: !o.successor,
    verdict: verdictOf({ counts, trials: TRIALS }),
    lost,
    unsteady: counts.unsteady,
    noise: counts.noise,
    fixed: counts.fixed,
    passRate: {
      before: before / (suite.length * TRIALS),
      after: after / (suite.length * TRIALS),
    },
    breaks,
  }
})

/** Lines of every record file in a folder. */
const lines = (dir: string): (Raw & { rejected?: boolean; error?: string })[] =>
  readdirSync(join(root, dir))
    .filter((x) => x.endsWith('.jsonl'))
    .flatMap((f) => readFileSync(join(root, dir, f), 'utf8').split('\n').filter(Boolean).map((t) => JSON.parse(t) as Raw & { rejected?: boolean; error?: string }))

/**
 * The Stack's request rules (`swap adapt`): each request break a rule answers, replayed with the request changed.
 * The records keep the case's id, and the answer is graded by that case's own checks.
 */
const RULE_OF: Record<string, Switch['rules']['rows'][number]['rule']> = { prefill: 'prefill', 'tool-required': 'forced tool', 'tool-named': 'forced tool', 'max-tokens': 'reply limit', 'tool-max-tokens': 'reply limit' }
const ru = grade('requests/rules', requestCases)
const rules: Switch['rules'] = {
  calls: ru.calls,
  usd: ru.usd,
  rows: MODELS.flatMap((m) =>
    FEATURES.flatMap((f) => {
      const cell = ru.cells.get(m.id)?.get(`request-${f.id}`)
      if (!cell) return []
      if (!RULE_OF[f.id]) throw new Error(`requests/rules: no rule is known for ${f.id}`)
      return [{ model: m.id, feature: f.id, rule: RULE_OF[f.id], passed: cell.passed, trials: cell.trials }]
    }),
  ),
}

/** The sampling features on two vendors' own APIs: Anthropic's Messages API, and Google Cloud's Vertex AI. */
const DIRECT: (Switch['direct']['models'][number] & { name: string })[] = [
  { name: 'haiku-5.5-direct', id: 'anthropic/claude-haiku-5.5', label: 'Claude Haiku 5.5', api: 'Anthropic’s API' },
  { name: 'sonnet-5.5-direct', id: 'anthropic/claude-sonnet-5.5', label: 'Claude Sonnet 5.5', api: 'Anthropic’s API' },
  { name: 'gemini-3.8-flash-vertex', id: 'google/gemini-3.8-flash', label: 'Gemini 3.8 Flash', api: 'Vertex AI' },
  { name: 'gemini-3.5-flash-lite-vertex', id: 'google/gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', api: 'Vertex AI' },
]
const DIRECT_FEATURES = ['control', 'temperature', 'top-p', 'stop', 'seed', 'penalties', 'tool-control', 'tool-temperature']
const dl = lines('requests/direct')
const directCell = (name: string, feature: string): Switch['direct']['features'][number]['cells'][string] => {
  const c = requestCases.find((x) => x.id === `request-${feature}`)!
  const mine = dl.filter((l) => l.name === name && l.task === c.id)
  if (!mine.length) throw new Error(`requests/direct: ${name} has no record of ${c.id}`)
  const passed = mine.filter((l) => !l.rejected && !l.infraError && l.answer && passes(c.checks, l.answer)).length
  // The API's own sentence, without the status in front of it.
  const reason = (mine.find((l) => l.error)?.error ?? '').replace(/^HTTP \d+: /, '')
  if (mine.every((l) => l.rejected)) return { state: 'rejected', passed: 0, trials: mine.length, reason }
  if (mine.every((l) => l.infraError && /^not sent/.test(l.error ?? ''))) return { state: 'not sent', passed: 0, trials: mine.length }
  if (mine.some((l) => l.rejected || l.infraError)) throw new Error(`requests/direct: ${name} answered ${c.id} on some trials and not on others`)
  return { state: 'answered', passed, trials: mine.length }
}
const direct: Switch['direct'] = {
  recordedOn: dl.map((l) => String(l.recordedAt ?? '').slice(0, 10)).sort().at(-1)!,
  calls: dl.filter((l) => !/^not sent/.test(l.error ?? '')).length,
  trials: 2,
  usd: Math.round(dl.reduce((n, l) => n + Number(l.costUsd ?? 0), 0) * 100) / 100,
  models: DIRECT.map(({ id, label, api }) => ({ id, label, api })),
  features: DIRECT_FEATURES.map((id) => ({ id, title: FEATURES.find((f) => f.id === id)!.title, cells: Object.fromEntries(DIRECT.map((m) => [m.id, directCell(m.name, id)])) })),
}

const out: Switch = {
  recordedOn: r.on,
  trials: TRIALS,
  requests: { cases: requestCases.length, calls: r.calls, usd: r.usd },
  suite: { cases: suite.length, calls: s.calls },
  models: MODELS,
  features,
  adapted,
  rules,
  direct,
  pairs,
}
writeFileSync(join(root, 'src', 'traces', 'switch.json'), JSON.stringify(out, null, 1) + '\n')
const cross = pairs.filter((p) => !p.sameVendor && !p.latest)
const latest = pairs.filter((p) => p.latest)
console.log(
  `switch.json: ${r.calls} request calls ($${r.usd}); ${pairs.length} pairs, ${cross.length} across vendors (${cross.filter((p) => p.verdict === 'go').length} go, ${cross.filter((p) => p.verdict === 'no-go').length} no-go, ${cross.filter((p) => p.verdict === 'none').length} no verdict); ${latest.length} between current models (${latest.filter((p) => p.verdict === 'go').length} go, ${latest.filter((p) => p.verdict === 'no-go').length} no-go)`,
)
