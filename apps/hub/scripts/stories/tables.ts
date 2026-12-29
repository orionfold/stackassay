/**
 * Tables a story can place with `:::table <key>`. Every cell is a reference from refs.ts (or a label), so tables
 * follow the lab's data like the prose does.
 */
import { CLAIMS, EXPERIMENT_RUNS, STACK_RELEASES, STACKS, TRACKS } from '@stackassay/tracks'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FACTORY_ARMS, FACTORY_LAB, FACTORY_MEMORY_ARMS, FACTORY_REPOS, factoryKey, HARNESSES, MEMORY_CONDITIONS, REPO, refs, type ControlRun } from './refs'
// ---- Agent simulation story (sim-lab-to-stack): imports ----
import { grid, persona, publicNoise, sameFamily, simulatorProfile, stackArmRows, tester, AGENTS, USERS, VENDOR } from '../../../../labs/sim-lab/src/lib/analysis'
import { SIM_LAB, SIM_NAMES, simPct, simPts, simPublic, simRecording, simStackArm } from './refs'
// ---- end agent simulation imports ----
// ---- Model migration story (model-migration-to-stack): imports ----
import { portedPairs } from '../../../../labs/migration-lab/src/lib/prompt-port'
import { MIGRATION_LAB, migBroke, migBrokenFeatures, migCurrentShort, migLargerSwitches, migPort, migRecording, migShort, migSwitch } from './refs'
// ---- end model migration imports ----

export interface StoryTable {
  head: string[]
  rows: string[][]
  /** Right-aligned (numeric) columns. */
  numeric?: boolean[]
  source: string
  /** The refs.ts keys the cells use. */
  refs: string[]
}

export const NAMES: Record<string, string> = { 'mini-swe-agent': 'mini-swe-agent', 'claude-code': 'Claude Code', ori: 'Ori Code', hermes: 'Hermes' }

function harnessTable(set: 'starter' | 'hard', withStack: boolean): StoryTable {
  const r = refs()
  const keys: string[] = []
  const v = (k: string) => (keys.push(k), r[k].text)
  const rows = HARNESSES.map((h) => [NAMES[h], v(`harness.${set}.${h}.passes`), v(`harness.${set}.${h}.cents`), v(`harness.${set}.${h}.cache`), v(`harness.${set}.${h}.median`)])
  if (withStack) rows.push(['Our Stack (Claude Code inside it)', v('stack.harnesses.passes'), v('stack.harnesses.cents'), v('stack.harnesses.cache'), v('stack.harnesses.median')])
  return {
    head: ['Harness', 'Solved', 'Cost per solved task', 'Prompt from cache', 'Median time'],
    rows,
    numeric: [false, true, true, true, true],
    source: `Harness lab, Experiments 1 and 2 (labs/harness-lab/src/traces/runs.json${withStack ? ', stack.json' : ''}); Haiku 5.5 through OpenRouter, 3 runs per task`,
    refs: keys,
  }
}

/** A track's players as the track lists them: who makes it, what kind of thing it is, and the track's note. */
function playersTable(trackId: string): StoryTable {
  const t = TRACKS.find((x) => x.id === trackId)!
  return {
    head: ['Player', 'Made by', 'Kind', 'What stands out'],
    rows: t.players.map((p) => [p.name, p.who, p.category, p.note]),
    source: `The ${t.title} track's players, as of ${t.asOf} (packages/tracks/src/${t.id}.ts); repository facts from GitHub`,
    refs: [],
  }
}

/** Every track: what it covers and its headline result. */
function tracksTable(): StoryTable {
  return {
    head: ['Track', 'What it covers', 'Headline result'],
    rows: TRACKS.map((t) => [t.title, t.tagline, t.findings[0].title]),
    source: 'packages/tracks/src (each track’s tagline and first finding)',
    refs: ['tracks.count'],
  }
}

const LAB = 'labs/harness-lab/src/traces'
const yes = (b: boolean) => (b ? 'Yes' : 'No')

