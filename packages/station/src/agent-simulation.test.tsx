import { checkScene } from '@stackassay/scenes'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SIM_LAB_FILE, simLabCells, simLabText } from '../scripts/build-sample'
import { commandLine, defaults } from './actions'
import { AgentSimulationStation, LAB, RECORDING, SAMPLE, SPEC, STAGE_IDS, whySteps, type StageId } from './agent-simulation/Station'
import { CITED } from './agent-simulation/lab-stages'
import { LIVE_SPEC } from './agent-simulation/live'
import { stageNow } from './agent-simulation/live-stages'
import { agentRow } from './agent-simulation/parts'
import { label, landed, pct, read, recordedOrder, unitId, type Sample } from './agent-simulation/sample'
import { screeningScene } from './agent-simulation/scene'
import { fromLive, STATE_KEYS, type SimState } from './agent-simulation/state'
import states from './agent-simulation/states.fixture.json'
import { strays, unbacked } from './ask'
import { STATIONS } from './copy'
import type { Host, HostPlan, HostRun } from './host'
import { asText, changes, parse } from './settings'
import { SLOTS, STATUS_OF, type StationSettings } from './state'
import { Station, STATUS_STAGES, type Screen, type StationCtx } from './station'
import { quality, time, usd } from './triangle'

const html = (start: Screen<StageId>) => renderToStaticMarkup(<AgentSimulationStation start={start} />)
const text = (h: string) =>
  h
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, '’')
    .replace(/\s+/g, ' ')
const plain = (h: string) => text(h).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')

type Own = ReturnType<typeof SPEC.own>
type Ctx = StationCtx<StageId, Sample, Own>
const ctxOf = (spec: typeof SPEC, s: Sample, screen: Screen<StageId>, at: number | null = null): Ctx =>
  ({ spec, s, stage: screen === 'commands' || screen === 'settings' ? 'setup' : screen, screen, own: spec.own(s), unit: null, step: 0, replay: { at, start() {}, stop() {} }, go() {}, command() {}, settings() {}, setOwn() {}, open() {}, setStep() {}, detail: { current: null } }) as Ctx

const copy = STATIONS.find((x) => x.stack === 'agent-simulation')!

describe('the Agent simulation sample', () => {
  it('holds the lab’s own facts as they stand (pnpm --filter @stackassay/station build:sample)', () => {
    expect(readFileSync(SIM_LAB_FILE, 'utf8')).toBe(simLabText())
  })

  // The state document is written by the Stack's own command on the lab's files (the Stacks repo,
  // packages/agent-simulation/scripts/station-sample.ts). Here it is held to the lab's recording of the same grid.
  it('is the Stack’s state document, and agrees with the lab’s recording cell by cell', () => {
    const lab = simLabCells()
    const g = RECORDING.grid
    expect(g.stack).toMatch(/^agent-simulation@\d+\.\d+\.\d+$/)
    const a = g.assay!
    expect(a.cells).toHaveLength(20)
    for (const c of a.cells) {
      const l = lab[c.id]
      expect(l, c.id).toBeDefined()
      expect([c.k, c.n], c.id).toEqual([l.passed, l.n])
      if (l.calls !== null) expect(c.calls, c.id).toBe(l.calls)
      if (l.usd !== null) expect(c.usd, c.id).toBeCloseTo(l.usd, 3)
      expect(c.recordedAt!.slice(0, 10) <= LAB.recordedOn, c.id).toBe(true)
    }
    expect(a.spend.conversations).toBe(a.cells.reduce((n, c) => n + c.n, 0))
    expect(a.spend.usd).toBeCloseTo(a.cells.reduce((n, c) => n + (c.usd ?? 0), 0), 3)
    // Read from files only: no baseline, gate, fidelity or real conversation was made up for it.
    expect([g.baseline, g.gate, g.fidelity]).toEqual([null, null, null])
    expect(g.transcripts.conversations).toBe(0)
    expect(g.config.problem).toBeNull()
    // Every model the document names has the lab's own name.
    for (const m of [...g.setup.agents, ...g.setup.simulators]) expect(LAB.labels[m.name], m.name).toBeTruthy()
  })

  it('holds the numbers the page opens on', () => {
    const r = read(SAMPLE)
    const words = [copy.description, ...copy.lede].join(' ')
    // Three agents, five simulated users, the same 40 retail tasks.
    expect([r.grid.agents.length, r.grid.simulators.length, r.tasks]).toEqual([3, 5, 40])
    expect(words).toContain('three agents against five simulated users on the same 40 retail tasks')
    // Haiku topped two leaderboards, GLM two and DeepSeek one.
    expect(Object.fromEntries(r.tops.map((t) => [t.agent, t.n]))).toEqual({ haiku: 2, glm: 2, deepseek: 1 })
    expect(words).toContain('Haiku topped two leaderboards, GLM two and DeepSeek one')
    // Each agent's score moved 12.5 to 17.5 points with the simulated user.
    expect([Math.min(...r.spread.map((x) => x.pts)), Math.max(...r.spread.map((x) => x.pts))]).toEqual([12.5, 17.5])
    expect(words).toContain('moved 12.5 to 17.5 points')
    // About the size of the swing between two trials of the same pair: the lab's repeat trials and τ²-bench's own.
    expect(LAB.trials.map((t) => t.swingPts)).toEqual([7.5, 12.5, 10])
    expect(LAB.published.maxSwingPts).toBe(12.5)
    // Three of the five ranked the agent handed the right actions no higher.
    expect([r.failedCheck.length, r.checked.length]).toEqual([3, 5])
    for (const t of r.failedCheck) expect(t.check!.marginPts).toBeLessThanOrEqual(0)
    expect(words).toContain('Three of the five simulated users')
    expect(SAMPLE.assay.winner).toBeNull()
    expect(SAMPLE.assay.verdict).toBe('none')
  })

  it('says of the cited research only what the track’s own cited source says', () => {
    // The track's own research data, where the source is cited with its link.
    const cited = readFileSync(new URL('../../tracks/src/agent-simulation.ts', import.meta.url), 'utf8')
    for (const n of CITED.says.match(/\d+(?:\.\d+)?/g)!) expect(cited, n).toContain(n)
    expect(cited).toContain(CITED.url)
  })

  it('draws a scene the grammar accepts', () => {
    const c = checkScene(JSON.stringify(screeningScene(SAMPLE)))
    expect(c.schema).toEqual([])
    expect(c.structure).toEqual([])
  })
})

