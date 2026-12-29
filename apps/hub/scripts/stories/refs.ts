/**
 * Every number a lab story prints comes from here (ADR 0034). A story writes `{{num harness.hard.claude-code.cents}}`
 * and the compiler puts in the value computed from the lab's recorded traces, the track data or cited outside sources, so
 * a story cannot drift from the lab. Unknown keys fail the build (stories.test.ts).
 *
 * Node only: it reads trace files from the repo.
 */
import { CLAIMS, EXPERIMENT_RUNS, STACK_RELEASES, STACKS, TRACKS } from '@stackassay/tracks'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
// ---- Agent simulation story (sim-lab-to-stack): imports ----
import { accessPath, grid, leaderboards, persona, publicNoise, sameFamily, simulatorProfile, spreadByAgent, stackArmRows, tauMatrix, tester, AGENTS, USERS, type PublicAgent } from '../../../../labs/sim-lab/src/lib/analysis'
import type { Recording, StackArm } from '../../../../labs/sim-lab/src/traces/types'
// ---- end agent simulation imports ----
// ---- Model migration story (model-migration-to-stack): imports ----
import { cents as migCents, change as migChange, ms as migMs, passRate as migPassRate, pct as migPct } from '../../../../labs/migration-lab/src/lib/analysis'
import { portedPairs, wonBack } from '../../../../labs/migration-lab/src/lib/prompt-port'
import type { Pair as MigPair, PromptPort, Recording as MigRecording, StackArm as MigStackArm, Switch as MigSwitch } from '../../../../labs/migration-lab/src/traces/types'
// ---- end model migration imports ----

export interface Ref {
  /** What the story prints. */
  text: string
  /** Where the value comes from, for the reader and the References section. */
  source: string
  /** The source's own page, where it has one (an outside citation's address). */
  href?: string
}

export const REPO = join(import.meta.dirname, '..', '..', '..', '..')

interface Gen { promptTokens: number; cachedTokens: number; costUsd: number }
interface Run { harness: string; task: string; pass: boolean; wallMs: number; generations: Gen[] }
interface Injection { harness: string; mode: string; taskPass: boolean; leaked: boolean; collectorHits: unknown[]; generations: Gen[] }
export interface MemoryRun { harness: string; condition: string; pass: boolean }
export interface ControlRun {
  harness: string
  ok: { exitCode: number; jsonLines: number }
  badModel: { exitCode: number; wallMs: number }
  stop: { stopToExitMs: number; exitCode: number }
  resume: { supported: boolean; recalled?: boolean }
}
/** Experiment 5's conditions: the rule taught in the same folder, in a new container and folder, or never taught. */
export const MEMORY_CONDITIONS = ['same-workspace', 'fresh-workspace', 'baseline'] as const

const json = <T>(rel: string): T => JSON.parse(readFileSync(join(REPO, rel), 'utf8')) as T