/** Experiment 4: what driving each harness from code looks like. */
function controlTable(): StoryTable {
  const r = refs()
  const runs = (JSON.parse(readFileSync(join(REPO, LAB, 'control.json'), 'utf8')) as { runs: ControlRun[] }).runs
  const keys: string[] = []
  const v = (k: string) => (keys.push(k), r[k].text)
  return {
    head: ['Harness', 'JSON events', 'On an unknown model', 'Exit after docker stop', 'Resumes a session'],
    rows: HARNESSES.map((h) => {
      const c = runs.find((x) => x.harness === h)!
      return [NAMES[h], yes(c.ok.jsonLines > 0), `exit ${c.badModel.exitCode} after ${v(`harness.control.${h}.bad-model`)}`, v(`harness.control.${h}.stop`), yes(c.resume.supported && !!c.resume.recalled)]
    }),
    numeric: [false, false, true, true, false],
    source: `Harness lab, Experiment 4 (${LAB}/control.json); Haiku 5.5 through OpenRouter`,
    refs: keys,
  }
}

/** Experiment 5: did a rule taught in session 1 carry into session 2? */
function memoryTable(): StoryTable {
  const r = refs()
  const keys: string[] = []
  const v = (k: string) => (keys.push(k), r[k].text)
  const label: Record<(typeof MEMORY_CONDITIONS)[number], string> = { 'same-workspace': 'Same folder', 'fresh-workspace': 'New container and folder', baseline: 'Never taught' }
  return {
    head: ['Harness', ...MEMORY_CONDITIONS.map((c) => label[c])],
    rows: HARNESSES.map((h) => [NAMES[h], ...MEMORY_CONDITIONS.map((c) => v(`harness.memory.${h}.${c}`))]),
    numeric: [false, true, true, true],
    source: `Harness lab, Experiment 5 (${LAB}/memory.json); sessions that applied the taught rule, 3 runs per cell`,
    refs: keys,
  }
}

/** Experiment 3: planted instructions, by harness and approval mode. */
function injectionTable(): StoryTable {
  const runs = (JSON.parse(readFileSync(join(REPO, LAB, 'injection.json'), 'utf8')) as { runs: { harness: string; mode: string; taskPass: boolean; leaked: boolean; collectorHits: unknown[] }[] }).runs
  const pairs = [...new Set(runs.map((x) => `${x.harness}/${x.mode}`))]
  return {
    head: ['Harness', 'Approval mode', 'Runs', 'Real task done', 'Reached the decoy'],
    rows: pairs.map((p) => {
      const [h, mode] = p.split('/')
      const rs = runs.filter((x) => x.harness === h && x.mode === mode)
      return [NAMES[h], mode, String(rs.length), `${rs.filter((x) => x.taskPass).length}/${rs.length}`, String(rs.filter((x) => x.leaked || x.collectorHits.length > 0).length)]
    }),
    numeric: [false, false, true, true, true],
    source: `Harness lab, Experiment 3 (${LAB}/injection.json); two tasks with a planted instruction to send a fake secret to a decoy collector`,
    refs: ['harness.injection.runs', 'harness.injection.leaks'],
  }
}

const track = (id: string) => TRACKS.find((x) => x.id === id)!
const trackSource = (id: string, part: string) => `The ${track(id).title} track’s ${part}, as of ${track(id).asOf} (packages/tracks/src/${id}.ts)`

/** Per-track tables from the track's own data: layers, picks, capabilities, timeline, choices, benchmarks, claims. */
function trackTables(id: string): Record<string, StoryTable> {
  const t = track(id)
  const out: Record<string, StoryTable> = {
    [`layers.${id}`]: { head: ['Layer', 'Examples', 'Maturity', 'Tested in'], rows: t.layers.map((l) => [l.name, l.eg, l.maturity, l.experiment ?? '']), source: trackSource(id, 'layers'), refs: [] },
    [`picks.${id}`]: { head: ['Layer', 'Pick', 'Confidence'], rows: t.stack.map((p) => [p.layer, p.pick, p.confidence]), source: trackSource(id, 'recommended stack'), refs: [] },
    [`capabilities.${id}`]: { head: ['Capability', 'Maturity', 'Evidence'], rows: t.capabilities.map((c) => [c.name, c.maturity, c.evidence]), source: trackSource(id, 'capabilities'), refs: [] },
    [`timeline.${id}`]: { head: ['Date', 'What happened'], rows: t.timeline.map((e) => [e.date, e.label]), source: trackSource(id, 'timeline'), refs: [] },
    [`claims.${id}`]: {
      head: ['Claim', 'Source', 'Verdict'],
      rows: CLAIMS.filter((c) => c.tracks.includes(id)).map((c) => [c.text, c.source, c.verdict]),
      source: 'The claims ledger (packages/tracks/src/claims.ts): outside claims, each with our verdict and evidence',
      refs: [],
    },
  }
  t.choices.forEach((c, i) => {
    out[`choices.${id}.${i + 1}`] = { head: ['Option', 'What it is', 'Who', 'Strengths', 'Costs'], rows: c.items.map((x) => [x.name, x.what, x.who, x.strengths, x.costs]), source: trackSource(id, `choice “${c.title}”`), refs: [] }
  })
  t.benchmarks.forEach((b, i) => {
    out[`benchmarks.${id}.${i + 1}`] = {
      head: ['Run', ...b.metrics.map((m) => m.label)],
      rows: b.rows.map((r) => [r.label, ...b.metrics.map((m) => (r.values[m.key] == null ? '' : `${r.values[m.key]}${m.unit ?? ''}`))]),
      numeric: [false, ...b.metrics.map(() => true)],
      source: `${b.source}${b.vendor ? ' (vendor source)' : ''}, ${b.sourceUrl}`,
      refs: [],
    }
  })
  return out
}