describe('the Agent simulation station’s stages', () => {
  it('shows the journey with one stage on screen at a time', () => {
    const page = text(html('setup'))
    for (const x of SPEC.stages) expect(page).toContain(x.label)
    expect(page).toContain('Three agents, five simulated users, one grid')
    expect(page).not.toContain('No winner, though every agent led somewhere')
  })

  it('draws every stage, the commands and the settings on the recording with nothing missing', () => {
    for (const s of [...STAGE_IDS, 'commands', 'settings'] as Screen<StageId>[]) {
      const page = plain(html(s).replace(/<pre[\s\S]*?<\/pre>/g, ' '))
      expect(page, s).not.toMatch(/undefined|NaN|\bnull\b|Your flat-plan endpoint/)
      expect(page.length, s).toBeGreaterThan(600)
    }
  })

  it('the tasks shows every task of the grid, and says no wrong ending was planted', () => {
    const page = text(html('tasks'))
    expect(page).toContain('carry no planted wrong endings')
    expect(SAMPLE.domain.tasks.length + SAMPLE.domain.tasksLeft).toBe(40)
  })

  it('the run opens finished, with a cell for every agent under every simulated user and the check’s row', () => {
    const page = text(html('run'))
    expect(page).toContain('20 of 20 cells')
    expect(page).toContain('Replay the run')
    for (const c of SAMPLE.assay.cells.filter((x) => x.kind === 'plain')) expect(page, c.id).toContain(pct(c.rate))
    for (const m of [...SAMPLE.setup.agents, ...SAMPLE.setup.simulators]) expect(page).toContain(LAB.labels[m.name])
  })

  it('the verdict gives the Stack’s own reason in the lab’s names, who led and who can be trusted', () => {
    const page = text(html('verdict'))
    expect(page).toContain('No winner, though every agent led somewhere')
    expect(page).toContain('within the 19.6-point noise')
    expect(page).toContain('Claude Haiku 5.5 led under two simulated users, DeepSeek V4.1 Flash led under one simulated user and GLM-5.3 Flash led under two simulated users')
    expect(page).toContain('3 did not')
    // Fidelity has no result here and no threshold is shown; the outside figure is said to be someone else's.
    expect(page).toContain('No comparison with real conversations is on file.')
    expect(page).toContain('This is cited research, and none of it is the lab’s data.')
    expect(page).not.toMatch(/fidelity (passed|failed)|pass mark of \d/i)
  })


  it('the verdict draws each agent’s corners as a row, from the Stack’s own figures, with its trade sentences under the table', () => {
    const t = SAMPLE.assay.triangle!
    const h = html('verdict')
    const page = text(h)
    expect(h.match(/<tr class="border-t border-line"><th scope="row"[^>]*>[^<]+<\/th><td[^>]*data-corner="quality"/g)).toHaveLength(t.agents.length)
    expect(page).toContain('Quality, time and cost Beside the verdict, and no part of it. Time and cost are the agent’s own, without the simulated customer.')
    for (const a of t.agents) {
      // The lab's grid was timed and priced a reply at a time, so no corner is empty.
      expect(a.reply && a.costBasis, a.agent).toBeTruthy()
      expect(page).toContain(`${label(SAMPLE, a.agent)} ${quality(a.reading, 'conversation')} ${time(a.reply!.medianMs)} ${time(a.reply!.slowestTenthMs)} for the slowest tenth of ${a.reply!.replies} replies.`)
      expect(page).toContain(`${usd(a.reading.cost.perUnitDoneRightUsd)} The agent’s own tokens at its model’s price, an estimate.`)
    }
    for (const x of t.trades) expect(page).toContain(x.trade.says)
    expect(page).not.toContain('are empty here')
    // The site's page is a recording: it has no bar to change.
    expect(page).not.toMatch(/Change the bar|Say what you are trying to get done/)
    // The verdict's row holds the verdict and who led; the table sits directly under that row, above trust.
    expect(page.indexOf('Who led, under whom')).toBeLessThan(page.indexOf('Quality, time and cost'))
    expect(page.indexOf('Quality, time and cost')).toBeLessThan(page.indexOf('Which simulated users to trust'))
  })

  it('a row says what its figures leave out, and an untimed agent has no time put in its place', () => {
    const a = SAMPLE.assay.triangle!.agents[0]
    const old = agentRow(SAMPLE, { ...a, reply: null, costBasis: null, notApart: a.conversations })
    expect([old.time, old.timeMore, old.cost, old.costMore, old.note]).toEqual(['not timed', undefined, 'not priced', undefined, undefined])
    expect(agentRow(SAMPLE, { ...a, notApart: 12 }).note).toBe(`12 of ${a.conversations} conversations were recorded before the agent’s part was counted apart, and are in quality only.`)
    const s = { ...SAMPLE, assay: { ...SAMPLE.assay, triangle: { ...SAMPLE.assay.triangle!, agents: SAMPLE.assay.triangle!.agents.map((x) => ({ ...x, reply: null, costBasis: null, notApart: x.conversations })) } } } as Sample
    const page = text(renderToStaticMarkup(<Station spec={SPEC} state={s} start="verdict" />))
    expect(page).toContain('These conversations were recorded before the agent’s replies were timed and its spend counted apart from the simulated customer’s, so time and cost are empty here. The whole conversation’s figures are never put in their place. A new run fills them.')
    expect(page).toContain('not timed not priced')
  })

  it('the fix shows failed conversations in their words, and every cause as a rule’s reading', () => {
    const page = text(html('fix'))
    const t = SAMPLE.triage!
    expect(page).toContain(`${SAMPLE.conversations.failed} conversations failed`)
    expect(page).toContain(`put ${t.totals.simulatedUser} on the simulated user, ${t.totals.task} on the task and ${t.totals.agent} on the agent`)
    expect(page).toContain('no published accuracy')
    expect(page).toContain('a second reading')
    expect(t.totals.simulatedUser + t.totals.task + t.totals.agent + t.totals.unclear).toBe(t.failed)
  })

  it('the fix carries the task as a cause of its own: the chip, the bar and its legend, its rule, and both counts a restated rate sets aside', () => {
    const markup = html('fix')
    const page = text(markup)
    const t = SAMPLE.triage!
    // The recording holds failures the rules put on the task, each on the rule that reads the scenario's text.
    expect(t.totals.task).toBeGreaterThan(0)
    expect(t.conversations.filter((c) => c.cause === 'task').every((c) => c.rule === 'scenario-silent')).toBe(true)
    expect(t.rules.find((r) => r.rule === 'scenario-silent')).toMatchObject({ side: 'task', n: t.totals.task })
    // Chips, one per cause carried with its words, in the order the Stack takes them.
    const carried = SAMPLE.conversations.shown.map((c) => c.cause)
    expect(carried.slice(0, 4)).toEqual(['simulated user', 'task', 'agent', 'unclear'])
    expect(page).toContain(`The simulated user ${carried.filter((c) => c === 'simulated user').length} The task ${carried.filter((c) => c === 'task').length} The agent ${carried.filter((c) => c === 'agent').length} Unclear ${carried.filter((c) => c === 'unclear').length}`)
    expect(page).toContain('By the rules: the task.')
    // The bar: four fills from the page's tokens, widths from the totals, and the legend's counts.
    expect(markup).toContain(`aria-label="${t.totals.simulatedUser} simulated user, ${t.totals.task} the task, ${t.totals.agent} agent, ${t.totals.unclear} unclear"`)
    for (const [fill, n] of [['bg-you', t.totals.simulatedUser], ['bg-ink-3', t.totals.task], ['bg-ai', t.totals.agent], ['bg-line', t.totals.unclear]] as const) expect(markup).toContain(`class="block ${fill}" style="width:${(n / t.failed) * 100}%"`)
    expect(page).toMatch(new RegExp(`The simulated user ${t.totals.simulatedUser}\\s*The task ${t.totals.task}\\s*The agent ${t.totals.agent}\\s*Unclear ${t.totals.unclear}`))
    // The rules table names the task, with the limit of a text match said.
    expect(page).toContain('scenario-silent names the task')
    expect(page).toContain('a scenario that gives the value in other words')
    // The restated rates: two counts set aside, and the sum is what the restated rate leaves out.
    expect(page).toContain('Set aside, the simulated user’s')
    expect(page).toContain('Set aside, the task’s')
    expect(page).toContain('the failures the rules put on the simulated user and on the task are set aside')
    for (const r of t.rates) expect(r.restatedN, `${r.agent}.${r.simulator}`).toBe(r.n - r.simulatedUser - r.task)
    expect(t.rates.reduce((n, r) => n + r.task, 0)).toBe(t.totals.task)
    expect(page).toContain(`${t.totals.task} failures the rules put on the task.`)
    expect(page).not.toMatch(/on both sides/)
  })

  it('the gate shows no gate, since the recording holds none, and the lab’s real repeat trials', () => {
    const page = text(html('gate'))
    expect(page).toContain('No gate ran in this recording')
    expect(page).toContain('No baseline is stored.')
    expect(page).toContain('These are separate runs from the grid on this page.')
    for (const t of LAB.trials) expect(page).toContain(`${t.passed.join(', ')} of ${t.tasks}`)
    expect(page).not.toMatch(/Held\.|Worse\./)
  })

  it('never claims a run is happening on this page', () => {
    for (const s of STAGE_IDS) expect(text(html(s)), s).not.toMatch(/running now|is running|calls a model now/i)
    expect(text(html('commands'))).toContain('This page is a recording, so nothing runs or is written here.')
  })
})

