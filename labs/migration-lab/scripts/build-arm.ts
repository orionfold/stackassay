/**
 * Experiment 6, the Stack as an arm. The lab's records were made and graded by the Model migration Stack, so the
 * arm asks whether its grading holds: every stored answer is graded again by the lab's own grader (`src/lib/grade.ts`,
 * no shared code), the lab's rule sorts the cases and calls the verdicts, and both are compared with the Stack's
 * reports. Free and offline. Run: `pnpm --filter migration-lab build:arm`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { kindOf, verdictOf } from '../src/lib/analysis'
import { type Check, passes, type StoredAnswer } from '../src/lib/grade'
import { recordLines } from '../src/lib/record-line'
import type { Kind, StackArm } from '../src/traces/types'

const root = join(import.meta.dirname, '..')
const json = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'))

const suite: { id: string; title: string; checks: Check[]; expected: StoredAnswer; wrong: { name: string; answer: StoredAnswer }[] }[] = [...json('cases/triage.json'), ...json('cases/tools.json')]
const KINDS: Kind[] = ['held', 'regression', 'unsteady', 'noise', 'fixed', 'better-unsteady', 'fails-both']

/** The lab's passes per model and case, from the raw answers. */
const lab = new Map<string, Map<string, number>>()
let answers = 0
for (const f of readdirSync(join(root, 'records')).filter((x) => x.endsWith('.jsonl'))) {
  for (const l of recordLines(readFileSync(join(root, 'records', f), 'utf8'))) {
    const c = suite.find((x) => x.id === l.case)!
    const m = lab.get(l.model) ?? new Map<string, number>()
    m.set(l.case, (m.get(l.case) ?? 0) + (passes(c.checks, l.answer) ? 1 : 0))
    lab.set(l.model, m)
    answers++
  }
}

interface ReportSide {
  passed: number
  trials: number
}
const seen = new Set<string>()
const differ: StackArm['differ'] = []
let compared = 0
const pairs: StackArm['pairs'] = readdirSync(join(root, 'reports'))
  .filter((f) => f.includes('--'))
  .sort()
  .map((f) => {
    const r = json(`reports/${f}`).reports[0].report
    const sides: [string, 'current' | 'candidate'][] = [
      [r.current.model, 'current'],
      [r.candidate.model, 'candidate'],
    ]
    for (const [model, side] of sides) {
      for (const c of r.cases as ({ id: string } & Record<'current' | 'candidate', ReportSide>)[]) {
        if (seen.has(`${model} ${c.id}`)) continue
        seen.add(`${model} ${c.id}`)
        compared += c[side].trials
        const mine = lab.get(model)!.get(c.id)!
        if (mine !== c[side].passed) differ.push({ model, case: c.id, title: suite.find((x) => x.id === c.id)!.title, lab: mine, stack: c[side].passed, trials: c[side].trials })
      }
    }
    const counts = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>
    let sameKind = 0
    for (const c of r.cases as { id: string; kind: Kind }[]) {
      const kind = kindOf({ passed: lab.get(r.current.model)!.get(c.id)!, trials: r.trials }, { passed: lab.get(r.candidate.model)!.get(c.id)!, trials: r.trials })
      counts[kind]++
      if (kind === c.kind) sameKind++
    }
    return { id: f.replace('.json', ''), stackVerdict: r.verdict, labVerdict: verdictOf({ counts, trials: r.trials }), stackLost: r.counts.regression, labLost: counts.regression, sameKind, cases: r.cases.length }
  })

/** The lab grader on the suite's own answers: every expected answer should pass and every planted wrong one fail. */
const planted = {
  expected: suite.length,
  expectedPassed: suite.filter((c) => passes(c.checks, c.expected)).length,
  wrong: suite.reduce((n, c) => n + c.wrong.length, 0),
  wrongCaught: suite.reduce((n, c) => n + c.wrong.filter((w) => !passes(c.checks, w.answer)).length, 0),
}

const arm: StackArm = { engine: json('reports/claude-sonnet-4.5--claude-sonnet-5.5.json').stack, answers, compared, differ, pairs, planted }
writeFileSync(join(root, 'src', 'traces', 'stack-arm.json'), JSON.stringify(arm, null, 1) + '\n')
console.log(`stack-arm.json: ${compared} grades compared, ${differ.length} model-case counts differ; verdicts ${pairs.filter((p) => p.labVerdict === p.stackVerdict).length} of ${pairs.length} agree`)