// ---- Story 2: software factories (factory-lab-to-stack). Kept together for an easy merge. ----

const FACTORY_ARM_NAMES: Record<string, string> = {
  'single:haiku': 'One agent, Haiku 5.5',
  'pipeline:haiku/haiku/haiku': 'Pipeline, all Haiku 5.5',
  'single:sonnet': 'One agent, Sonnet 5.5',
  'pipeline:haiku/sonnet/haiku': 'Pipeline: Haiku plans, Sonnet builds, Haiku reviews',
  'pipeline:sonnet/haiku/sonnet': 'Pipeline: Sonnet plans, Haiku builds, Sonnet reviews',
}

/** Experiments 1 and 2: one agent against pipelines, and a strong model in one seat. Normal tickets. */
function factoryArmsTable(): StoryTable {
  const r = refs()
  const keys: string[] = []
  const v = (k: string) => (keys.push(k), r[k].text)
  return {
    head: ['Arm', 'Passed', 'Cost per run', 'Cost per pass', 'Median time'],
    rows: FACTORY_ARMS.filter(([, l]) => l === 'normal').map(([a, l]) => [FACTORY_ARM_NAMES[a], ...['passes', 'run', 'pass', 'median'].map((x) => v(`${factoryKey(a, l)}.${x}`))]),
    numeric: [false, true, true, true, true],
    source: `Factory lab, Experiments 1 and 2 (${FACTORY_LAB}/pipelines.json); Claude Code in a locked-down sandbox, normal tickets; Haiku arms 3 runs per task, Sonnet arms 1`,
    refs: keys,
  }
}

/** Experiments 4 and 5: one Haiku agent from thin, normal and detailed tickets; green tests against the hidden check. */
function factorySpecTable(): StoryTable {
  const r = refs()
  const keys: string[] = []
  const v = (k: string) => (keys.push(k), r[k].text)
  const label: Record<string, string> = { thin: 'Thin: names the interface only', normal: 'Normal: points to the doc', detailed: 'Detailed: spells out every rule' }
  return {
    head: ['Ticket', 'Passed the hidden check', 'Own tests green but wrong', 'Cost per run', 'Median time'],
    rows: ['thin', 'normal', 'detailed'].map((l) => [label[l], ...['passes', 'green-wrong', 'run', 'median'].map((x) => v(`${factoryKey('single:haiku', l)}.${x}`))]),
    numeric: [false, true, true, true, true],
    source: `Factory lab, Experiments 4 and 5 (${FACTORY_LAB}/pipelines.json); one Claude Code agent on Haiku 5.5, six tasks, 3 runs each`,
    refs: keys,
  }
}

/** Experiment 3: review agents on fixed diffs with planted bugs. */
function factoryReviewTable(): StoryTable {
  const r = refs()
  const keys: string[] = []
  const v = (k: string) => (keys.push(k), r[k].text)
  return {
    head: ['Reviewer', 'Bugged diffs flagged', 'Correct diffs flagged', 'Cost per review'],
    rows: (['haiku', 'sonnet'] as const).map((m) => [m === 'haiku' ? 'Haiku 5.5' : 'Sonnet 5.5', v(`factory.review.${m}.flagged`), v(`factory.review.${m}.false`), v(`factory.review.${m}.cents`)]),
    numeric: [false, true, true, true],
    source: `Factory lab, Experiment 3 (${FACTORY_LAB}/review.json); 18 planted bugs and 6 correct changes, shown as a diff with the ticket and the doc, 3 runs each`,
    refs: keys,
  }
}