describe('why a conversation failed, a step at a time', () => {
  it('walks every conversation carried with its words, ending on the rules’ reading', () => {
    expect(SAMPLE.conversations.shown.length).toBeGreaterThan(0)
    for (const c of SAMPLE.conversations.shown) {
      const steps = whySteps(SAMPLE, c)
      expect(steps.length, unitId(c)).toBeGreaterThanOrEqual(4)
      const all = plain(steps.map((x) => renderToStaticMarkup(<>{x.body}</>)).join(' '))
      expect(all, unitId(c)).not.toMatch(/undefined|NaN/)
      if (c.cause) expect(all).toContain('no published accuracy')
    }
  })
})

describe('the spec the Agent simulation Stack fills in', () => {
  it('names every stage once, each under a stage of status, in status’s order', () => {
    expect(SPEC.stages.map((x) => x.id)).toEqual([...STAGE_IDS])
    const order = SPEC.stages.map((x) => STATUS_STAGES.indexOf(x.status))
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(new Set(SPEC.stages.map((x) => x.status))).toEqual(new Set(STATUS_STAGES))
  })

  it('fills the six stages every station has, in order, each under its stage of status', () => {
    expect(SPEC.stages.map((x) => x.slot)).toEqual([...SLOTS])
    for (const x of SPEC.stages) expect(x.status, x.id).toBe(STATUS_OF[x.slot])
  })

  it('opens a unit on a stage that shows units, and names one that does as its home', () => {
    const home = SPEC.stages.find((x) => x.id === SPEC.unit.home)!
    expect(home.units).toBeDefined()
    const first = home.units!.first!(SAMPLE)!
    expect(SAMPLE.conversations.shown.some((c) => unitId(c) === first)).toBe(true)
    expect(SPEC.why.steps(SAMPLE, first, () => {}).length).toBeGreaterThan(3)
  })

  it('plays the replay to its end, a cell a tick in the order the lab recorded them', () => {
    const { of, next } = SPEC.replay!
    let at = 0
    let ticks = 0
    while (at < of(SAMPLE) && ticks++ < 500) at = next(at, SAMPLE)
    expect(ticks).toBe(20)
    expect(landed(SAMPLE, 0).size).toBe(0)
    expect(landed(SAMPLE, 7).size).toBe(7)
    expect(landed(SAMPLE, null).size).toBe(20)
    const order = recordedOrder(SAMPLE.assay.cells).map((c) => c.recordedAt!)
    expect(order).toEqual([...order].sort())
  })

  it('keeps the lab’s words out of what a buyer’s page carries', () => {
    for (const f of ['live.tsx', 'live-stages.tsx', 'live-ask.tsx', 'spec.tsx', 'parts.tsx', 'ask-parts.tsx']) {
      const src = readFileSync(new URL(`agent-simulation/${f}`, import.meta.url), 'utf8')
      expect(src, f).not.toMatch(/from '\.\/(lab-stages|ask|scene|Station)'|lab\.gen\.json|state\.gen\.json/)
    }
  })
})