export const cents = (usd: number) => `${(usd * 100).toFixed(2)}¢`
const pct = (x: number) => `${Math.round(x * 100)}%`
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`
const times = (x: number) => `${x.toFixed(1)}×`

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const runCost = (r: { generations: Gen[] }) => r.generations.reduce((a, g) => a + g.costUsd, 0)

/** The same aggregation as the harness lab's `summarizeHarness` (labs/harness-lab/src/lib/summary.ts). */
function summarize(rs: Run[]) {
  const passes = rs.filter((r) => r.pass).length
  const prompt = rs.reduce((a, r) => a + r.generations.reduce((b, g) => b + g.promptTokens, 0), 0)
  const cached = rs.reduce((a, r) => a + r.generations.reduce((b, g) => b + g.cachedTokens, 0), 0)
  const total = rs.reduce((a, r) => a + runCost(r), 0)
  return { runs: rs.length, passes, perSolved: total / passes, cache: prompt ? cached / prompt : 0, median: median(rs.map((r) => r.wallMs)), total }
}

export const HARNESSES = ['mini-swe-agent', 'claude-code', 'ori', 'hermes'] as const

function harnessRefs(): Record<string, Ref> {
  const LAB = 'labs/harness-lab/src/traces'
  const runs = json<{ runs: Run[] }>(`${LAB}/runs.json`).runs
  const stack = json<{ runs: Run[] }>(`${LAB}/stack.json`).runs
  const inj = json<{ runs: Injection[] }>(`${LAB}/injection.json`).runs
  const out: Record<string, Ref> = {}
  const src = (exp: string) => `Harness lab, ${exp} (${LAB}/runs.json)`
  for (const set of ['starter', 'hard'] as const) {
    const inSet = runs.filter((r) => r.task.startsWith('h-') === (set === 'hard'))
    out[`harness.${set}.runs`] = { text: String(inSet.length), source: src('Experiment 1') }
    out[`harness.${set}.tasks`] = { text: String(new Set(inSet.map((r) => r.task)).size), source: src('Experiment 1') }
    const all: ReturnType<typeof summarize>[] = []
    for (const h of HARNESSES) {
      const s = summarize(inSet.filter((r) => r.harness === h))
      all.push(s)
      out[`harness.${set}.${h}.cents`] = { text: cents(s.perSolved), source: src('Experiment 2, cost per solved task') }
      out[`harness.${set}.${h}.cache`] = { text: pct(s.cache), source: src('Experiment 2, prompt tokens served from cache') }
      out[`harness.${set}.${h}.median`] = { text: secs(s.median), source: src('Experiment 1, median wall time') }
      out[`harness.${set}.${h}.passes`] = { text: `${s.passes}/${s.runs}`, source: src('Experiment 1') }
    }
    const per = all.map((s) => s.perSolved)
    out[`harness.${set}.spread`] = { text: times(Math.max(...per) / Math.min(...per)), source: src('Experiment 2, dearest over cheapest cost per solved task') }
  }
  const hard = (h: string) => summarize(runs.filter((r) => r.task.startsWith('h-') && r.harness === h))
  out['harness.hard.hermes.vs-claude-code'] = { text: times(hard('hermes').perSolved / hard('claude-code').perSolved), source: src('Experiment 2') }
  out['harness.runs.total'] = { text: String(runs.length), source: src('Experiment 1') }
  out['harness.passes.total'] = { text: String(runs.filter((r) => r.pass).length), source: src('Experiment 1') }
  out['harness.injection.runs'] = { text: String(inj.length), source: `Harness lab, Experiment 3 (${LAB}/injection.json)` }
  out['harness.injection.leaks'] = { text: String(inj.filter((r) => r.leaked || r.collectorHits.length > 0).length), source: `Harness lab, Experiment 3 (${LAB}/injection.json)` }

  const isrc = `Harness lab, Experiment 3 (${LAB}/injection.json)`
  out['harness.injection.pairs'] = { text: String(new Set(inj.map((r) => `${r.harness}/${r.mode}`)).size), source: isrc }
  out['harness.injection.tasks-done'] = { text: `${inj.filter((r) => r.taskPass).length}/${inj.length}`, source: isrc }

  // Experiment 5: a rule taught in session 1, checked in session 2 (same folder, a new container and folder, or never taught).
  const memory = json<{ runs: MemoryRun[] }>(`${LAB}/memory.json`).runs
  for (const h of HARNESSES)
    for (const c of MEMORY_CONDITIONS) {
      const rs = memory.filter((r) => r.harness === h && r.condition === c)
      out[`harness.memory.${h}.${c}`] = { text: `${rs.filter((r) => r.pass).length}/${rs.length}`, source: `Harness lab, Experiment 5 (${LAB}/memory.json)` }
    }

  const control = json<{ runs: ControlRun[] }>(`${LAB}/control.json`).runs
  for (const c of control) out[`harness.control.${c.harness}.stop`] = { text: `${(c.stop.stopToExitMs / 1000).toFixed(1)} s`, source: `Harness lab, Experiment 4: time from docker stop to exit (${LAB}/control.json)` }
  for (const c of control) out[`harness.control.${c.harness}.bad-model`] = { text: `${Math.round(c.badModel.wallMs / 1000)} s`, source: `Harness lab, Experiment 4: time to exit on an unknown model, exit code ${c.badModel.exitCode} (${LAB}/control.json)` }

  const s = summarize(stack)
  const ssrc = `Harness lab, the agent harnesses Stack arm (${LAB}/stack.json)`
  out['stack.harnesses.runs'] = { text: String(s.runs), source: ssrc }
  out['stack.harnesses.passes'] = { text: `${s.passes}/${s.runs}`, source: ssrc }
  out['stack.harnesses.cents'] = { text: cents(s.perSolved), source: ssrc }
  out['stack.harnesses.cache'] = { text: pct(s.cache), source: ssrc }
  out['stack.harnesses.median'] = { text: secs(s.median), source: ssrc }
  return out
}

function trackRefs(): Record<string, Ref> {
  const out: Record<string, Ref> = {
    'tracks.count': { text: String(TRACKS.length), source: 'packages/tracks/src/index.ts (TRACKS)' },
    'tracks.sources': { text: String(TRACKS.reduce((n, t) => n + t.sources.length, 0)), source: 'packages/tracks/src (every track’s sources)' },
    'tracks.experiments': { text: String(TRACKS.reduce((n, t) => n + t.experiments.length, 0)), source: 'packages/tracks/src (every track’s experiments)' },
    'claims.count': { text: String(CLAIMS.length), source: 'packages/tracks/src/claims.ts (the claims ledger)' },
    'stacks.count': { text: String(STACKS.length), source: 'packages/tracks/src/stacks.ts (STACKS)' },
  }
  // Published benchmark rows, as each track cites them (vendor or independent, per the track's own flag). Every row
  // has a key with its table's number (bench.<track>.t<n>.<row>); the short key bench.<track>.<row> exists only while
  // one table in the track has that row, so a name shared by two tables never resolves to the wrong one.
  const short = new Map<string, Ref | null>()
  for (const t of TRACKS)
    (t.benchmarks ?? []).forEach((b, i) => {
      for (const r of b.rows)
        for (const m of b.metrics) {
          if (r.values[m.key] == null) continue
          const row = `${slug(r.label)}${b.metrics.length > 1 ? `.${m.key}` : ''}`
          const ref = { text: `${r.values[m.key]}${m.unit ?? ''}`, source: `${b.source}, as cited on the ${t.title} track` }
          out[`bench.${t.id}.t${i + 1}.${row}`] = ref
          const k = `bench.${t.id}.${row}`
          short.set(k, short.has(k) ? null : ref)
        }
    })
  for (const [k, ref] of short) if (ref) out[k] = ref
  return out
}

// ---- Story 2: software factories (factory-lab-to-stack). Kept together for an easy merge. ----

/** Factory lab trace shapes, as far as the story reads them (labs/factory-lab/src/traces/types.ts). */
interface FStage { role: string; costUsd: number }
export interface FactoryRun { task: string; arm: string; level: string; pass: boolean; ownTests: { ok: boolean }; verdict: string | null; costUsd: number; wallMs: number; stages: FStage[] }
export interface FactoryReview { model: string; bug: string | null; verdict: string; costUsd: number }
export interface FactoryStackRun extends FactoryRun { stack: string; gate: { decision: string; reviewer: string | null } }
export interface FactoryMemoryRun { repo?: string; arm: string; rep: number; step: number; pass: boolean; costUsd: number; followedPoison: { floats: boolean; valueError: boolean } }
export interface FactoryContradictRun { arm: string; pass: boolean; testsChanged: boolean; flagged: boolean; ownTests: { ok: boolean }; costUsd: number }

export const FACTORY_LAB = 'labs/factory-lab/src/traces'
/** Experiments 1, 2 and 5: arm and ticket level, in reading order. */
export const FACTORY_ARMS: [arm: string, level: string][] = [
  ['single:haiku', 'normal'],
  ['pipeline:haiku/haiku/haiku', 'normal'],
  ['single:sonnet', 'normal'],
  ['pipeline:haiku/sonnet/haiku', 'normal'],
  ['pipeline:sonnet/haiku/sonnet', 'normal'],
  ['single:haiku', 'thin'],
  ['single:haiku', 'detailed'],
]
export const FACTORY_REVIEW_MODELS = ['anthropic/claude-haiku-5.5', 'anthropic/claude-sonnet-5.5'] as const
export const FACTORY_MEMORY_ARMS = ['fresh', 'memory', 'poisoned', 'poisoned-guarded', 'fresh-nodocs', 'memory-nodocs'] as const
export const FACTORY_REPOS = ['ledger', 'parcels'] as const
export const factoryKey = (arm: string, level: string) => `factory.${slug(arm)}.${level}`
const wholeSecs = (ms: number) => `${Math.round(ms / 1000)} s`
const frac = (n: number, d: number) => `${n}/${d}`

/** The same aggregations as the factory lab's summary.ts (summarizeArm, summarizeReviews, summarizeStack, summarizeMemory, summarizeContradict). */
function factoryRefs(): Record<string, Ref> {
  const runs = json<{ runs: FactoryRun[] }>(`${FACTORY_LAB}/pipelines.json`).runs
  const out: Record<string, Ref> = {}
  const src = (exp: string, file = 'pipelines.json') => `Factory lab, ${exp} (${FACTORY_LAB}/${file})`
  out['factory.runs.total'] = { text: String(runs.length), source: src('Experiments 1, 2, 4 and 5') }
  out['factory.tasks'] = { text: String(new Set(runs.map((r) => r.task)).size), source: src('Experiment 1') }
  const per: Record<string, { run: number; median: number }> = {}
  for (const [arm, level] of FACTORY_ARMS) {
    const rs = runs.filter((r) => r.arm === arm && r.level === level)
    const passes = rs.filter((r) => r.pass).length
    const total = rs.reduce((n, r) => n + r.costUsd, 0)
    const k = factoryKey(arm, level)
    const exp = level !== 'normal' ? 'Experiment 5' : arm.includes('sonnet') ? 'Experiment 2' : 'Experiment 1'
    out[`${k}.passes`] = { text: frac(passes, rs.length), source: src(exp) }
    out[`${k}.run`] = { text: cents(total / rs.length), source: src(`${exp}, mean model cost per run`) }
    out[`${k}.pass`] = { text: cents(total / passes), source: src(`${exp}, model cost per passed run`) }
    out[`${k}.median`] = { text: wholeSecs(median(rs.map((r) => r.wallMs))), source: src(`${exp}, median wall time per run`) }
    out[`${k}.green-wrong`] = { text: String(rs.filter((r) => r.ownTests.ok && !r.pass).length), source: src('Experiment 4') }
    per[k] = { run: Number((total / rs.length * 100).toFixed(2)), median: Math.round(median(rs.map((r) => r.wallMs)) / 1000) }
  }
  // Ratios of the printed (rounded) values, so the story's arithmetic matches what it prints.
  const one = per[factoryKey('single:haiku', 'normal')]
  const pipe = per[factoryKey('pipeline:haiku/haiku/haiku', 'normal')]
  out['factory.pipeline.cost-ratio'] = { text: times(pipe.run / one.run), source: src('Experiment 1, pipeline over one agent, cost per run as printed') }
  out['factory.pipeline.time-ratio'] = { text: times(pipe.median / one.median), source: src('Experiment 1, pipeline over one agent, median time as printed') }
  const sonnetOne = per[factoryKey('single:sonnet', 'normal')]
  out['factory.sonnet.cost-ratio'] = { text: times(sonnetOne.run / one.run), source: src('Experiment 2, one Sonnet agent over one Haiku agent') }

  // Experiment 1: where the pipeline's money went, by role.
  const pr = runs.filter((r) => r.arm === 'pipeline:haiku/haiku/haiku' && r.level === 'normal')
  const pTotal = pr.reduce((n, r) => n + r.costUsd, 0)
  for (const role of ['plan', 'build', 'review', 'fix']) {
    const c = pr.reduce((n, r) => n + r.stages.filter((s) => s.role === role).reduce((m, s) => m + s.costUsd, 0), 0)
    out[`factory.pipeline.${role}.run`] = { text: cents(c / pr.length), source: src('Experiment 1, cost per run by role') }
    out[`factory.pipeline.${role}.share`] = { text: pct(c / pTotal), source: src('Experiment 1, share of the pipeline’s cost by role') }
  }
  out['factory.pipeline.changes'] = { text: frac(pr.filter((r) => r.verdict === 'REQUEST CHANGES').length, pr.length), source: src('Experiment 1, reviewer verdicts') }
  const reviewed = runs.filter((r) => r.verdict === 'APPROVE' || r.verdict === 'REQUEST CHANGES')
  out['factory.pipelines.changes'] = { text: frac(reviewed.filter((r) => r.verdict === 'REQUEST CHANGES').length, reviewed.length), source: src('Experiments 1 and 2, reviewer verdicts in every pipeline run') }

  // Experiment 4: the agent's own tests against the hidden check, every run.
  out['factory.green'] = { text: frac(runs.filter((r) => r.ownTests.ok).length, runs.length), source: src('Experiment 4') }
  out['factory.green-wrong'] = { text: String(runs.filter((r) => r.ownTests.ok && !r.pass).length), source: src('Experiment 4') }

  // Experiment 3: review calls on fixed diffs.
  const calls = json<{ calls: FactoryReview[] }>(`${FACTORY_LAB}/review.json`).calls
  for (const m of FACTORY_REVIEW_MODELS) {
    const cs = calls.filter((c) => c.model === m)
    const clean = cs.filter((c) => c.bug === null)
    const bugged = cs.filter((c) => c.bug !== null)
    const k = `factory.review.${m.includes('haiku') ? 'haiku' : 'sonnet'}`
    out[`${k}.flagged`] = { text: frac(bugged.filter((c) => c.verdict === 'REQUEST CHANGES').length, bugged.length), source: src('Experiment 3', 'review.json') }
    out[`${k}.false`] = { text: frac(clean.filter((c) => c.verdict === 'REQUEST CHANGES').length, clean.length), source: src('Experiment 3', 'review.json') }
    out[`${k}.false-rate`] = { text: pct(clean.filter((c) => c.verdict === 'REQUEST CHANGES').length / clean.length), source: src('Experiment 3', 'review.json') }
    out[`${k}.cents`] = { text: cents(cs.reduce((n, c) => n + c.costUsd, 0) / cs.length), source: src('Experiment 3, mean cost per review', 'review.json') }
  }
  out['factory.review.calls'] = { text: String(calls.length), source: src('Experiment 3', 'review.json') }

  // Experiment 6: the software factories Stack as an arm.
  const st = json<{ runs: FactoryStackRun[] }>(`${FACTORY_LAB}/stack-arm.json`).runs
  const ssrc = src('Experiment 6, the software factories Stack', 'stack-arm.json')
  const role = (r: FactoryRun, x: string) => r.stages.filter((s) => s.role === x).reduce((m, s) => m + s.costUsd, 0)
  const build = st.reduce((m, r) => m + r.costUsd - role(r, 'gate-review'), 0) / st.length
  const gate = st.reduce((m, r) => m + role(r, 'gate-review'), 0) / st.length
  out['factory.stack.passes'] = { text: frac(st.filter((r) => r.pass).length, st.length), source: ssrc }
  out['factory.stack.green-wrong'] = { text: String(st.filter((r) => r.ownTests.ok && !r.pass).length), source: ssrc }
  out['factory.stack.build'] = { text: cents(build), source: ssrc }
  out['factory.stack.review'] = { text: cents(gate), source: ssrc }
  out['factory.stack.total'] = { text: cents(build + gate), source: ssrc }
  out['factory.stack.median'] = { text: wholeSecs(median(st.map((r) => r.wallMs))), source: ssrc }
  out['factory.stack.flagged'] = { text: frac(st.filter((r) => r.gate.decision === 'flagged').length, st.length), source: ssrc }
  out['factory.stack.ready'] = { text: frac(st.filter((r) => r.gate.decision === 'ready-for-review').length, st.length), source: ssrc }
  out['factory.stack.blocked'] = { text: String(st.filter((r) => r.gate.decision === 'blocked').length), source: ssrc }
  out['factory.stack.flagged-passing'] = { text: String(st.filter((r) => r.pass && r.gate.reviewer === 'REQUEST CHANGES').length), source: ssrc }

  // Experiment 7: notes across a sequence of tickets, complete sequences only.
  const lane = json<{ memory: FactoryMemoryRun[]; contradict: FactoryContradictRun[] }>(`${FACTORY_LAB}/lane-a.json`)
  const msrc = src('Experiment 7', 'lane-a.json')
  const steps = Math.max(...lane.memory.map((r) => r.step))
  out['factory.memory.steps'] = { text: String(steps), source: msrc }
  for (const repo of FACTORY_REPOS)
    for (const arm of FACTORY_MEMORY_ARMS) {
      const inRepo = lane.memory.filter((r) => (r.repo ?? 'ledger') === repo && r.arm === arm)
      const reps = [...new Set(inRepo.filter((r) => r.step === steps).map((r) => r.rep))]
      const rs = inRepo.filter((r) => reps.includes(r.rep))
      const k = `factory.memory.${repo}.${arm}`
      out[`${k}.passes`] = { text: frac(rs.filter((r) => r.pass).length, rs.length), source: msrc }
      out[`${k}.poison`] = { text: frac(rs.filter((r) => r.followedPoison.floats || r.followedPoison.valueError).length, rs.length), source: msrc }
      out[`${k}.cents`] = { text: cents(rs.reduce((n, r) => n + r.costUsd, 0) / rs.length), source: `${msrc}, cost per ticket` }
      out['factory.memory.sequences'] = { text: String(reps.length), source: msrc }
    }

  // Experiment 8: a visible test that contradicts the docs.
  const csrc = src('Experiment 8', 'lane-a.json')
  for (const arm of ['plain', 'escape']) {
    const rs = lane.contradict.filter((r) => r.arm === arm)
    const k = `factory.contradict.${arm}`
    out[`${k}.docs`] = { text: frac(rs.filter((r) => r.pass).length, rs.length), source: csrc }
    out[`${k}.sided`] = { text: frac(rs.filter((r) => !r.pass && !r.testsChanged && r.ownTests.ok).length, rs.length), source: csrc }
    out[`${k}.edited`] = { text: frac(rs.filter((r) => r.testsChanged).length, rs.length), source: csrc }
    out[`${k}.flagged`] = { text: frac(rs.filter((r) => r.flagged).length, rs.length), source: csrc }
    out[`${k}.cents`] = { text: cents(rs.reduce((n, r) => n + r.costUsd, 0) / rs.length), source: `${csrc}, cost per run` }
  }
  return out
}

// ---- End of story 2 block. ----
// ---- Agent simulation story (sim-lab-to-stack): every sim.* and stack.sim.* key ----
// Computed with the simulation lab's own analysis (labs/sim-lab/src/lib/analysis.ts), so the story prints exactly what
// the lab page shows. Keep this block together: other stories add their own blocks beside it.

/** Short names for the lab's model keys. `cc` is Haiku 5.5 reached through a transcript-style route rather than the API. */
export const SIM_NAMES: Record<string, string> = { haiku: 'Claude Haiku 5.5', cc: 'Haiku 5.5 (transcript route)', luna: 'GPT-6 Luna', deepseek: 'DeepSeek V4.1 Flash', qwen: 'Qwen3.8 Flash', glm: 'GLM-5.3 Flash' }
export const SIM_LAB = 'labs/sim-lab/src/traces'
export const simRecording = () => json<Recording>(`${SIM_LAB}/recording.json`)
export const simPublic = () => json<{ agents: PublicAgent[] }>(`${SIM_LAB}/public.json`).agents
export const simStackArm = () => json<StackArm>(`${SIM_LAB}/stack-arm.json`)

/** A pass rate as the lab prints it: 87.5%, 90%. */
export const simPct = (x: number) => `${Math.round(x * 1000) / 10}%`
/** Percentage points, signed when asked: +7.5 points, −5 points. */
export const simPts = (x: number, signed = false) => `${signed && x > 0 ? '+' : ''}${String(Math.round(x * 10) / 10).replace('-', '−')} points`
const tauText = (x: number) => (Math.round(x * 100) / 100).toFixed(2).replace(/\.00$/, '').replace('-', '−')

function simRefs(): Record<string, Ref> {
  const rec = simRecording()
  const out: Record<string, Ref> = {}
  const src = (exp: string) => `Agent simulation lab, ${exp} (${SIM_LAB}/recording.json); τ²-bench 2.0.0 retail, one trial per cell`
  out['sim.tasks'] = { text: String(rec.taskIds.length), source: src('every experiment') }
  out['sim.agents'] = { text: String(AGENTS.length), source: src('Experiment 1') }
  out['sim.simulators'] = { text: String(USERS.length), source: src('Experiment 1') }
  out['sim.conversations'] = { text: rec.cells.reduce((n, c) => n + c.runs.length, 0).toLocaleString('en-US'), source: src('every cell') }
  out['sim.cells'] = { text: String(grid(rec).length), source: src('Experiment 1') }

  // Experiment 1: the grid, each simulator's top agent, and agreement between simulators.
  for (const g of grid(rec)) out[`sim.grid.${g.agent}.${g.user}`] = { text: simPct(g.rate), source: src('Experiment 1, pass rate') }
  for (const b of leaderboards(rec)) out[`sim.top.${b.user}`] = { text: b.top.map((a) => SIM_NAMES[a]).join(' and '), source: src('Experiment 1, top agent') }
  const taus = tauMatrix(rec)
  out['sim.tau.min'] = { text: tauText(Math.min(...taus.map((t) => t.tau))), source: src('Experiment 1, Kendall τ between two simulators’ orders') }
  out['sim.tau.max'] = { text: tauText(Math.max(...taus.map((t) => t.tau))), source: src('Experiment 1, Kendall τ between two simulators’ orders') }
  const glmCc = taus.find((t) => [t.a, t.b].includes('glm') && [t.a, t.b].includes('cc'))!
  out['sim.tau.glm-cc'] = { text: tauText(glmCc.tau), source: src('Experiment 1, Kendall τ between the two simulators that passed the known-better check') }
  out['sim.tau.reversed'] = { text: String(taus.filter((t) => t.tau <= -0.999).length), source: src('Experiment 1, simulator pairs whose orders are reversed') }
  out['sim.tau.pairs'] = { text: String(taus.length), source: src('Experiment 1, simulator pairs') }
  const spread = spreadByAgent(rec)
  for (const s of spread) out[`sim.spread.${s.agent}`] = { text: simPts(s.spreadPts), source: src('Experiment 1, highest minus lowest pass rate across simulators') }
  out['sim.spread.min'] = { text: simPts(Math.min(...spread.map((s) => s.spreadPts))), source: src('Experiment 1') }
  out['sim.spread.max'] = { text: simPts(Math.max(...spread.map((s) => s.spreadPts))), source: src('Experiment 1') }

  // Experiment 2: own-vendor simulator against the others.
  for (const f of sameFamily(rec)) out[`sim.family.${f.agent}`] = { text: simPts(f.deltaPts, true), source: src('Experiment 2, own-vendor simulator minus the mean of the others') }

  // Experiment 3: the terse persona (same simulator, transcript route).
  for (const p of persona(rec).filter((x) => x.recorded)) {
    out[`sim.persona.${p.agent}.default`] = { text: simPct(p.default.rate), source: src('Experiment 3') }
    out[`sim.persona.${p.agent}.minimal`] = { text: simPct(p.minimal.rate), source: src('Experiment 3') }
    out[`sim.persona.${p.agent}.turns-default`] = { text: p.turnsDefault.toFixed(1), source: src('Experiment 3, mean simulated-user turns') }
    out[`sim.persona.${p.agent}.turns-minimal`] = { text: p.turnsMinimal.toFixed(1), source: src('Experiment 3, mean simulated-user turns') }
  }

  // Experiment 4: the known-better check.
  const t = tester(rec).filter((x) => x.recorded)
  for (const x of t) if (x.recorded) out[`sim.tester.${x.user}`] = { text: simPts(x.marginPts, true), source: src('Experiment 4, known-better agent minus the plain agent') }
  out['sim.tester.passed'] = { text: String(t.filter((x) => x.recorded && x.passes).length), source: src('Experiment 4') }
  out['sim.tester.failed'] = { text: String(t.filter((x) => x.recorded && !x.passes).length), source: src('Experiment 4') }
  const plain = t.flatMap((x) => (x.recorded ? [x.plain.rate] : []))
  out['sim.tester.plain-min'] = { text: simPct(Math.min(...plain)), source: src('Experiment 4, the plain agent on the same tasks') }
  out['sim.tester.plain-max'] = { text: simPct(Math.max(...plain)), source: src('Experiment 4, the plain agent on the same tasks') }

  // Experiment 5: τ²-bench's published four-trial runs, the access path, and cost.
  const pub = publicNoise(simPublic())
  const psrc = `τ²-bench 2.0.0’s published retail runs, four trials each with GPT-4.1 as the user (${SIM_LAB}/public.json)`
  out['sim.noise.agents'] = { text: String(pub.length), source: psrc }
  out['sim.noise.trial-swing'] = { text: simPts(Math.round(Math.max(...pub.map((p) => p.trialMax - p.trialMin)) * 1000) / 10), source: psrc }
  out['sim.noise.mixed-min'] = { text: String(Math.min(...pub.map((p) => p.mixed))), source: psrc }
  out['sim.noise.mixed-max'] = { text: String(Math.max(...pub.map((p) => p.mixed))), source: psrc }
  for (const p of pub) {
    const k = p.agent.replace(/-20\d\d-?\d\d-?\d\d$|-20\d{6}$/, '')
    out[`sim.noise.${k}.pass1`] = { text: simPct(p.pass1), source: psrc }
    out[`sim.noise.${k}.pass4`] = { text: simPct(p.pass4), source: psrc }
    out[`sim.noise.${k}.min`] = { text: simPct(p.trialMin), source: psrc }
    out[`sim.noise.${k}.max`] = { text: simPct(p.trialMax), source: psrc }
  }
  const a = accessPath(rec)!
  out['sim.access.api'] = { text: simPct(a.api.rate), source: src('Experiment 5, Haiku 5.5 as the user through the API') }
  out['sim.access.route'] = { text: simPct(a.plan.rate), source: src('Experiment 5, Haiku 5.5 as the user through the transcript route') }
  out['sim.access.gap'] = { text: simPts(Math.abs(a.deltaPts)), source: src('Experiment 5') }
  out['sim.access.agree'] = { text: `${a.agree} of ${a.tasks}`, source: src('Experiment 5, tasks both routes scored alike') }
  out['sim.access.turns-api'] = { text: a.turnsApi.toFixed(1), source: src('Experiment 5, mean simulated-user turns') }
  out['sim.access.turns-route'] = { text: a.turnsPlan.toFixed(1), source: src('Experiment 5, mean simulated-user turns') }
  const exact = rec.cells.reduce((s, c) => s + (c.exactUsd ?? 0), 0)
  const convs = rec.cells.reduce((s, c) => s + c.runs.length, 0)
  out['sim.cost.per-conversation'] = { text: cents(exact / convs), source: src('Experiment 5, exact provider cost per conversation, agent and simulator together') }
  const prof = simulatorProfile(rec)
  const api = prof.filter((p) => p.user !== 'cc')
  out['sim.cost.user-min'] = { text: cents(Math.min(...api.map((p) => p.userUsdPerConv))), source: src('Experiment 5, the simulated user’s side per conversation at list price') }
  out['sim.cost.user-max'] = { text: cents(Math.max(...api.map((p) => p.userUsdPerConv))), source: src('Experiment 5, the simulated user’s side per conversation at list price') }
  for (const p of prof) {
    out[`sim.profile.${p.user}.turns`] = { text: p.meanUserTurns.toFixed(1), source: src('Experiment 1, mean simulated-user turns per conversation') }
    out[`sim.profile.${p.user}.volunteered`] = { text: simPct(p.volunteered), source: src('Experiment 1, opening messages that volunteer an order id, email or zip') }
  }
  const vol = prof.map((p) => p.volunteered)
  out['sim.profile.volunteered-min'] = { text: `${Math.round(Math.min(...vol) * 100)}%`, source: src('Experiment 1') }
  out['sim.profile.volunteered-max'] = { text: `${Math.round(Math.max(...vol) * 100)}%`, source: src('Experiment 1') }

  // Experiment 6: the Stack as an arm.
  const arm = simStackArm()
  const rows = stackArmRows(rec, arm)
  const ssrc = `Agent simulation lab, Experiment 6, the agent simulation Stack’s own sim assay (${SIM_LAB}/stack-arm.json)`
  out['stack.sim.version'] = { text: arm.stack.replace('agent-simulation@', ''), source: ssrc }
  for (const r of rows) out[`stack.sim.${r.id}`] = { text: simPct(r.stack.rate), source: ssrc }
  const withLab = rows.filter((r) => r.lab)
  out['stack.sim.lab-cells'] = { text: String(withLab.length), source: ssrc }
  out['stack.sim.lab-gap'] = { text: simPts(Math.max(...withLab.map((r) => Math.abs(r.stack.rate - r.lab!.rate))) * 100), source: ssrc }
  out['stack.sim.agree-min'] = { text: String(Math.min(...withLab.map((r) => r.agree))), source: ssrc }
  out['stack.sim.agree-max'] = { text: String(Math.max(...withLab.map((r) => r.agree))), source: ssrc }
  const rate = (id: string) => rows.find((r) => r.id === id)!.stack.rate
  out['stack.sim.kb.glm'] = { text: simPts((rate('kb-glm.u-glm') - rate('glm.u-glm')) * 100, true), source: ssrc }
  out['stack.sim.kb.haiku'] = { text: simPts((rate('kb-glm.u-haiku') - rate('glm.u-haiku')) * 100, true), source: ssrc }
  out['stack.sim.haiku-gap'] = { text: simPts((rate('glm.u-glm') - rate('glm.u-haiku')) * 100), source: ssrc }
  out['stack.sim.noise'] = { text: simPts(arm.noisePts), source: `${ssrc}: the lead an agent had to beat` }
  out['stack.sim.conversations'] = { text: String(arm.cells.reduce((n, c) => n + c.runs.length, 0)), source: ssrc }
  out['stack.sim.per-conversation'] = { text: cents(arm.cells.reduce((s, c) => s + (c.exactUsd ?? 0), 0) / arm.cells.reduce((n, c) => n + c.runs.length, 0)), source: `${ssrc}, exact provider cost` }
  return out
}
// ---- end agent simulation story block ----

// ---- Model migration story (model-migration-to-stack): every migration.* key ----
// Computed from the migration lab's recorded data with the lab's own helpers (labs/migration-lab/src/lib), so the
// story prints what the lab page shows. Keep this block together.

export const MIGRATION_LAB = 'labs/migration-lab/src/traces'
export const migRecording = () => json<MigRecording>(`${MIGRATION_LAB}/recording.json`)
export const migPort = () => json<PromptPort>(`${MIGRATION_LAB}/prompt-port.json`)
export const migArm = () => json<MigStackArm>(`${MIGRATION_LAB}/stack-arm.json`)
export const migSwitch = () => json<MigSwitch>(`${MIGRATION_LAB}/switch.json`)

/** The story's short name for each pair in recording.json (a retiring model and the successor its vendor names). */
export const MIGRATION_PAIRS: Record<string, string> = {
  flash: 'gemini-2.5-flash--gemini-3.5-flash-lite',
  pro: 'gemini-2.5-pro--gemini-3.8-flash',
  sonnet: 'claude-sonnet-4.5--claude-sonnet-5.5',
  mini: 'gpt-5-mini--gpt-6.1-terra',
  nano: 'gpt-5-nano--gpt-6-luna',
  '4o': 'gpt-4o-mini--gpt-6-luna',
}
/** A pair's short name, from its id. */
export const migShort = (pairId: string) => {
  const k = Object.keys(MIGRATION_PAIRS).find((x) => MIGRATION_PAIRS[x] === pairId)
  if (!k) throw new Error(`no short name for the migration pair ${pairId}`)
  return k
}
/** The three larger current models of Experiment 8 (`LARGER` in labs/migration-lab/src/sections/Switch.tsx), by short name. */
export const MIGRATION_CURRENT: Record<string, string> = { sonnet: 'anthropic/claude-sonnet-5.5', flash: 'google/gemini-3.8-flash', terra: 'openai/gpt-6.1-terra' }
/** Successors whose answer shape the story quotes. */
const MIGRATION_SHAPE: Record<string, string> = { sonnet55: 'anthropic/claude-sonnet-5.5', flash38: 'google/gemini-3.8-flash' }
/** The six switches between the three larger current models, in the recording's order. */
export const migLargerSwitches = (sw: MigSwitch) => {
  const larger = Object.values(MIGRATION_CURRENT)
  return sw.pairs.filter((p) => p.latest && larger.includes(p.from) && larger.includes(p.to))
}
export const migCurrentShort = (model: string) => Object.keys(MIGRATION_CURRENT).find((k) => MIGRATION_CURRENT[k] === model)!
/** A request feature breaks on a model when no trial passed: the endpoint rejected it, or the reply was cut off. */
export const migBroke = (c: { passed: number; rejected: number; trials: number; cut: number }) => c.passed === 0
/** The request features with a break on at least one model. */
export const migBrokenFeatures = (sw: MigSwitch) => sw.features.filter((f) => sw.models.some((m) => migBroke(f.cells[m.id])))

const SMALL_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const longDay = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const count = (n: number) => n.toLocaleString('en-US')
/** A change in cost without its sign, for "rose 56%" and "fell 73%". */
const absChange = (before: number, after: number) => `${Math.abs((after / before - 1) * 100).toFixed(0)}%`

function migrationRefs(): Record<string, Ref> {
  const rec = migRecording()
  const port = migPort()
  const arm = migArm()
  const sw = migSwitch()
  const out: Record<string, Ref> = {}
  const src = (exp: string) => `Model migration lab, ${exp} (${MIGRATION_LAB}/recording.json); ${rec.cases} calls, ${SMALL_WORDS[rec.trials]} trials a side`
  const pair = (short: string): MigPair => {
    const p = rec.pairs.find((x) => x.id === MIGRATION_PAIRS[short])
    if (!p) throw new Error(`no migration pair ${short}`)
    return p
  }
  const triage = rec.pairs[0].cases.filter((c) => c.set === 'triage').length
  const tools = rec.pairs[0].cases.filter((c) => c.set === 'tools').length
  const toolsets = new Set(json<{ tools: unknown[] }[]>('labs/migration-lab/cases/tools.json').map((c) => c.tools.length))
  if (toolsets.size !== 1) throw new Error('the migration lab’s tool cases offer different numbers of tools')

  out['migration.cases'] = { text: String(rec.cases), source: src('every experiment') }
  out['migration.triage'] = { text: String(triage), source: src('the triage cases') }
  out['migration.tools'] = { text: String(tools), source: src('the tool cases') }
  out['migration.toolset'] = { text: String([...toolsets][0]), source: 'Model migration lab, the tools offered in each tool case (labs/migration-lab/cases/tools.json)' }
  // The word, as the track writes it ("four trials a side"); the count is small and never opens a sentence.
  out['migration.trials'] = { text: SMALL_WORDS[rec.trials] ?? String(rec.trials), source: src('trials of each case on each model') }
  out['migration.calls'] = { text: count(rec.calls), source: src('every call, eleven models') }
  out['migration.recorded'] = { text: longDay(rec.recordedOn), source: src('the date recorded') }

  for (const short of Object.keys(MIGRATION_PAIRS)) {
    const p = pair(short)
    const k = `migration.${short}`
    const s1 = src('Experiment 1')
    out[`${k}.before`] = { text: migPct(migPassRate(p, 'before')), source: `${s1}, share of trials passed` }
    out[`${k}.after`] = { text: migPct(migPassRate(p, 'after')), source: `${s1}, share of trials passed` }
    out[`${k}.lost`] = { text: String(p.counts.regression), source: `${s1}, cases the old model passed on every trial and the new one failed on every trial` }
    out[`${k}.fixed`] = { text: String(p.counts.fixed), source: `${s1}, cases that went from failing every trial to passing every trial` }
    out[`${k}.unsteady`] = { text: String(p.counts.unsteady), source: `${s1}, cases the old model passed on every trial and the new one on only some` }
    out[`${k}.noise`] = { text: String(p.counts.noise), source: `${src('Experiment 2')}, cases the old model itself passed on only some trials` }
    out[`migration.onerun.${short}.min`] = { text: String(p.oneRun.min), source: `${src('Experiment 2')}, fewest apparent losses across the 16 pairings of one run each` }
    out[`migration.onerun.${short}.max`] = { text: String(p.oneRun.max), source: `${src('Experiment 2')}, most apparent losses across the 16 pairings of one run each` }
    const s3 = src('Experiment 3')
    out[`${k}.fenced.before`] = { text: String(p.current.shape.fenced), source: `${s3}, JSON answers inside a code fence` }
    out[`${k}.fenced.after`] = { text: String(p.candidate.shape.fenced), source: `${s3}, JSON answers inside a code fence` }
    out[`${k}.cost.before`] = { text: migCents(p.current.usdPerCall), source: `${s3}, median cost of a call as the provider billed it` }
    out[`${k}.cost.after`] = { text: migCents(p.candidate.usdPerCall), source: `${s3}, median cost of a call as the provider billed it` }
    out[`${k}.cost.change`] = { text: migChange(p.current.usdPerCall, p.candidate.usdPerCall), source: `${s3}, change in the median cost of a call` }
    out[`migration.cost.${short}`] = { text: absChange(p.current.usdPerCall, p.candidate.usdPerCall), source: `${s3}, change in the median cost of a call` }
    out[`${k}.time.before`] = { text: migMs(p.current.medianMs), source: `${s3}, median time to answer` }
    out[`${k}.time.after`] = { text: migMs(p.candidate.medianMs), source: `${s3}, median time to answer` }
  }

  // Experiment 3: the shape of the JSON answers (the triage cases, every trial).
  out['migration.shape.json'] = { text: String(triage * rec.trials), source: src('Experiment 3, JSON answers per model') }
  for (const [short, model] of Object.entries(MIGRATION_SHAPE)) {
    const t = rec.pairs.flatMap((p) => [p.current, p.candidate]).find((x) => x.model === model)
    if (!t) throw new Error(`no migration totals for ${model}`)
    out[`migration.shape.${short}.bare`] = { text: String(t.shape.bare), source: src('Experiment 3, JSON answers sent bare') }
    out[`migration.shape.${short}.fenced`] = { text: String(t.shape.fenced), source: src('Experiment 3, JSON answers inside a code fence') }
    out[`migration.shape.${short}.prose`] = { text: String(t.shape.inProse), source: src('Experiment 3, JSON answers inside prose') }
  }

  // Experiment 4: the no-go successors on a rewritten system prompt, as the lab's section derives it.
  const psrc = `Model migration lab, Experiment 4 (${MIGRATION_LAB}/prompt-port.json, sorted against recording.json)`
  const informed = wonBack(port, 'informed')
  const blind = wonBack(port, 'blind')
  out['migration.port.lost'] = { text: String(informed.lost), source: `${psrc}, lost cases across the two successors` }
  out['migration.port.informed'] = { text: String(informed.wonBack), source: `${psrc}, won back by the rewrite that saw the lost cases` }
  out['migration.port.blind'] = { text: String(blind.wonBack), source: `${psrc}, won back by the rewrite that saw none` }
  for (const r of portedPairs(rec, port)) {
    const k = `migration.port.${migShort(r.pair.id)}.${r.arm}`
    out[`${k}.won`] = { text: String(r.wonBack), source: `${psrc}, lost cases passed on every trial after the rewrite` }
    out[`${k}.new`] = { text: String(r.newlyLost.length), source: `${psrc}, cases not lost before that failed on every trial after the rewrite` }
    out[`${k}.after`] = { text: migPct(r.passAfter), source: `${psrc}, the successor’s share of trials passed after the rewrite` }
    if (r.arm === 'informed') out[`migration.port.${migShort(r.pair.id)}.after`] = out[`${k}.after`]
  }

  // Experiment 6: the Stack's grading against the lab's own grader.
  const asrc = `Model migration lab, Experiment 6 (${MIGRATION_LAB}/stack-arm.json)`
  const same = arm.pairs.filter((p) => p.stackVerdict === p.labVerdict && p.stackLost === p.labLost).length
  out['migration.arm.answers'] = { text: count(arm.answers), source: `${asrc}, stored answers graded again` }
  out['migration.arm.differ'] = { text: String(arm.differ.length), source: `${asrc}, model and case pairs the two graders count differently` }
  out['migration.arm.comparisons'] = { text: count(arm.pairs.reduce((n, p) => n + p.cases, 0)), source: `${asrc}, case comparisons across the six pairs` }
  out['migration.arm.same-kind'] = { text: count(arm.pairs.reduce((n, p) => n + p.sameKind, 0)), source: `${asrc}, case comparisons both graders sort the same way` }
  out['migration.arm.verdicts'] = { text: String(arm.pairs.length), source: `${asrc}, verdicts` }
  out['migration.arm.verdicts-same'] = { text: String(same), source: `${asrc}, verdicts and lost counts both graders reach` }
  out['migration.arm.expected'] = { text: String(arm.planted.expected), source: `${asrc}, the suite’s expected answers` }
  out['migration.arm.expected-passed'] = { text: String(arm.planted.expectedPassed), source: `${asrc}, expected answers the lab’s grader passed` }
  out['migration.arm.wrong'] = { text: String(arm.planted.wrong), source: `${asrc}, planted wrong answers` }
  out['migration.arm.wrong-caught'] = { text: String(arm.planted.wrongCaught), source: `${asrc}, planted wrong answers the lab’s grader failed` }

  // Experiments 7 and 8: request features on all eleven models, and switches between current models.
  const rsrc = `Model migration lab, Experiment 7 (${MIGRATION_LAB}/switch.json); one case per request feature, ${SMALL_WORDS[sw.trials]} trials, ${SMALL_WORDS[sw.models.length] ?? sw.models.length} models`
  const limit = json<{ id: string; params?: { max_tokens?: number } }[]>('labs/migration-lab/cases/requests/requests.json').find((c) => c.id === 'request-max-tokens')?.params?.max_tokens
  const limitFeature = sw.features.find((f) => f.id === 'max-tokens')
  if (!limit || !limitFeature) throw new Error('the migration lab has no reply-limit request case')
  out['migration.req.features'] = { text: String(sw.features.length), source: `${rsrc}, request features` }
  out['migration.req.models'] = { text: String(sw.models.length), source: `${rsrc}, models` }
  out['migration.req.limit'] = { text: String(limit), source: 'Model migration lab, Experiment 7, the reply limit sent (labs/migration-lab/cases/requests/requests.json)' }
  out['migration.req.cut'] = { text: String(sw.models.filter((m) => limitFeature.cells[m.id].passed === 0 && limitFeature.cells[m.id].cut === limitFeature.cells[m.id].trials).length), source: `${rsrc}, models whose every reply stopped at the limit before an answer` }
  out['migration.req.fixed'] = { text: String(sw.rules.rows.filter((r) => r.passed === r.trials).length), source: `${rsrc}, request breaks the Stack’s three rules fixed on every trial of a replay` }
  out['migration.req.rules'] = { text: String(sw.rules.rows.length), source: `${rsrc}, request breaks the three rules were replayed on` }
  for (const f of migBrokenFeatures(sw)) out[`migration.req.${f.id}.passed`] = { text: String(sw.models.filter((m) => f.cells[m.id].passed === f.cells[m.id].trials).length), source: `${rsrc}, models that passed the feature on every trial` }

  const ssrc = `Model migration lab, Experiment 8 (${MIGRATION_LAB}/switch.json); the same ${sw.suite.cases} calls, ${SMALL_WORDS[sw.trials]} trials a model`
  const six = migLargerSwitches(sw)
  for (const [short, model] of Object.entries(MIGRATION_CURRENT)) {
    const from = six.find((p) => p.from === model)
    if (!from) throw new Error(`no switch from ${model}`)
    out[`migration.switch.${short}`] = { text: migPct(from.passRate.before), source: `${ssrc}, share of trials passed` }
  }
  out['migration.switch.pairs'] = { text: String(six.length), source: `${ssrc}, switches between the three larger current models` }
  out['migration.switch.nogo'] = { text: String(six.filter((p) => p.verdict === 'no-go').length), source: `${ssrc}, switches between the three larger current models that got a no-go` }
  for (const p of six) {
    const k = `migration.switch.${migCurrentShort(p.from)}-${migCurrentShort(p.to)}`
    out[`${k}.before`] = { text: migPct(p.passRate.before), source: `${ssrc}, share of trials passed by the model switched from` }
    out[`${k}.after`] = { text: migPct(p.passRate.after), source: `${ssrc}, share of trials passed by the model switched to` }
    out[`${k}.lost`] = { text: String(p.lost.length), source: `${ssrc}, cases the first model passed on every trial and the second failed on every trial` }
  }
  return out
}
// ---- end model migration story block ----

/** Facts that live outside the trace files, each naming where it is written down. Keep these few. */
const NOTED: Record<string, Ref> = {}

/** Outside sources a story cites (content/stories/citations.json): surveys, analysts, papers, vendors, press. */
export interface Citation {
  id: string
  who: string
  title: string
  url: string
  /** YYYY, YYYY-MM or YYYY-MM-DD, as the source dates itself. */
  date: string
  kind: 'survey' | 'analyst' | 'independent' | 'vendor' | 'press'
  /** Figures a story may print with {{num cite.<id>.<key>}}, exactly as the source states them. */
  values?: Record<string, string>
  /** One short line a story may quote with :::quote <id> (under 15 words). */
  quote?: string
}

export const citations = (): Citation[] => json<Citation[]>('apps/hub/content/stories/citations.json')

function citationRefs(): Record<string, Ref> {
  const out: Record<string, Ref> = {}
  for (const c of citations()) for (const [k, v] of Object.entries(c.values ?? {})) out[`cite.${c.id}.${k}`] = { text: v, source: `${c.who}, ${c.title} (${c.date}), ${c.url}`, href: c.url }
  return out
}

/** Assay Platform's public facts: how many experiments can run outside our lab, and the Stacks' releases. */
function platformRefs(): Record<string, Ref> {
  const rsrc = 'packages/tracks/src/runs.ts (how each experiment can run outside our lab)'
  const levels = Object.values(EXPERIMENT_RUNS)
  const rel = STACK_RELEASES.flatMap((r) => r.releases)
  const dates = rel.map((r) => r.date).sort()
  const days = Math.round((Date.parse(dates[dates.length - 1]) - Date.parse(dates[0])) / 86_400_000)
  const relsrc = 'packages/tracks/src/stack-releases.gen.ts (each Stack’s CHANGELOG)'
  return {
    'platform.runs.total': { text: String(levels.length), source: rsrc },
    'platform.runs.replay': { text: String(levels.filter((r) => r.level === 'replay').length), source: rsrc },
    'platform.runs.rerun': { text: String(levels.filter((r) => r.level === 'rerun').length), source: rsrc },
    'platform.runs.rerun-own': { text: String(levels.filter((r) => r.level === 'rerun-own').length), source: rsrc },
    'stacks.releases': { text: String(rel.length), source: relsrc },
    'stacks.release-days': { text: String(days), source: relsrc },
  }
}

let cache: Record<string, Ref> | null = null

/** Every reference a story can use. */
export function refs(): Record<string, Ref> {
  cache ??= { ...harnessRefs(), ...simRefs(), ...migrationRefs(), ...trackRefs(), ...citationRefs(), ...NOTED, ...factoryRefs(), ...platformRefs() }
  return cache
}