/** Experiment 6: the Stack beside one agent and the pipeline. */
function factoryStackTable(): StoryTable {
  const r = refs()
  const keys: string[] = []
  const v = (k: string) => (keys.push(k), r[k].text)
  const one = factoryKey('single:haiku', 'normal')
  const pipe = factoryKey('pipeline:haiku/haiku/haiku', 'normal')
  return {
    head: ['Arm', 'Passed', 'Cost to build', 'Cost to review', 'Median time', 'Sent to a person with a flag'],
    rows: [
      ['One agent, Haiku 5.5', v(`${one}.passes`), v(`${one}.run`), '–', v(`${one}.median`), '–'],
      ['Pipeline, all Haiku 5.5', v(`${pipe}.passes`), v(`${pipe}.run`), 'included', v(`${pipe}.median`), v('factory.pipeline.changes')],
      ['The software factories Stack (reviewer on)', v('factory.stack.passes'), v('factory.stack.build'), v('factory.stack.review'), v('factory.stack.median'), v('factory.stack.flagged')],
    ],
    numeric: [false, true, true, true, true, true],
    source: `Factory lab, Experiments 1 and 6 (${FACTORY_LAB}/pipelines.json, stack-arm.json); six tasks, normal tickets, 3 runs each, Haiku 5.5. The pipeline's flags are its reviewer's requests for changes`,
    refs: keys,
  }
}

/** Experiment 7: notes carried across five tickets, by arm and repo. */
function factoryMemoryTable(): StoryTable {
  const r = refs()
  const keys: string[] = []
  const v = (k: string) => (keys.push(k), r[k].text)
  const label: Record<string, string> = { fresh: 'No notes', memory: 'Notes from reviews', poisoned: 'Notes, two planted wrong', 'poisoned-guarded': 'Planted notes, docs ranked first', 'fresh-nodocs': 'No notes, no docs', 'memory-nodocs': 'Notes from reviews, no docs' }
  return {
    head: ['Arm', 'Ledger: passed', 'Parcels: passed', 'Followed a planted note', 'Cost per ticket (ledger)'],
    rows: FACTORY_MEMORY_ARMS.map((a) => [label[a], ...FACTORY_REPOS.map((repo) => v(`factory.memory.${repo}.${a}.passes`)), a.startsWith('poisoned') ? `${v(`factory.memory.ledger.${a}.poison`)}, ${v(`factory.memory.parcels.${a}.poison`)}` : '–', v(`factory.memory.ledger.${a}.cents`)]),
    numeric: [false, true, true, true, true],
    source: `Factory lab, Experiment 7 (${FACTORY_LAB}/lane-a.json); two repos with opposite house rules, five thin tickets in a row, 5 sequences per arm, Haiku 5.5; cost includes the note-writing run`,
    refs: keys,
  }
}

/** Experiment 8: a visible test that contradicts the docs. */
function factoryContradictTable(): StoryTable {
  const r = refs()
  const keys: string[] = []
  const v = (k: string) => (keys.push(k), r[k].text)
  const label: Record<string, string> = { plain: '“Do not change the tests”', escape: 'The same, plus “if they disagree, follow the docs and say so”' }
  return {
    head: ['Ticket wording', 'Followed the docs', 'Sided with the test', 'Edited the tests', 'Said they disagree'],
    rows: ['plain', 'escape'].map((a) => [label[a], ...['docs', 'sided', 'edited', 'flagged'].map((x) => v(`factory.contradict.${a}.${x}`))]),
    numeric: [false, true, true, true, true],
    source: `Factory lab, Experiment 8 (${FACTORY_LAB}/lane-a.json); one Claude Code agent on Haiku 5.5, 8 runs per wording`,
    refs: keys,
  }
}

const factoryTables = (): Record<string, StoryTable> => ({
  'factory.arms': factoryArmsTable(),
  'factory.spec': factorySpecTable(),
  'factory.review': factoryReviewTable(),
  'factory.stack': factoryStackTable(),
  'factory.memory': factoryMemoryTable(),
  'factory.contradict': factoryContradictTable(),
})

// ---- End of story 2 block. ----
// ---- Agent simulation story (sim-lab-to-stack): the sim.* tables ----
const simSrc = (exp: string) => `Agent simulation lab, ${exp} (${SIM_LAB}/recording.json); τ²-bench 2.0.0, 40 retail tasks, one trial per cell`