describe('Ask on the recorded screening', () => {
  const ask = SPEC.ask!
  const every = STAGE_IDS.flatMap((stage) => [null, 7].flatMap((at) => ask.questions.filter((q) => q.on.includes(stage)).map((q) => ({ q, c: ctxOf(SPEC, SAMPLE, stage, at) }))))

  it('offers questions on every stage, and each is on a stage that exists', () => {
    for (const stage of STAGE_IDS) expect(ask.questions.filter((q) => q.on.includes(stage) && q.question(ctxOf(SPEC, SAMPLE, stage))).length, stage).toBeGreaterThanOrEqual(2)
    for (const q of ask.questions) for (const k of q.on) expect([...STAGE_IDS, 'commands', 'settings']).toContain(k)
    expect(new Set(ask.questions.map((q) => q.id)).size).toBe(ask.questions.length)
    expect(ask.questions.length).toBeGreaterThanOrEqual(6)
    expect(ask.questions.length).toBeLessThanOrEqual(10)
  })

  it('answers every prepared question from records on file, with no number outside them', () => {
    let answered = 0
    for (const { q, c } of every) {
      const question = q.question(c)
      if (!question) continue
      const a = q.answer(c)
      expect(unbacked(a, ask.records(c), question), `${q.id} on ${c.stage} at ${c.replay.at}`).toEqual([])
      expect(a.notCovered ? a.from.length === 0 : a.from.length > 0, q.id).toBe(true)
      for (const id of (a.units ?? []).flatMap((u) => u.ids)) expect(SAMPLE.conversations.shown.some((x) => unitId(x) === id), id).toBe(true)
      for (const t of a.then ?? []) expect(t.command ? true : t.go ? STAGE_IDS.includes(t.go) : ask.questions.some((x) => x.id === t.ask), t.label).toBe(true)
      expect(strays(a, SAMPLE.help.verbs), q.id).toEqual([])
      expect([question, ...a.says].join(' '), q.id).not.toMatch(/Your flat-plan endpoint|undefined|NaN/)
      answered++
    }
    expect(answered).toBeGreaterThan(20)
  })

  it('says what the recording says', () => {
    const answer = (id: string, stage: StageId, at: number | null = null) => ask.questions.find((q) => q.id === id)!.answer(ctxOf(SPEC, SAMPLE, stage, at))
    expect(answer('winner', 'verdict').says[0]).toBe('No agent won. Claude Haiku 5.5 led under 2 simulated users, DeepSeek V4.1 Flash led under 1 simulated user and GLM-5.3 Flash led under 2 simulated users, so the winner depended on who played the customer.')
    expect(answer('trust', 'verdict').says[0]).toMatch(/^2 of the 5 the check ran under/)
    expect(answer('gate', 'gate').says[0]).toBe('Nothing in this recording. It compared agents once, stored no baseline, and so ran no gate.')
    expect(answer('moved', 'run', 7).says[0]).toMatch(/^Nothing yet\. 7 of 20 cells are on file\./)
    // Whether simulated users behave like real customers is outside what the recording holds, and Ask says so.
    const real = answer('real', 'verdict')
    expect(real.notCovered).toBe(true)
    expect(real.says.join(' ')).not.toMatch(/\d/)
    // No verdict question is offered while a replay has cells still to land.
    expect(ask.questions.find((q) => q.id === 'winner')!.question(ctxOf(SPEC, SAMPLE, 'run', 7))).toBeNull()
  })

  it('opens as the shared Ask panel on the stage in view', () => {
    const open = plain(renderToStaticMarkup(<AgentSimulationStation start="verdict" asking />))
    expect(open).toContain('Which agent won?')
    for (const q of ['Why is there no winner?', 'Which simulated users can I trust?', 'What would a gate have caught?', 'Do these simulated users behave like real customers?']) expect(open).toContain(q)
    expect(open).toContain('This is a recording, so Ask answers the prepared questions here.')
  })
})

describe('every sim command as an action', () => {
  const cmd = SPEC.commands!
  const help = cmd.help(SAMPLE)
  const verb = (name: string) => help.verbs.find((v) => v.name === name)!

  it('gives every verb of the command an action, or says why it has none', () => {
    expect(help.bin).toBe('sim')
    for (const v of help.verbs) expect(Boolean(cmd.verbs[v.name]) !== Boolean(cmd.without[v.name]), v.name).toBe(true)
    for (const name of [...Object.keys(cmd.verbs), ...Object.keys(cmd.without)]) expect(help.verbs.some((v) => v.name === name), name).toBe(true)
    for (const v of help.verbs.filter((x) => x.spends && x.name !== 'ask')) expect(cmd.verbs[v.name].estimate, v.name).toBeDefined()
    expect(cmd.without.ask).toBeDefined()
    for (const x of Object.values(cmd.verbs)) if (x.opens) expect(STAGE_IDS).toContain(x.opens)
  })

  it('writes only what differs from the config into the command', () => {
    const assay = verb('assay')
    const base = defaults(assay, cmd.config(SAMPLE))
    expect(commandLine('sim', assay, base, base)).toBe('sim assay')
    expect(commandLine('sim', assay, { ...base, 'dry-run': true }, base)).toBe('sim assay --dry-run')
  })

  it('estimates the grid at what a conversation cost in the recording, and nothing on a buyer’s files', () => {
    const est = cmd.verbs.assay.estimate!(SAMPLE, defaults(verb('assay'), cmd.config(SAMPLE)))!
    expect(est.calls).toBe(SAMPLE.assay.spend.calls)
    expect(est.usd).toBeCloseTo(SAMPLE.assay.spend.usd, 6)
    const live = fromLive(RECORDING.grid, RECORDING.help)
    for (const x of Object.values(LIVE_SPEC.commands!.verbs)) expect(x.estimate?.(live, {}) ?? null).toBeNull()
  })

  it('shows the commands by where the work stands, with the open one’s line to copy', () => {
    const page = text(html('commands'))
    for (const g of ['Adopt', 'Prove', 'Fix', 'Run and watch']) expect(page).toContain(g)
    for (const x of Object.values(cmd.verbs)) expect(page).toContain(x.label)
    expect(page).toContain('$ sim init')
    expect(page).not.toMatch(/>Run</)
  })
})