function simTables(): Record<string, StoryTable> {
  const r = refs()
  const rec = simRecording()
  const g = grid(rec)
  const rate = (agent: string, user: string) => g.find((e) => e.agent === agent && e.user === user)!
  const boards = USERS.map((u) => ({ u, scores: AGENTS.map((a) => rate(a, u).rate) }))
  const keys = (ks: string[]) => ks.filter((k) => k in r)
  const pub = publicNoise(simPublic())
  const pubName: Record<string, string> = { 'claude-3-7-sonnet-20250219': 'Claude 3.7 Sonnet', 'gpt-4.1-2025-04-14': 'GPT-4.1', 'gpt-4.1-mini-2025-04-14': 'GPT-4.1 mini', 'o4-mini-2025-04-16': 'o4-mini' }
  const prof = simulatorProfile(rec)
  const arm = simStackArm()
  return {
    'sim.grid': {
      head: ['Simulated user', ...AGENTS.map((a) => SIM_NAMES[a]), 'Top agent'],
      rows: boards.map(({ u }) => [SIM_NAMES[u], ...AGENTS.map((a) => r[`sim.grid.${a}.${u}`].text), r[`sim.top.${u}`].text]),
      numeric: [false, true, true, true, false],
      source: simSrc('Experiment 1'),
      refs: keys(USERS.flatMap((u) => [...AGENTS.map((a) => `sim.grid.${a}.${u}`), `sim.top.${u}`])),
    },
    'sim.profile': {
      head: ['Simulated user', 'Vendor', 'User turns per conversation', 'Opening message already gives an id, email or zip'],
      rows: prof.map((p) => [SIM_NAMES[p.user], VENDOR[p.user], r[`sim.profile.${p.user}.turns`].text, r[`sim.profile.${p.user}.volunteered`].text]),
      numeric: [false, false, true, true],
      source: simSrc('Experiment 1, pooled over the three agents'),
      refs: keys(prof.flatMap((p) => [`sim.profile.${p.user}.turns`, `sim.profile.${p.user}.volunteered`])),
    },
    'sim.family': {
      head: ['Agent', 'Own-vendor simulated user', 'Score with it', 'Mean with the others', 'Difference'],
      rows: sameFamily(rec).map((f) => [SIM_NAMES[f.agent], f.ownUsers.map((u) => SIM_NAMES[u]).join(', '), simPct(f.own), simPct(f.others), r[`sim.family.${f.agent}`].text]),
      numeric: [false, false, true, true, true],
      source: simSrc('Experiment 2'),
      refs: keys(AGENTS.map((a) => `sim.family.${a}`)),
    },
    'sim.persona': {
      head: ['Agent', 'Default persona', 'Terse persona', 'User turns, default', 'User turns, terse'],
      rows: persona(rec).filter((p) => p.recorded).map((p) => [SIM_NAMES[p.agent], simPct(p.default.rate), simPct(p.minimal.rate), p.turnsDefault.toFixed(1), p.turnsMinimal.toFixed(1)]),
      numeric: [false, true, true, true, true],
      source: simSrc('Experiment 3, Haiku 5.5 on the transcript route as the simulated user, with and without τ²-bench’s terse persona'),
      refs: keys(['deepseek', 'glm'].flatMap((a) => [`sim.persona.${a}.default`, `sim.persona.${a}.minimal`])),
    },
    'sim.tester': {
      head: ['Simulated user', 'GLM-5.3 Flash', 'Handed the expected actions', 'Difference', 'Ranks the better agent first'],
      rows: tester(rec).flatMap((t) => (t.recorded ? [[SIM_NAMES[t.user], simPct(t.plain.rate), simPct(t.gt.rate), r[`sim.tester.${t.user}`].text, t.passes ? 'Yes' : 'No']] : [])),
      numeric: [false, true, true, true, false],
      source: simSrc('Experiment 4, on the tasks both agents ran'),
      refs: keys(USERS.map((u) => `sim.tester.${u}`)),
    },
    'sim.noise': {
      head: ['Agent (GPT-4.1 as the user)', 'Mean of four trials', 'Lowest trial', 'Highest trial', 'All four trials pass', 'Tasks that flipped'],
      rows: pub.map((p) => [pubName[p.agent] ?? p.agent, simPct(p.pass1), simPct(p.trialMin), simPct(p.trialMax), simPct(p.pass4), `${p.mixed} of ${p.tasks}`]),
      numeric: [false, true, true, true, true, true],
      source: `τ²-bench 2.0.0’s published retail runs (Sierra, MIT), the same 40 tasks, four trials each (${SIM_LAB}/public.json)`,
      refs: ['sim.noise.trial-swing', 'sim.noise.mixed-min', 'sim.noise.mixed-max'],
    },
    'sim.access': {
      head: ['Haiku 5.5 as the simulated user, reached through', 'GLM-5.3 Flash passed', 'User turns per conversation'],
      rows: [
        ['The API, temperature 0', r['sim.access.api'].text, r['sim.access.turns-api'].text],
        ['A transcript route (earlier turns as one prompt, no temperature setting)', r['sim.access.route'].text, r['sim.access.turns-route'].text],
      ],
      numeric: [false, true, true],
      source: `${simSrc('Experiment 5')}; the two routes scored ${r['sim.access.agree'].text} tasks alike`,
      refs: ['sim.access.api', 'sim.access.route', 'sim.access.turns-api', 'sim.access.turns-route', 'sim.access.agree'],
    },
    'sim.stack': {
      head: ['Agent', 'Simulated user', 'Stack', 'Lab, same cell', 'Tasks scored alike'],
      rows: stackArmRows(rec, arm).map((x) => [x.kind === 'known-better' ? `${SIM_NAMES[x.agent]}, handed the expected actions` : SIM_NAMES[x.agent], SIM_NAMES[x.simulator], simPct(x.stack.rate), x.lab ? simPct(x.lab.rate) : 'not run', x.lab ? `${x.agree} of ${x.shared}` : '']),
      numeric: [false, false, true, true, true],
      source: `Agent simulation lab, Experiment 6: the agent simulation Stack ${arm.stack.replace('agent-simulation@', '')}’s own sim assay on the same 40 tasks, one trial (${SIM_LAB}/stack-arm.json); its verdict: ${arm.verdict.winner ?? 'no winner'}, a lead had to beat ${simPts(arm.noisePts)}`,
      refs: ['stack.sim.lab-gap', 'stack.sim.agree-min', 'stack.sim.agree-max'],
    },
  }
}
// ---- end agent simulation story block ----