describe('the sim settings', () => {
  const cmd = SPEC.commands!
  const { fields } = cmd.help(SAMPLE).config
  const values = cmd.config(SAMPLE)

  it('shows every setting as the file holds it, and reads its own text back unchanged', () => {
    for (const f of fields) {
      const before = values?.[f.key] ?? f.default
      const p = parse(f, asText(f, before))
      if (!('value' in p)) continue
      // A list is saved as typed, one value a comma, and a number inside a map as its text: the Stack reads both back.
      if (f.type === 'list') expect(String(p.value).split(','), f.key).toEqual(before ?? [''])
      else if (f.type === 'map') expect(Object.fromEntries(Object.entries(p.value as object).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), f.key).toEqual(Object.fromEntries(Object.entries(before as object).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)])))
      else expect(String(p.value), f.key).toBe(String(before ?? ''))
    }
    // A map that holds a list or a map of its own reads back as one, so a save never turns it into text.
    const map = (key: string) => fields.find((f) => f.key === key)!
    expect(parse(map('record'), asText(map('record'), { redact: ['a,b', 'c'], maxBodyBytes: 10, port: 1 }))).toEqual({ value: { redact: ['a,b', 'c'], maxBodyBytes: '10', port: '1' } })
    expect(parse(map('fidelity'), asText(map('fidelity'), values!.fidelity))).toEqual({ value: { minReal: '20', thresholds: {} } })
    expect(html('settings')).not.toContain('[object Object]')
    expect(changes(fields, values, {})).toEqual([])
    const page = text(html('settings'))
    for (const l of cmd.leaves) expect(page).toContain(l)
  })

  it('says what a change puts out of date', () => {
    expect(cmd.outdates!(['trials'])).toBeTruthy()
    expect(cmd.outdates!(['maxUsd'])).toBeNull()
  })
})

const PLAN: HostPlan = { id: 'p1', steps: [], dryRun: false, maxUsd: 1, spentUsd: 0, startedAt: '2026-12-01T10:00:00Z', endedAt: null, stopped: false, why: null }