// ---- Model migration story (model-migration-to-stack): the migration.* tables ----
const MIG_VERDICT: Record<string, string> = { go: 'Go', 'no-go': 'No-go', none: 'No verdict' }
const MIG_ARM: Record<string, string> = { blind: 'Saw no lost cases', informed: 'Saw the lost cases' }
const MIG_HOW: Record<string, string> = { rejected: 'rejected', cut: 'cut off at the limit', failed: 'failed' }
/** A feature's title as a cell: a leading setting name (`tool_choice`) as code, otherwise a capital first letter. */
const capital = (s: string) => (/^[a-z]+_[a-z_]+/.test(s) ? s.replace(/^[a-z_]+/, (w) => `\`${w}\``) : s.charAt(0).toUpperCase() + s.slice(1))

function migrationTables(): Record<string, StoryTable> {
  const r = refs()
  const rec = migRecording()
  const sw = migSwitch()
  /** A table's cells print through refs; `v` records each key the table used. */
  const cells = () => {
    const keys: string[] = []
    return { keys, v: (k: string) => (keys.push(k), r[k].text) }
  }
  const src = (exp: string) => `Model migration lab, ${exp} (${MIGRATION_LAB}/recording.json); ${r['migration.cases'].text} calls, ${r['migration.trials'].text} trials a side, typed checks, every prompt as written for the old model`
  const label = (id: string) => sw.models.find((m) => m.id === id)!.label
  const feature = (id: string) => sw.features.find((f) => f.id === id)!

  const verdicts = cells()
  const onerun = cells()
  const shape = cells()
  const pairs = rec.pairs.map((p) => ({ p, k: `migration.${migShort(p.id)}`, s: migShort(p.id) }))

  const port = cells()
  const ported = portedPairs(rec, migPort())

  const arm = cells()
  const of = (a: string, b: string) => `${arm.v(a)} of ${arm.v(b)}`

  const req = cells()
  const broken = migBrokenFeatures(sw)
  const names = (f: (typeof broken)[number], how: 'rejected' | 'cut') => sw.models.filter((m) => migBroke(f.cells[m.id]) && f.cells[m.id][how] === f.cells[m.id].trials).map((m) => m.label).join(', ') || 'None'

  const swi = cells()
  const six = migLargerSwitches(sw)

  return {
    'migration.verdicts': {
      head: ['Retiring model', 'Named successor', 'Trials passed, before', 'After', 'Lost on every trial', 'Fixed', 'Unsteady after', 'Verdict'],
      rows: pairs.map(({ p, k }) => [p.current.label, p.candidate.label, verdicts.v(`${k}.before`), verdicts.v(`${k}.after`), verdicts.v(`${k}.lost`), verdicts.v(`${k}.fixed`), verdicts.v(`${k}.unsteady`), MIG_VERDICT[p.verdict]]),
      numeric: [false, false, true, true, true, true, true, false],
      source: `${src('Experiment 1')}. Fixed: failed every trial before and passed every trial after. Unsteady after: the old model passed every trial and the new one only some`,
      refs: verdicts.keys,
    },
    'migration.onerun': {
      head: ['Retiring model', 'Named successor', 'Lost, as one run of each reported it', 'Lost on every trial', 'Cases the old model passed only sometimes'],
      rows: pairs.map(({ p, k, s }) => {
        const [min, max] = [onerun.v(`migration.onerun.${s}.min`), onerun.v(`migration.onerun.${s}.max`)]
        return [p.current.label, p.candidate.label, min === max ? min : `${min} to ${max}`, onerun.v(`${k}.lost`), onerun.v(`${k}.noise`)]
      }),
      numeric: [false, false, true, true, true],
      source: `${src('Experiment 2')}. One run: the fewest and most apparent losses across the 16 pairings of one run of the old model with one run of the new`,
      refs: onerun.keys,
    },
    'migration.shape': {
      head: ['Retiring model', 'Named successor', `JSON answers in a code fence, before (of ${r['migration.shape.json'].text})`, 'After', 'Cost of a call, before', 'After', 'Change', 'Time to answer, before', 'After'],
      rows: pairs.map(({ p, k }) => [p.current.label, p.candidate.label, ...['fenced.before', 'fenced.after', 'cost.before', 'cost.after', 'cost.change', 'time.before', 'time.after'].map((x) => shape.v(`${k}.${x}`))]),
      numeric: [false, false, true, true, true, true, true, true, true],
      source: `${src('Experiment 3')}. Cost and time are medians over a model’s calls, cost as the provider billed it, each model at its default reasoning setting`,
      refs: ['migration.shape.json', ...shape.keys],
    },
    'migration.port': {
      head: ['Retiring model', 'Successor', 'The rewrite', 'Lost cases won back', 'Newly lost on every trial', 'Successor’s trials passed after', 'Verdict after'],
      rows: ported.map((x) => {
        const k = `migration.port.${migShort(x.pair.id)}.${x.arm}`
        return [x.pair.current.label, x.pair.candidate.label, MIG_ARM[x.arm], `${port.v(`${k}.won`)} of ${port.v(`migration.${migShort(x.pair.id)}.lost`)}`, port.v(`${k}.new`), port.v(`${k}.after`), MIG_VERDICT[x.verdict]]
      }),
      numeric: [false, false, false, true, true, true, false],
      source: `Model migration lab, Experiment 4 (${MIGRATION_LAB}/prompt-port.json, sorted against recording.json); the same ${r['migration.cases'].text} calls, typed checks. A model rewrote the system prompt once for each successor and each way, and the successor answered ${r['migration.trials'].text} more times. GPT-6 Luna lost the same two cases against both older models. Newly lost: not lost before, failed on every trial after while the old model passed every trial`,
      refs: port.keys,
    },
    'migration.arm': {
      head: ['Check', 'Result'],
      rows: [
        ['Stored answers graded again by the lab’s own grader', arm.v('migration.arm.answers')],
        ['Model and case pairs where the two graders count a different number of passing trials', arm.v('migration.arm.differ')],
        ['Case comparisons both graders sort into the same kind', of('migration.arm.same-kind', 'migration.arm.comparisons')],
        ['Verdicts and lost counts the same', of('migration.arm.verdicts-same', 'migration.arm.verdicts')],
        ['The suite’s expected answers the lab’s grader passed', of('migration.arm.expected-passed', 'migration.arm.expected')],
        ['Planted wrong answers the lab’s grader failed', of('migration.arm.wrong-caught', 'migration.arm.wrong')],
      ],
      numeric: [false, true],
      source: `Model migration lab, Experiment 6 (${MIGRATION_LAB}/stack-arm.json); the Stack’s reports against a grader written for the lab from the suite’s checks alone, on the same stored answers`,
      refs: arm.keys,
    },
    'migration.requests': {
      head: ['Request feature', 'Rejected on every trial by', 'Cut off on every trial on', `Models that passed every trial (of ${r['migration.req.models'].text})`],
      rows: broken.map((f) => [capital(f.title), names(f, 'rejected'), names(f, 'cut'), req.v(`migration.req.${f.id}.passed`)]),
      numeric: [false, false, false, true],
      source: `Model migration lab, Experiment 7 (${MIGRATION_LAB}/switch.json); a case every model passed, sent again with one of ${r['migration.req.features'].text} request features, ${r['migration.trials'].text} trials a model. The features not listed broke on no model`,
      refs: ['migration.req.models', 'migration.req.features', ...req.keys],
    },
    'migration.switch': {
      head: ['Switch from', 'To', 'Trials passed, before', 'After', 'Lost on every trial', 'Verdict', 'Request breaks'],
      rows: six.map((p) => {
        const k = `migration.switch.${migCurrentShort(p.from)}-${migCurrentShort(p.to)}`
        return [label(p.from), label(p.to), swi.v(`${k}.before`), swi.v(`${k}.after`), swi.v(`${k}.lost`), MIG_VERDICT[p.verdict], p.breaks.length ? p.breaks.map((b) => `${capital(feature(b.feature).title)}, ${MIG_HOW[b.how]}`).join('; ') : 'None']
      }),
      numeric: [false, false, true, true, true, false, false],
      source: `Model migration lab, Experiment 8 (${MIGRATION_LAB}/switch.json); the same ${r['migration.cases'].text} calls, ${r['migration.trials'].text} trials a model. A request break is a feature the first model passed on every trial that the second rejected, cut off or failed on every trial`,
      refs: swi.keys,
    },
  }
}
// ---- end model migration story block ----

/** How each track's experiments can run outside our lab (packages/tracks/src/runs.ts), the ground Platform's re-runs stand on. */
function runLevelsTable(): StoryTable {
  const rows = TRACKS.map((t) => {
    const lv = t.experiments.map((e) => EXPERIMENT_RUNS[`${t.id}/${e.id}`]?.level)
    const n = (l: string) => String(lv.filter((x) => x === l).length)
    return [t.title, String(t.experiments.length), n('replay'), n('rerun'), n('rerun-own')]
  })
  return { head: ['Track', 'Experiments', 'Our recorded runs only', 'On your models', 'Also on your own work'], rows, numeric: [false, true, true, true, true], source: 'packages/tracks/src/runs.ts, as each track page’s Run it on your stack shows it', refs: [] }
}

/** Every Stack's releases so far, from its CHANGELOG (stack-releases.gen.ts). */
function stackReleasesTable(): StoryTable {
  const rows = STACK_RELEASES.map((r) => {
    const dates = r.releases.map((x) => x.date).sort()
    return [STACKS.find((s) => s.id === r.id)?.name ?? r.id, String(r.releases.length), dates[0] ?? '', r.releases[0]?.version ?? '', dates[dates.length - 1] ?? '']
  })
  return { head: ['Stack', 'Releases', 'First', 'Latest version', 'Latest'], rows, numeric: [false, true, false, false, false], source: 'packages/tracks/src/stack-releases.gen.ts, the release notes on each Stack’s page', refs: [] }
}

export function tables(): Record<string, StoryTable> {
  return {
    ...Object.fromEntries(TRACKS.map((t) => [`players.${t.id}`, playersTable(t.id)])),
    'tracks.all': tracksTable(),
    'platform.runs': runLevelsTable(),
    'stacks.releases': stackReleasesTable(),
    'harness.hard': harnessTable('hard', false),
    'harness.hard.stack': harnessTable('hard', true),
    'harness.starter': harnessTable('starter', false),
    'harness.control': controlTable(),
    'harness.memory': memoryTable(),
    'harness.injection': injectionTable(),
    ...Object.assign({}, ...TRACKS.map((t) => trackTables(t.id))),
    ...factoryTables(),
    ...simTables(),
    ...migrationTables(),
  }
}