describe('the Agent simulation station on a buyer’s machine', () => {
  const help = RECORDING.help
  const run: HostRun = { id: 'r1', verb: 'validate', line: 'sim validate', startedAt: '2026-12-01T10:00:00Z', endedAt: '2026-12-01T10:00:01Z', code: 0, stopped: false, longRunning: false, log: [], lines: 0 }
  const SETTINGS: StationSettings = { may: 'run', ask: { model: '', may: 'fill' }, locked: false, mayNow: 'run', askMayNow: 'fill', canAsk: true, problem: null }
  const host: Host = { start: async () => run, read: async () => run, stop: async () => run, save: async () => {}, refresh: () => {}, runs: [run], settings: SETTINGS, set: async () => {}, outcome: async () => {}, models: async () => {}, ask: async () => ({ question: '', model: 'm', answer: null, problems: [], records: [], calls: 1, usd: null, month: null }), plan: async () => PLAN, planNow: async () => null, stopPlan: async () => null, planAtLoad: null, prices: async () => ({ asOf: '2026-12-01', rows: [] }), folders: async () => ({ path: '', parent: null, folders: [], files: [] }) }
  /**
   * A repo at each point of the work, as the Stack's own command printed it (`sim station --state --json`): nothing
   * set up, a domain, the domain proved, real conversations kept, a grid half run, finished, with no simulated user
   * trusted, a baseline stored, a gate that held and one that found a regression.
   */
  const REPOS = states as unknown as Record<'empty' | 'domain' | 'validated' | 'transcripts' | 'assay-half' | 'assay-finished' | 'assay-untrusted' | 'baseline' | 'gate-passed' | 'gate-regression', SimState>
  type Repo = keyof typeof REPOS
  const KEYS = Object.keys(REPOS) as Repo[]
  const live = (k: Repo): Sample => fromLive(REPOS[k], help)
  const said = (x: string) => x.replace(/'/g, '’').replace(/\s+/g, ' ')
  const page = (k: Repo, start: Screen<StageId>, h: Host | undefined = host) => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live(k)} start={start} host={h} />))

  it('reads ten states, each the shape the mirror type names', () => {
    expect(KEYS).toHaveLength(10)
    const seen: Record<string, Set<string>> = {}
    const hold = (part: keyof typeof STATE_KEYS, o: unknown, where: string) => {
      if (!o || typeof o !== 'object') return
      const allowed = STATE_KEYS[part] as readonly string[]
      for (const key of Object.keys(o)) {
        expect(allowed, `${where}: ${part}.${key} is not in the mirror type`).toContain(key)
        ;(seen[part] ??= new Set()).add(key)
      }
    }
    for (const k of KEYS) {
      const s = REPOS[k]
      hold('state', s, k)
      hold('status', s.status, k)
      hold('setup', s.setup, k)
      for (const m of [...s.setup.agents, ...s.setup.simulators]) hold('named', m, k)
      for (const c of s.setup.cells) hold('planned', c, k)
      hold('domain', s.domain, k)
      for (const t of s.domain.tools) hold('tool', t, k)
      for (const t of s.domain.tasks) hold('task', t, k)
      hold('assay', s.assay, k)
      for (const c of s.assay?.cells ?? []) hold('cell', c, k)
      for (const c of s.assay?.knownBetter ?? []) hold('knownBetter', c, k)
      for (const c of s.assay?.trust ?? []) hold('trust', c, k)
      hold('conversations', s.conversations, k)
      for (const c of s.conversations.shown) hold('conversation', c, k)
      hold('triage', s.triage, k)
      for (const c of s.triage?.rates ?? []) hold('rate', c, k)
      for (const c of s.triage?.conversations ?? []) hold('triaged', c, k)
      hold('fidelity', s.fidelity, k)
      hold('transcripts', s.transcripts, k)
      hold('baseline', s.baseline, k)
      for (const c of s.baseline?.simulators ?? []) hold('baselineSim', c, k)
      hold('gate', s.gate, k)
      for (const c of s.gate?.simulators ?? []) hold('gateSim', c, k)
      for (const c of s.runs) hold('run', c, k)
    }
    // The other way: a key the mirror names is one some state document holds, unless no fixture has that part.
    for (const [part, keys] of Object.entries(STATE_KEYS)) if (seen[part]) for (const key of keys) expect([...seen[part]], `${part}.${key} is in no state document`).toContain(key)
  })

  it('draws all six stages, the commands and the settings in every state, and says nothing of the lab or a recording', () => {
    for (const k of KEYS)
      for (const stage of [...STAGE_IDS, 'commands', 'settings'] as Screen<StageId>[]) {
        // What the files hold (a scenario, a customer's words) is the buyer's own text, so it is left out of the check on ours.
        const t = plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live(k)} start={stage} host={host} />).replace(/<pre[\s\S]*?<\/pre>/g, ' '))
        // The settings screen prints the Stack's own help, which says of one default that it is what the lab ran with.
        expect(stage === 'settings' ? t.replace('Four at once, as the lab ran.', '') : t, `${k} ${stage}`).not.toMatch(/the lab|lab’s|is a recording|the recording|replay the run|a replay|\[object Object\]|undefined|NaN|\bnull\b/i)
        for (const x of LIVE_SPEC.stages) expect(t).toContain(x.label)
      }
  })

  it('opens on the stage the next command belongs to', () => {
    for (const k of KEYS) {
      const now = stageNow(live(k))
      expect(STAGE_IDS, k).toContain(now.stage)
      const next = REPOS[k].status.next
      if (next) expect(next.startsWith(`sim ${now.verb}`), `${k}: ${next}`).toBe(true)
    }
    expect(stageNow(live('empty'))).toEqual({ stage: 'setup', verb: 'init' })
    const none = { ...REPOS['gate-passed'], status: { ...REPOS['gate-passed'].status, stage: 'watch' as const, next: null } }
    expect(stageNow(fromLive(none, help))).toEqual({ stage: 'gate', verb: null })
    // The site's recording has no step in hand.
    expect(SPEC.now!(SAMPLE)).toBeNull()
  })

  it('where the plain agent passed every task, the verdict says the known-better check had nothing to tell and who is trusted on the known-worse arm', () => {
    const a = SAMPLE.assay
    const row = (t: (typeof a.trust)[number], kw: number | null) => ({ ...t, trusted: kw !== null, check: { ...t.check!, plain: 1, kb: 1, marginPts: 0, passes: false, headroom: false }, ...(kw === null ? {} : { knownWorse: { simulator: t.simulator, agent: t.check!.agent, tasks: 12, plain: 1, kw, gapPts: Math.round((1 - kw) * 1000) / 10, lower: true }, onKnownWorse: true }) })
    const of = (kw: number | null) => ({ ...SAMPLE, assay: { ...a, trust: a.trust.slice(0, 2).map((t) => row(t, kw)) } }) as Sample
    const draw = (s: Sample) => text(renderToStaticMarkup(<Station spec={SPEC} state={s} start="verdict" />))
    const on = draw(of(0.5))
    expect(on).toContain('The known-better check ran under 2 simulated users. None ranked the agent handed the expected actions higher. Under all of them the plain agent passed every task, so that check had nothing to tell. Each ranked the same model with your policy withheld lower, so their scores count.')
    expect(on).toContain('Policy withheld')
    expect(on.match(/50%, 50 points lower Count/g)).toHaveLength(2)
    const off = draw(of(null))
    expect(off).toContain('The known-worse arm settles it. The same model runs with your policy withheld, and a simulated user that ranks it lower is trusted.')
    expect(off).not.toContain('Policy withheld')
    expect(read(of(0.5))).toMatchObject({ passedCheck: [], failedCheck: [] })
    expect(read(of(0.5)).onKnownWorse).toHaveLength(2)
    // The site's recording ran no such arm, and its table has no such column.
    expect(text(html('verdict'))).not.toContain('Policy withheld')
  })

  it('set up says where the repo stands in the Stack’s own words, with the next command', () => {
    for (const k of KEYS) {
      const t = page(k, 'setup')
      expect(t, k).toContain(said(REPOS[k].status.why))
      if (REPOS[k].status.next) expect(t, k).toContain(`$ ${REPOS[k].status.next}`)
    }
  })

  it('says what to do first in an empty repo', () => {
    expect(page('empty', 'tasks')).toContain('No domain is on file yet.')
    expect(page('empty', 'run')).toMatch(/There is no grid to run yet|Nothing has run yet/)
    expect(page('empty', 'verdict')).toContain('No assay is on file.')
    expect(page('empty', 'fix')).toContain('Nothing has run, so nothing has failed.')
    expect(page('empty', 'gate')).toContain('No baseline is stored.')
  })

  it('the tasks shows the domain and whether it is proved', () => {
    expect(page('domain', 'tasks')).toContain('nothing is proved yet')
    const v = REPOS.validated.domain.validated!
    expect(page('validated', 'tasks')).toContain(`${v.wrongCaught} of ${v.wrong} planted wrong endings were caught`)
    for (const t of REPOS.validated.domain.tools) expect(page('validated', 'tasks')).toContain(t.name)
  })

  it('the run says how far the cells on file have got, and what is missing', () => {
    const half = REPOS['assay-half'].assay!
    const t = page('assay-half', 'run')
    expect(t).toContain(`${half.cells.filter((c) => c.onFile).length} of ${half.cells.length} cells`)
    expect(t).toContain('Still to run')
    expect(page('assay-finished', 'run')).toContain('Every cell is on file.')
  })

  it('the verdict is the Stack’s own, or its reason for having none, and fidelity is only what is on file', () => {
    for (const k of KEYS) {
      const a = REPOS[k].assay
      const t = page(k, 'verdict')
      if (a) expect(t, k).toContain(said(a.reason))
      else expect(t, k).toContain('No assay is on file.')
      // No state holds a comparison, so each says what recording real conversations would add, and shows no result.
      expect(REPOS[k].fidelity, k).toBeNull()
      expect(t, k).toContain('No comparison with real conversations is on file.')
      expect(t, k).toContain('has no pass mark of its own')
    }
    expect(page('assay-half', 'verdict')).toContain('Cells are still missing')
    expect(page('transcripts', 'verdict')).toContain(`${REPOS.transcripts.transcripts.conversations} real conversations are kept`)
  })

  it('the fix names a cause only as a rule’s reading, and says when triage has not read the run', () => {
    for (const k of KEYS) {
      const s = REPOS[k]
      const t = page(k, 'fix')
      if (s.triage) expect(t, k).toContain('no published accuracy')
      else if (s.conversations.failed) expect(t, k).toContain('Triage has not read this run.')
    }
  })

  it('the gate shows the baseline and the gate on file, or says what a baseline would store', () => {
    expect(page('assay-finished', 'gate')).toContain('A baseline is the agent you have now under every simulated user, on two trials or more')
    const b = REPOS.baseline.baseline!
    expect(page('baseline', 'gate')).toContain(`stored on`)
    expect(page('baseline', 'gate')).toContain('No gate has run.')
    expect(b.trials).toBeGreaterThanOrEqual(2)
    expect(page('gate-passed', 'gate')).toContain('Held. No regression')
    expect(page('gate-passed', 'gate')).toContain(said(REPOS['gate-passed'].gate!.reason))
    const reg = page('gate-regression', 'gate')
    expect(reg).toContain('Worse. A regression')
    expect(reg).toContain(said(REPOS['gate-regression'].gate!.reason))
    for (const id of REPOS['gate-regression'].gate!.lostTasks) expect(reg).toContain(id)
  })

  it('Ask answers from the repo’s own files in every state, with no number outside the records it cites', () => {
    const ask = LIVE_SPEC.ask!
    let answered = 0
    for (const k of KEYS) {
      const s = live(k)
      for (const stage of [...STAGE_IDS, 'commands'] as Screen<StageId>[]) {
        const c = ctxOf(LIVE_SPEC, s, stage)
        const records = ask.records(c)
        const offered = ask.questions.filter((x) => x.on.includes(stage) && x.question(c))
        expect(offered.length, `${k} ${stage}`).toBeGreaterThanOrEqual(1)
        for (const q of offered) {
          const question = q.question(c)!
          const a = q.answer(c)
          expect(unbacked(a, records, question), `${k} ${stage} ${q.id}`).toEqual([])
          expect(strays(a, help.verbs), `${k} ${stage} ${q.id}`).toEqual([])
          expect([question, ...a.says].join(' '), `${k} ${q.id}`).not.toMatch(/the lab|lab’s|recording\b|undefined|NaN/i)
          for (const id of (a.units ?? []).flatMap((u) => u.ids)) expect(s.conversations.shown.some((x) => unitId(x) === id), id).toBe(true)
          answered++
        }
      }
    }
    expect(answered).toBeGreaterThan(80)
    const next = ask.questions.find((q) => q.id === 'next')!
    expect(next.answer(ctxOf(LIVE_SPEC, live('domain'), 'tasks')).then![0].command).toMatchObject({ verb: stageNow(live('domain')).verb })
    expect(ask.note).not.toMatch(/lab|recording/i)
  })

  it('runs and saves where there is a host, and names every model as the Stack does', () => {
    expect(page('assay-finished', 'commands')).not.toContain('This page is a recording')
    expect(page('assay-finished', 'settings')).not.toContain('This page is a recording')
    for (const v of Object.keys(SPEC.commands!.verbs)) expect(LIVE_SPEC.commands!.verbs[v].label).toBe(SPEC.commands!.verbs[v].label)
    // On a buyer's files the flat-plan endpoint goes by the Stack's name for it, never the lab's.
    expect(label(live('assay-finished'), 'plan')).toBe('Your flat-plan endpoint')
    expect(label(SAMPLE, 'plan')).toBe(LAB.labels.plan)
  })
})
