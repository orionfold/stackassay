import { checkScene } from '@stackassay/scenes'
import { readdirSync, readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LAB_FILE, labPair, labText } from '../scripts/build-sample'
import { STATIONS } from './copy'
import { ModelMigrationStation, RECORDING, SAMPLE, SPEC, STAGE_IDS, whySteps, type StageId } from './model-migration/Station'
import { KINDS, longDate, pct, progress, read, type Sample } from './model-migration/sample'
import { switchScene } from './model-migration/scene'
import { changed, commandLine, defaults, parseLine } from './actions'
import { ended, estimateSays, estimateThenAsk, httpHost, MAX_TURNS, type Host, type HostAnswer, type HostPlan, type HostRun } from './host'
import { LIVE_SPEC } from './model-migration/live'
import { LiveSwitch, stageNow } from './model-migration/live-stages'
import { fromLive, type MigrationState } from './model-migration/state'
import states from './model-migration/states.fixture.json'
import earlier from './model-migration/states.0-2.fixture.json'
import { AskRail, keptEntries, restoredEntries, stepLine, strays, unbacked, type AskAnswer, type AskEntry, type AskPlan, type PlanControls } from './ask'
import { Done } from './done'
import { ModelsSettings, modelsPatch, patchLines, perMillion, priceFrom } from './models'
import { MonthSpend, monthName, runModels, spendView } from './spend'
import { Switches } from './switches'
import { asText, changes, parse } from './settings'
import { signInOf, SLOTS, STATUS_OF, type ModelsState, type StationSettings } from './state'
import { causes } from './model-migration/ask'
import { cannotYetSays, jobCases, jobSide, JobTable } from './model-migration/parts'
import { Station, STATUS_STAGES, type Screen, type StationCtx } from './station'

const html = (start: Screen<StageId>) => renderToStaticMarkup(<ModelMigrationStation start={start} />)
const text = (h: string) =>
  h
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, '’')
    .replace(/\s+/g, ' ')

describe('the Model migration sample', () => {
  it('holds the lab’s own facts as they stand (pnpm --filter @stackassay/station build:sample)', () => {
    expect(readFileSync(LAB_FILE, 'utf8')).toBe(labText())
  })

  // The state document is written by the Stack's own command on the lab's files (the Stacks repo,
  // packages/model-migration/scripts/station-sample.ts). Here it is held to the lab's recording of the same run.
  it('is the Stack’s state document, and agrees with the lab’s recording call by call', () => {
    const lab = labPair()
    const s = RECORDING.suite
    expect(s.stack).toMatch(/^model-migration@\d+\.\d+\.\d+$/)
    expect(s.cases.map((c) => [c.id, c.kind, c.before.passed, c.before.trials, c.after.passed, c.after.trials]).sort()).toEqual(lab.cases.map((c) => [c.id, c.kind, c.before.passed, c.before.trials, c.after.passed, c.after.trials]).sort())
    expect(s.verdict).toBe(lab.verdict)
    for (const [k, n] of Object.entries(lab.counts)) expect(s.counts[k]).toBe(n)
    expect([s.current!.model, s.candidate!.model]).toEqual([lab.current.model, lab.candidate.model])
    expect([s.current!.passRate, s.candidate!.passRate]).toEqual([lab.current.passRate, lab.candidate.passRate])
    expect([s.current!.usd, s.candidate!.usd]).toEqual([lab.current.usd, lab.candidate.usd])
    expect(s.oneRun!.apparentLosses).toEqual(lab.oneRun.apparentLosses)
    expect(s.trials).toBe(lab.trials)
    // Read from files only: nothing was spent making it, and its config is the one the Stack would read.
    expect(s.ledger.usd).toBe(0)
    expect(s.config.problem).toBeNull()
    expect(s.config.fields.map((f) => f.key)).toContain('serve')
    expect(RECORDING.requests.cases).toHaveLength(SAMPLE.lab.requestFeatures)
  })

  it('counts every case once, and the kinds add up', () => {
    expect(SAMPLE.cases).toHaveLength(100)
    expect(KINDS.reduce((n, k) => n + (SAMPLE.counts[k.kind] ?? 0), 0)).toBe(SAMPLE.cases.length)
    for (const k of KINDS) expect(SAMPLE.cases.filter((c) => c.kind === k.kind)).toHaveLength(SAMPLE.counts[k.kind] ?? 0)
  })

  it('holds the numbers the page opens on', () => {
    const r = read(SAMPLE)
    const copy = STATIONS.find((s) => s.stack === 'model-migration')!
    const lede = copy.lede.join(' ')
    expect(lede).toContain(`${SAMPLE.cases.length} calls`)
    expect(lede).toContain(`${pct(SAMPLE.current.passRate)} and ${pct(SAMPLE.candidate.passRate)}`)
    expect(lede).toContain(`${r.lost.length} calls`)
    expect(lede).toContain(SAMPLE.current.label)
    // Written to be true before and after the date: the date and whose it is, never "is being retired" or "was retired".
    expect(lede).toContain(`${SAMPLE.lab.vendor} set ${longDate(SAMPLE.lab.retires)} as the retirement date for ${SAMPLE.current.label}`)
    for (const s of STAGE_IDS) expect(text(html(s))).not.toMatch(/is being retired|stops answering|was retired/)
    expect(copy.headline).toBe('The pass rate held. Eight calls did not.')
    expect(r.lost).toHaveLength(8)
    expect(SAMPLE.verdict).toBe('no-go')
    expect(SAMPLE.trials).toBe(4)
    expect(copy.description).toContain('100 calls four times')
  })

  it('reads the rewrite from the replay: every lost call back, one newly lost', () => {
    const r = read(SAMPLE)
    expect(r.wonBack).toBe(r.lost.length)
    expect(r.newlyLost).toHaveLength(1)
    expect(SAMPLE.cases.find((c) => c.id === r.newlyLost[0])?.kind).not.toBe('regression')
    expect(r.calls).toBe(400)
  })

  it('draws a scene the grammar accepts', () => {
    const c = checkScene(JSON.stringify(switchScene(SAMPLE)))
    expect(c.schema).toEqual([])
    expect(c.structure).toEqual([])
  })
})

describe('the station’s stages', () => {
  it('shows the journey with one stage on screen at a time', () => {
    const h = html('setup')
    for (const label of ['Set up', 'Your calls', 'The run', 'The verdict', 'What needs you', 'Switch and watch']) expect(h).toContain(label)
    expect(text(h)).toContain('1 accepted, 1 not')
    expect(text(h)).toContain('not moved')
    expect(h.match(/aria-current="step"/g)).toHaveLength(1)
    expect(text(h)).toContain('Name the switch')
    expect(text(h)).not.toContain('Every answer, not an average')
  })

  it('set up shows the lab’s result for every successor, and marks the one played', () => {
    const t = text(html('setup'))
    for (const a of SAMPLE.alternatives) expect(t).toContain(a.label)
    expect(t).toContain('the vendor’s named successor, played here')
    expect(t).toContain(longDate(SAMPLE.lab.retires))
    expect(t).toContain('none of it ran here')
  })

  it('your calls shows a tile a case, the proof of the checks and the estimate', () => {
    const h = html('calls')
    expect(h.match(/aria-pressed/g)).toHaveLength(SAMPLE.cases.length)
    const t = text(h)
    expect(t).toContain(`${SAMPLE.planted.wrongCaught} of ${SAMPLE.planted.wrong} planted wrong answers are caught`)
    expect(t).toContain('800')
    expect(t).toContain(`$${(SAMPLE.current.usd + SAMPLE.candidate.usd).toFixed(2)}`)
  })

  it('the run opens finished, with both models’ calls from the recording', () => {
    const t = text(html('run'))
    expect(t).toContain('400 of 400 calls')
    expect(t).toContain('Verdict: no-go. 8 calls lost on every trial')
    expect(t).toContain('Replay the run')
    // A tile opens its call beside the grid, on this stage: nothing is open until one is chosen.
    expect(t).toContain('Open any tile and the call opens here')
    expect(t).not.toContain('Why this call was lost')
  })

  it('the verdict groups every call by what moved and opens a lost call', () => {
    const h = html('verdict')
    const t = text(h)
    expect(t).toContain(`No-go 8 of ${SAMPLE.cases.length} calls lost on every trial.`)
    for (const k of KINDS) if (SAMPLE.counts[k.kind]) expect(t).toContain(`${k.label}, ${SAMPLE.counts[k.kind]}`)
    expect(t).toContain('Why this call was lost')
    expect(t).toContain('See the Model migration Stack')
    expect(h).toContain('stacks/model-migration/')
  })

  it('never claims a run is happening on this page', () => {
    for (const s of STAGE_IDS) expect(text(html(s))).not.toMatch(/Run it\?|is running|Start the run|has been written|Moved\b/)
  })

  it('the verdict ends on what now: fix, another candidate, or switch anyway', () => {
    const t = text(html('verdict'))
    const r = read(SAMPLE)
    expect(t).toContain(`All ${r.lost.length} were lost for what the model said, and 6 share one system prompt`)
    expect(t).toContain('One request is also rejected outright, and a rule answers it')
    expect(t).toContain('three other successors lost nothing against Gemini 2.5 Flash')
    for (const b of ['See what needs you', 'See the candidates', 'Go to the switch']) expect(t).toContain(b)
  })

  it('what needs you replays the rule and the rewrite, and accepts only the one that held', () => {
    const r = read(SAMPLE)
    const t = text(html('fix'))
    expect(r.breaks.map((f) => f.id)).toEqual(['prefill'])
    expect(r.fixes).toEqual({ accepted: 1, notAccepted: 1, portAccepted: false })
    expect(t).toContain('the answer prefilled with an opening brace, rejected')
    expect(t).toContain('returned an error on 4 of 4')
    expect(t).toMatch(/Replayed on the candidate\s+4 of 4\.\s+Accepted\./)
    // The rewrite that saw the lost calls: all back, one newly lost, so not accepted. The lab's comparison did worse.
    const [informed, blind] = r.arms
    expect(informed).toMatchObject({ arm: 'informed', back: r.lost.length, newly: r.newlyLost, still: 0, accepted: false })
    expect(blind).toMatchObject({ arm: 'blind', back: 5, still: 3, accepted: false })
    expect(blind.newly).toHaveLength(1)
    expect(t).toContain(`Not accepted. All ${r.lost.length} came back and 1 call that ${SAMPLE.current.label} always passed was newly lost`)
    // Judged against the model you run, as the lab's analysis does (labs/migration-lab/src/lib/analysis.test.ts).
    expect([informed.newly, blind.newly]).toEqual([['triage-t04'], ['triage-t06']])
    for (const id of [...informed.newly, ...blind.newly]) expect(SAMPLE.cases.find((c) => c.id === id)!.before.passed).toBe(SAMPLE.trials)
    expect(t).toContain(SAMPLE.port.by)
    expect(t).toContain('Nothing is asked for here')
  })

  it('the switch opens with nothing moved, and says what stays true after the retirement date', () => {
    const h = html('switch')
    const t = text(h)
    expect(h.match(/<select/g)).toHaveLength(2)
    expect(t.match(/The baseline\./g)).toHaveLength(2)
    expect(t).not.toContain('config.json')
    expect(t).toContain(`Its ${read(SAMPLE).calls} answers are kept`)
    expect(t).toContain('Three of the five successors')
    for (const a of SAMPLE.alternatives.filter((x) => x.verdict === 'go')) expect(t).toContain(a.label)
    expect(h).toContain('platform/')
    expect(t).toContain('See the Model migration Stack')
  })
})

describe('why, a step at a time', () => {
  const steps = (id: string) => whySteps(SAMPLE, SAMPLE.cases.find((c) => c.id === id)!, () => {})

  it('ends a lost call at the fix on file, with its own replay', () => {
    const r = read(SAMPLE)
    for (const c of r.lost) {
      const s = steps(c.id)
      expect(s.map((x) => x.title)).toEqual(['The call', 'The model you run', 'The model you would move to', 'The check that caught it', 'The fix on file'])
      const p = r.portOf(c.id)!
      expect(text(renderToStaticMarkup(<>{s[4].body}</>))).toContain(`${p.after} of ${p.trials}`)
    }
  })

  it('marks what differs from a right answer', () => {
    const c = read(SAMPLE).lost.find((x) => x.set === 'triage')!
    expect(renderToStaticMarkup(<>{steps(c.id)[2].body}</>)).toContain('text-warn')
    expect(renderToStaticMarkup(<>{steps('tools-r03')[2].body}</>)).toMatch(/text-warn[^>]*>email_search/)
  })

  it('shows the call the rewrite broke as broken by it, and a held call with four steps', () => {
    const r = read(SAMPLE)
    expect(text(renderToStaticMarkup(<>{steps(r.newlyLost[0])[4].body}</>))).toContain('broke this one')
    const held = SAMPLE.cases.find((c) => c.kind === 'held')!
    expect(steps(held.id)).toHaveLength(4)
  })
})

describe('the spec a Stack fills in', () => {
  it('names every stage once, each under a stage of status, in status’s order', () => {
    expect(SPEC.stages.map((x) => x.id)).toEqual([...STAGE_IDS])
    const order = SPEC.stages.map((x) => STATUS_STAGES.indexOf(x.status))
    expect(order.every((n) => n >= 0)).toBe(true)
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
    expect(SPEC.unit.kind(SAMPLE, first)).toBe('regression')
    expect(SPEC.why.steps(SAMPLE, first, () => {}).length).toBeGreaterThan(3)
  })

  it('plays the replay to its end: the model you run first, then the candidate', () => {
    const { of, next } = SPEC.replay!
    let at = 0
    let ticks = 0
    while (at < of(SAMPLE) && ticks++ < 500) at = next(at, SAMPLE)
    expect(at).toBeGreaterThanOrEqual(SAMPLE.cases.length * 2)
    expect(ticks).toBe(SAMPLE.cases.length / 5 + SAMPLE.cases.length / 4)
  })

  it('keeps the shell free of any Stack’s words', () => {
    // In every Stack a typed question is answered by a model, and 'models' is the kit's own name for a kind of
    // setting, so the shell may say "model". What it may not say is anything only this Stack does with one.
    for (const f of ['shell.tsx', 'station.tsx', 'ask.tsx', 'actions.tsx', 'settings.tsx', 'host.tsx', 'switches.tsx', 'done.tsx']) expect(readFileSync(new URL(f, import.meta.url), 'utf8'), f).not.toMatch(/candidate|trial|swap |migration|retire|the model you run|rewrit/i)
  })
})

describe('Ask’s rail', () => {
  const ask = SPEC.ask!
  // A stage's context as the station hands it to an answer: the recording whole, or a replay part of the way through.
  const ctx = (stage: StageId, at: number | null = null): StationCtx<StageId, Sample, ReturnType<typeof SPEC.own>> => ({ spec: SPEC, s: SAMPLE, stage, own: SPEC.own(SAMPLE), unit: null, step: 0, screen: stage, replay: { at, start() {}, stop() {} }, go() {}, command() {}, settings() {}, setOwn() {}, open() {}, setStep() {}, detail: { current: null } })
  const every = STAGE_IDS.flatMap((stage) => [null, 120].flatMap((at) => ask.questions.filter((q) => q.on.includes(stage)).map((q) => ({ q, c: ctx(stage, at) }))))

  it('holds back an answer with a number no cited record holds, or with no record', () => {
    const records = [{ id: 'a', label: 'the 12 answers', text: 'Lost 8 of 100, 79.5% passed.' }]
    const says = (text: string, from = ['a']): AskAnswer => ({ says: [text], from })
    expect(unbacked(says('8 of 100 were lost, and 79.5% passed, on 12 answers.'), records)).toEqual([])
    expect(unbacked(says('9 were lost.'), records)).toEqual(['The number 9 is not in the records the answer cites.'])
    // Whole numbers: 5 is not in a record that holds 79.5, and 10 is not in one that holds 100.
    expect(unbacked(says('5 and 10.'), records)).toHaveLength(2)
    expect(unbacked(says('8 were lost.', []), records)).toContain('The answer cites no record.')
    expect(unbacked(says('8 were lost.', ['b']), records)[0]).toMatch(/b, which is not on file/)
    expect(unbacked({ says: ['8 lost.'], figure: { label: '7 fixed', node: null }, from: ['a'] }, records)).toEqual(['The number 7 is not in the records the answer cites.'])
    expect(unbacked({ says: ['This station cannot see that.'], from: [], notCovered: true }, records)).toEqual([])
  })

  it('offers questions on every stage, and each is on a stage that exists', () => {
    for (const stage of STAGE_IDS) expect(ask.questions.filter((q) => q.on.includes(stage) && q.question(ctx(stage))).length, stage).toBeGreaterThanOrEqual(2)
    for (const q of ask.questions) for (const k of q.on) expect([...STAGE_IDS, 'commands', 'settings']).toContain(k)
    expect(new Set(ask.questions.map((q) => q.id)).size).toBe(ask.questions.length)
  })

  it('answers every prepared question from records on file, with no number outside them', () => {
    expect(every.length).toBeGreaterThan(20)
    for (const { q, c } of every) {
      const a = q.answer(c)
      expect(unbacked(a, ask.records(c), q.question(c) ?? ''), `${q.id} on ${c.stage}`).toEqual([])
      expect(a.notCovered ? a.from.length === 0 : a.from.length > 0, q.id).toBe(true)
      for (const id of (a.units ?? []).flatMap((u) => u.ids)) expect(SAMPLE.cases.some((x) => x.id === id), id).toBe(true)
      for (const t of a.then ?? []) expect(t.command ? true : t.go ? STAGE_IDS.includes(t.go) : ask.questions.some((x) => x.id === t.ask), t.label).toBe(true)
      expect(strays(a, SAMPLE.help.verbs), q.id).toEqual([])
    }
  })

  it('says what the recording says', () => {
    const answer = (id: string, stage: StageId, at: number | null = null) => ask.questions.find((q) => q.id === id)!.answer(ctx(stage, at))
    const r = read(SAMPLE)
    expect(answer('why', 'verdict').says[0]).toBe('The average is made of different calls. 79.5% to 80.0% of trials is 7 calls fixed and 1 better, against 8 lost on every trial and 4 now unsteady.')
    expect(answer('why', 'verdict').units![0].ids).toEqual(r.lost.map((c) => c.id))
    expect(causes(SAMPLE).map((g) => [g.cause, g.ids.length])).toEqual([['The urgency field changed', 3], ['A different tool was called', 2], ['The intent field changed', 2], ['The consequential field changed', 1]])
    expect(answer('causes', 'verdict').says[0]).toMatch(/^The 8 lost calls fall into 4 causes\. Six are one field/)
    expect(answer('rewrite', 'fix').says.join(' ')).toMatch(/all 8 lost calls pass every time again, and 1 call that always passed now fails every time\..*not accepted\..*won back 5 of 8\./)
    expect(answer('rewrite', 'fix').units).toEqual([{ label: 'Newly lost', ids: ['triage-t04'] }])
    expect(answer('candidate', 'setup').says[0]).toBe('On the lab’s own 100 calls, 3 of the 5 successors it recorded lost nothing against Gemini 2.5 Flash. Gemini 3.5 Flash-Lite, the successor Google named, is not one of them.')
    expect(answer('trials', 'calls').says[0]).toMatch(/any of the 16 ways, and 9 to 10 calls look lost\. All 4 trials a side show 8\./)
    expect(answer('rule', 'fix').says[1]).toMatch(/rejected the answer prefilled with an opening brace on 4 of 4 trials, and with the prefill rule applied it passed 4 of 4, so the rule is accepted\./)
    // A replay part of the way through gives no verdict; the finished recording does.
    expect(answer('so-far', 'run', 120).says[0]).toMatch(/^No verdict yet\. Gemini 2\.5 Flash has answered 100 of 100 calls and Gemini 3\.5 Flash-Lite 20\./)
    expect(answer('so-far', 'run').says[0]).toMatch(/verdict is a no-go.*8 calls are lost on every trial/)
    expect(answer('elsewhere', 'switch').notCovered).toBe(true)
  })

  it('is the shared Ask and Guide layer: a pill until it is opened, then a panel on Ask for the stage in view', () => {
    // Shut, as the station is first drawn: the pill split into Ask and the Guide, and none of the panel.
    const shut = html('verdict')
    expect(shut).toContain('data-assist="pill"')
    expect(shut).toContain('aria-label="Ask about The verdict"')
    expect(shut).not.toContain('role="dialog"')
    const open = renderToStaticMarkup(<ModelMigrationStation start="verdict" asking />)
    expect(open).toContain('data-assist="panel"')
    expect(open).toContain('role="dialog"')
    for (const x of ['aria-label="Make the Guide smaller"', 'aria-label="Close the Guide"', 'role="tablist"']) expect(open).toContain(x)
    const page = text(open)
    // Ask follows the screen in view: its name, and the questions prepared for it.
    expect(page).toContain('Asking about: The verdict')
    expect(page).toContain('Why is this a no-go when the pass rate went up?')
    expect(page).toContain('Which lost calls share a cause?')
    expect(page).not.toContain('Which candidate is worth a run?')
    expect(text(renderToStaticMarkup(<ModelMigrationStation start="setup" asking />))).toContain('Asking about: Set up')
    // Nothing sits under the box but one short line.
    expect(page).not.toContain(ask.note!)
    expect(page).toContain('This is a recording, so Ask answers the prepared questions here.')
    // A recording has no journey of the reader's own, and the Guide says so.
    expect(page).toContain('This page is a recording, so there is no journey of your own to show.')
  })
})

describe('every command as an action', () => {
  const cmd = SPEC.commands!
  const help = cmd.help(SAMPLE)
  const verb = (name: string) => help.verbs.find((v) => v.name === name)!

  it('gives every verb of the command an action, or says why it has none', () => {
    expect(help.bin).toBe('swap')
    for (const v of help.verbs) expect(Boolean(cmd.verbs[v.name]) !== Boolean(cmd.without[v.name]), v.name).toBe(true)
    for (const name of [...Object.keys(cmd.verbs), ...Object.keys(cmd.without)]) expect(help.verbs.some((v) => v.name === name), name).toBe(true)
    // A verb that spends states its calls and cost before it runs.
    // Ask's own command is the one paid verb with no action: Ask's panel is where it is run, and it states its cost there.
    for (const v of help.verbs.filter((x) => x.spends && x.name !== 'ask')) expect(cmd.verbs[v.name].estimate, v.name).toBeDefined()
    expect(cmd.without.ask).toBeDefined()
    // A stage named as where a result is read is one of the Stack's.
    for (const x of Object.values(cmd.verbs)) if (x.opens) expect(STAGE_IDS).toContain(x.opens)
  })

  it('fills a verb’s flags from the config, and writes only what differs into the command', () => {
    const assay = verb('assay')
    const base = defaults(assay, cmd.config(SAMPLE))
    expect(base).toMatchObject({ candidates: 'google/gemini-3.5-flash-lite', trials: '4', 'max-usd': '2', 'dry-run': false })
    expect(commandLine('swap', assay, base, base)).toBe('swap assay')
    expect(commandLine('swap', assay, { ...base, trials: '6', 'no-pilot': true }, base)).toBe('swap assay --trials 6 --no-pilot')
    expect(commandLine('swap', assay, { ...base, candidates: 'a b' }, base, ['--dry-run'])).toBe("swap assay --candidates 'a b' --dry-run")
    // A flag the verb cannot run without is always written, as its placeholder until it is filled in.
    const capture = verb('capture')
    expect(commandLine('swap', capture, defaults(capture, null), defaults(capture, null))).toBe('swap capture --from <calls.jsonl>')
    expect(commandLine('swap', capture, { from: 'calls.jsonl', write: true }, defaults(capture, null))).toBe('swap capture --from calls.jsonl --write')
    // A fixed default stands when the config has none for it.
    expect(defaults(verb('serve'), cmd.config(SAMPLE))).toMatchObject({ port: '8791', host: '127.0.0.1' })
  })

  it('estimates a paid command at what a call cost in the recording', () => {
    const est = (name: string, v = {}) => cmd.verbs[name].estimate!(SAMPLE, { ...defaults(verb(name), cmd.config(SAMPLE)), ...v })!
    expect(est('baseline').calls).toBe(400)
    expect(est('baseline').usd).toBeCloseTo(SAMPLE.current.usd, 6)
    expect(est('assay').usd).toBeCloseTo(SAMPLE.candidate.usd, 6)
    expect(est('assay', { candidates: 'a,b', trials: '6' }).calls).toBe(1200)
    expect(est('adapt').calls).toBe(4)
    expect(est('port').calls).toBe(400)
    expect(cmd.verbs.assay.onFile!(SAMPLE)).toBe('Gemini 3.5 Flash-Lite is a no-go, with 8 calls lost on every trial and 7 fixed. The run cost $0.12.')
  })

  it('shows the commands by where the work stands, with the open one’s line to copy', () => {
    const page = text(html('commands'))
    for (const g of ['Adopt', 'Prove', 'Fix', 'Run and watch']) expect(page).toContain(g)
    for (const x of Object.values(cmd.verbs)) expect(page).toContain(x.label)
    expect(page).toContain('$ swap init')
    expect(page).toContain('This page is a recording, so nothing runs or is written here.')
    expect(page).not.toMatch(/>Run</)
  })

  it('never lets Ask fill in a verb or a flag the command does not have', () => {
    const fills = (verb: string, values: Record<string, string>): AskAnswer => ({ says: [], from: [], then: [{ label: 'Open', command: { verb, values, by: '' } }] })
    expect(strays(fills('assay', { trials: '4', 'max-usd': '0.5' }), help.verbs)).toEqual([])
    expect(strays(fills('assay', { porter: 'x' }), help.verbs)).toEqual(['The answer fills in --porter, which assay does not take.'])
    expect(strays(fills('deploy', {}), help.verbs)).toEqual(['The answer fills in deploy, which is not one of this Stack’s commands.'])
    const goal = SPEC.ask!.questions.find((q) => q.id === 'goal')!
    const c = { spec: SPEC, s: SAMPLE, stage: 'setup', screen: 'setup', own: SPEC.own(SAMPLE), unit: null, step: 0, replay: { at: null, start() {}, stop() {} }, go() {}, command() {}, settings() {}, setOwn() {}, open() {}, setStep() {}, detail: { current: null } } as Parameters<typeof goal.answer>[0]
    const a = goal.answer(c)
    expect(a.then![0].command).toMatchObject({ verb: 'assay', values: { candidates: 'google/gemini-3.5-flash-lite', trials: '4', 'max-usd': '0.5' } })
    // The limit is the question's own number, said back; the cost is the recording's.
    expect(unbacked(a, SPEC.ask!.records(c), goal.question(c)!)).toEqual([])
    expect(unbacked(a, SPEC.ask!.records(c))).toEqual(['The number 50 is not in the records the answer cites.'])
  })
})

describe('settings', () => {
  const cmd = SPEC.commands!
  const { fields, file } = cmd.help(SAMPLE).config
  const values = cmd.config(SAMPLE)
  const field = (key: string) => fields.find((f) => f.key === key)!

  it('shows every setting as the file holds it, and reads its own text back unchanged', () => {
    expect(file).toBe('.stackassay/model-migration/config.json')
    for (const f of fields) {
      const before = values?.[f.key] ?? f.default
      const p = parse(f, asText(f, before))
      // A needed setting with nothing in it is a problem, not a value; every other reads back as it was.
      if ('value' in p) expect(p.value, f.key).toEqual(before)
    }
    expect(changes(fields, values, {})).toEqual([])
    expect(changes(fields, values, Object.fromEntries(fields.map((f) => [f.key, asText(f, values?.[f.key] ?? f.default)])))).toEqual([])
  })

  it('holds a change to the bounds the command enforces', () => {
    expect(parse(field('trials'), '0')).toEqual({ problem: 'No less than 1.' })
    expect(parse(field('trials'), '21')).toEqual({ problem: 'No more than 20.' })
    expect(parse(field('trials'), '2.5')).toEqual({ problem: 'A whole number is needed here.' })
    expect(parse(field('maxUsd'), '0')).toEqual({ problem: 'More than 0.' })
    expect(parse(field('current'), ' ')).toEqual({ problem: 'This one is needed.' })
    expect(parse(field('candidates'), 'a, b')).toEqual({ value: ['a', 'b'] })
    expect(parse(field('serve'), 'triage = a\ntools = b')).toEqual({ value: { triage: 'a', tools: 'b' } })
    expect(parse(field('serve'), 'triage')).toEqual({ problem: 'One a line, as name = value.' })
  })

  it('shows a change as before and after, and says what it puts out of date', () => {
    expect(changes(fields, values, { trials: '6', maxUsd: '0', jobs: '4' })).toEqual([
      { key: 'trials', before: 4, after: 6 },
      { key: 'maxUsd', before: 2, problem: 'More than 0.' },
    ])
    expect(cmd.outdates!(['trials'])).toMatch(/record the model you run and judge the candidate again/)
    expect(cmd.outdates!(['jobs', 'maxUsd'])).toBeNull()
    const page = text(html('settings'))
    for (const f of fields) expect(page).toContain(f.says.replace(/"/g, '&quot;'))
    expect(page).toContain('No changes. A change shows here before it is saved.')
    for (const l of cmd.leaves) expect(page).toContain(l)
  })
})

const PLAN: HostPlan = { id: 'p1', steps: [], dryRun: false, maxUsd: 1, spentUsd: 0, startedAt: '2026-12-01T10:00:00Z', endedAt: null, stopped: false, why: null }

describe('the station on a buyer’s machine', () => {
  const help = RECORDING.help
  const assay = help.verbs.find((v) => v.name === 'assay')!
  const run: HostRun = { id: 'r1', verb: 'validate', line: 'swap validate', startedAt: '2026-12-01T10:00:00Z', endedAt: '2026-12-01T10:00:01Z', code: 0, stopped: false, longRunning: false, log: [], lines: 0 }
  const SETTINGS: StationSettings = { may: 'run', ask: { model: '', may: 'fill' }, locked: false, mayNow: 'run', askMayNow: 'fill', canAsk: true, problem: null }
  const host: Host = { start: async () => run, read: async () => run, stop: async () => run, save: async () => {}, refresh: () => {}, runs: [run], settings: SETTINGS, set: async () => {}, outcome: async () => {}, models: async () => {}, ask: async () => ({ question: '', model: 'm', answer: null, problems: [], records: [], calls: 1, usd: null, month: null }), plan: async () => PLAN, planNow: async () => null, stopPlan: async () => null, planAtLoad: null, prices: async () => ({ asOf: '2026-12-01', rows: [] }), folders: async () => ({ path: '', parent: null, folders: [], files: [] }) }
  /**
   * A repo at each point of the work, as the Stack's own command printed it (`swap station --state --json` on copies
   * of the Stack's conformance sample with files taken away), and the lab's two suites read as a buyer's own files.
   */
  const REPOS = { ...(states as unknown as Record<'empty' | 'nocases' | 'nobase' | 'norun' | 'full', MigrationState>), lost: RECORDING.suite, breaks: RECORDING.requests }
  type Repo = keyof typeof REPOS
  const live = (k: Repo): Sample => fromLive(REPOS[k], help)
  // The page's words as a reader meets them, and a sentence of the Stack's own as the page would show it.
  const plain = (h: string) => text(h).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  const said = (x: string) => x.replace(/'/g, '’').replace(/\s+/g, ' ')
  const page = (k: Repo, start: Screen<StageId>, h: Host | undefined = host) => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live(k)} start={start} host={h} />))

  it('offers another judged candidate’s run where the repo can draw it, and never on a recording', () => {
    const second = { ...REPOS.full.candidates[0], model: 'other/model', verdict: 'no-go' as const, lost: 1, drawn: false }
    const unjudged = { ...second, model: 'third/model', verdict: 'none' as const, lost: 0 }
    const two = fromLive({ ...REPOS.full, candidates: [...REPOS.full.candidates, second, unjudged] }, help)
    const draw = (state: Sample) => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={state} start="verdict" host={host} />))
    // One button, for the judged one; a candidate with no verdict has no run to show.
    expect(draw({ ...two, draw: () => {} }).split('Show this candidate').length - 1).toBe(1)
    expect(draw(two)).not.toContain('Show this candidate')
    expect(draw(two)).toContain('other/model')
  })

  it('hands the command only the flags that differ from what it would run with', () => {
    const base = defaults(assay, { trials: 4, maxUsd: 2, candidates: ['a/b'] })
    expect(changed(assay, {}, base)).toEqual({})
    expect(changed(assay, { trials: '2', 'dry-run': true, 'max-usd': '2' }, base)).toEqual({ trials: '2', 'dry-run': true })
    const capture = help.verbs.find((v) => v.name === 'capture')!
    expect(changed(capture, { from: 'calls.jsonl', write: true }, defaults(capture, null))).toEqual({ from: 'calls.jsonl', write: true })
  })

  it('reads the next command `status` names back into a verb and its flags, and nothing that is not this command’s', () => {
    expect(parseLine(help, 'swap baseline --dry-run')).toEqual({ verb: 'baseline', values: { 'dry-run': true } })
    expect(parseLine(help, 'swap capture --from <calls.jsonl> --write')).toEqual({ verb: 'capture', values: { write: true } })
    expect(parseLine(help, 'swap assay --trials 2 --nonsense x')).toEqual({ verb: 'assay', values: { trials: '2' } })
    expect(parseLine(help, 'rm -rf /')).toBeNull()
    expect(parseLine(help, 'swap nothing')).toBeNull()
  })

  it('says how a run ended in the command’s own meaning of its exit code', () => {
    expect(ended(run, help.exit)).toBe('Exit 0: done, and the answer is yes.')
    expect(ended({ ...run, code: null, stopped: true }, help.exit)).toBe('Stopped.')
  })

  it('draws all six stages in every state a repo passes through, and says nothing of the lab or a recording', () => {
    for (const k of Object.keys(REPOS) as Repo[])
      for (const stage of [...STAGE_IDS, 'commands', 'settings'] as Screen<StageId>[]) {
        // What the files hold (a prompt, an answer) is the buyer's own text, so it is left out of the check on ours.
        const t = plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live(k)} start={stage} host={host} />).replace(/<pre[\s\S]*?<\/pre>/g, ' '))
        expect(t, `${k} ${stage}`).not.toMatch(/the lab|lab’s|recording|recorded on\b|retirement date|undefined|NaN|\bnull\b/i)
        for (const label of LIVE_SPEC.stages.map((x) => x.label)) expect(t).toContain(label)
      }
  })

  it('opens on the stage the next command belongs to, and marks that command as next', () => {
    expect(stageNow(live('empty'))).toEqual({ stage: 'setup', verb: 'init' })
    expect(stageNow(live('nocases'))).toEqual({ stage: 'calls', verb: 'capture' })
    expect(stageNow(live('nobase'))).toEqual({ stage: 'calls', verb: 'validate' })
    // With no start named, the station opens where the work stands.
    const opened = plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('nocases')} host={host} />))
    expect(opened).toContain('No case is on file yet')
    expect(opened).toContain(REPOS.nocases.status.why.slice(0, 40))
    // The stage follows from `status` when its next command belongs to none.
    const none = { ...REPOS.full, status: { ...REPOS.full.status, stage: 'watch' as const, next: null } }
    expect(stageNow(fromLive(none, help))).toEqual({ stage: 'switch', verb: null })
    expect(page('nobase', 'commands')).toMatch(/Prove the checks\s+next/)
    // The site's recording has no step in hand.
    expect(SPEC.now!(SAMPLE)).toBeNull()
  })

  it('set up says where the repo stands in the Stack’s own words, with the next command', () => {
    for (const k of Object.keys(REPOS) as Repo[]) {
      const t = page(k, 'setup')
      expect(t).toContain(said(REPOS[k].status.why))
      for (const w of REPOS[k].status.waits) expect(t).toContain(w)
      if (REPOS[k].status.next) expect(t).toContain(`$ ${REPOS[k].status.next}`)
    }
    expect(page('empty', 'setup')).toContain('No model is named yet')
    expect(page('empty', 'setup')).toContain('No candidate is named yet')
    expect(page('norun', 'setup')).toContain('Not judged yet')
    expect(page('lost', 'setup')).toMatch(/No-go, \d+ lost/)
  })

  it('your calls shows the cases and the proof of the checks, or says there is none', () => {
    expect(page('nocases', 'calls')).toContain('No case is on file yet')
    const s = REPOS.nobase
    expect(page('nobase', 'calls')).toContain(`${s.planted.expectedPassed} of ${s.planted.expected} expected answers pass and ${s.planted.wrongCaught} of ${s.planted.wrong} planted wrong answers are caught`)
    expect(page('nobase', 'calls')).toContain(`${s.cases.length} cases`)
  })

  // Found on the first paid run (2026-12-01): on a fresh repo the next step said the checks were unproven while this
  // panel said they hold. The panel counts as the files are read; status waits for validate's result on file.
  it('your calls says the proof is not on file while status still asks for validate, and drops that once it is', () => {
    const s = REPOS.nobase
    expect(s.status.waits).toContain('The checks are unproven')
    expect(s.status.next).toBe('swap validate')
    const fresh = page('nobase', 'calls')
    expect(fresh).toContain('The checks hold on the files as read just now.')
    expect(fresh).toContain('That proof is not on file yet, so the next step is still swap validate , which records it.')
    expect(fresh).not.toContain('The checks hold. ')
    // Once validate has run, status moves on to the next command and the panel states the proof plainly.
    const proved = { ...s, status: { ...s.status, why: 'The checks hold.', waits: ['No baseline yet'], next: 'swap baseline --dry-run' } }
    const after = plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={fromLive(proved, help)} start="calls" host={host} />))
    expect(after).toContain('The checks hold. Offline and free')
    expect(after).not.toContain('not on file yet')
  })

  it('the run says how far the answers on file have got', () => {
    expect(progress(live('nobase'))).toMatchObject({ a: 0, b: 0, full: false })
    expect(progress(live('norun'))).toMatchObject({ a: 24, b: 0, want: 24, full: false })
    expect(progress(live('full'))).toMatchObject({ a: 24, b: 24, full: true })
    expect(page('nocases', 'run')).toContain('There is no case to run yet')
    expect(page('nobase', 'run')).toContain('Nothing is recorded yet')
    expect(page('norun', 'run')).toContain('The candidate has not answered yet')
    expect(page('norun', 'run')).toContain('24 of 24 calls')
    expect(page('full', 'run')).toContain('Both models have answered every call. 48 answers are on file')
    // A run part of the way: half the baseline's answers.
    const half = { ...REPOS.norun, cases: REPOS.norun.cases.map((c, i) => (i < 3 ? c : { ...c, kind: 'no-baseline' as const, before: { ...c.before, trials: 0, passed: 0, answers: [] } })) }
    expect(text(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={fromLive(half, help)} start="run" host={host} />))).toContain('The baseline is part of the way. 12 of 24 answers')
  })

  it('the verdict is the Stack’s own, or its reason for having none', () => {
    for (const k of ['empty', 'nocases', 'nobase', 'norun'] as Repo[]) {
      expect(page(k, 'verdict')).toContain('No verdict yet')
      expect(page(k, 'verdict')).toContain(said(REPOS[k].reason))
      expect(page(k, 'fix')).toContain('Nothing to fix yet')
    }
    expect(page('full', 'verdict')).toContain('Go None of your')
    expect(page('full', 'verdict')).toContain(said(REPOS.full.reason))
    expect(page('full', 'fix')).toContain('Nothing needs you')
    const lost = REPOS.lost.counts.regression
    expect(page('lost', 'verdict')).toContain(`${lost} of ${REPOS.lost.cases.length} calls`)
    expect(page('lost', 'verdict')).toContain('Fix what was lost')
  })

  it('says a run on other candidates is on file in one line under the verdict, and nothing where there is none', () => {
    const draw = (state: MigrationState, start: Screen<StageId> = 'verdict') => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={fromLive(state, help)} start={start} host={host} />))
    const run = { current: REPOS.full.current!.model, candidates: ['other/model'], verdict: 'no-go' as const, reason: 'One case is lost.', at: '2026-12-08T10:00:00.000Z', file: 'verdict.other-model.json', read: 'swap report --candidates other/model' }
    const one = draw({ ...REPOS.full, sideRuns: [run] })
    expect(one).toContain('A run on other candidates is on file, kept apart from the verdict here. It judged other/model on 8 December 2026 and gave a no-go. Read it again with swap report --candidates other/model')
    // The verdict and the journey's word are still the config's candidate's.
    expect(one).toContain('Go None of your')
    expect(LIVE_SPEC.stages.find((x) => x.id === 'verdict')!.word({ s: fromLive({ ...REPOS.full, sideRuns: [run] }, help) } as never)).toBe('go')
    // Several: one line still, on the newest.
    const two = draw({ ...REPOS.full, sideRuns: [run, { ...run, candidates: ['third/model'], verdict: 'none', at: '2026-12-01T10:00:00.000Z', read: 'swap report --candidates third/model' }] })
    expect(two).toContain('Two runs on other candidates are on file, kept apart from the verdict here. The newest judged other/model')
    expect(two).not.toContain('third/model')
    // With no verdict on the config's candidate yet, the line is under the reason there is none.
    expect(draw({ ...REPOS.norun, sideRuns: [{ ...run, verdict: 'go' }] })).toContain('It judged other/model on 8 December 2026 and gave a go.')
    // None on file, an older document with no list, and the site's recording: no such line.
    for (const state of [{ ...REPOS.full, sideRuns: [] }, REPOS.full, REPOS.lost]) expect(draw(state)).not.toContain('on other candidates')
    expect(RECORDING.suite.sideRuns ?? []).toEqual([])
    expect(text(html('verdict'))).not.toContain('on other candidates')
  })

  it('takes the journey’s word from the verdict over every candidate, and says so where the candidates differ', () => {
    const word = (state: MigrationState) => LIVE_SPEC.stages.find((x) => x.id === 'verdict')!.word({ s: fromLive(state, help) } as never)
    const draw = (state: MigrationState) => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={fromLive(state, help)} start="verdict" host={host} />))
    const first = REPOS.full.candidates[0]
    const second = { ...first, model: 'other/model', verdict: 'no-go' as const, lost: 1, drawn: false }
    // Two candidates in the config: the first, drawn, is a go; the second is a no-go. The verdict on file is a no-go.
    const reason = `other/model is a no-go; ${first.model} is a go. Each candidate's own report says why.`
    const mixed: MigrationState = { ...REPOS.full, candidates: [first, second], overall: { verdict: 'no-go', reason, candidates: [first.model, 'other/model'] } }
    expect(word(mixed)).toBe('no-go over 2 candidates')
    const page = draw(mixed)
    expect(page).toContain('Go None of your')
    expect(page).toContain(`That is ${first.model} on its own. Over the two candidates the config names, the verdict is a no-go, and that is what status reports. “${said(reason)}”`)
    // The drawn candidate with no verdict, another a go: no verdict over both.
    const waiting: MigrationState = { ...REPOS.norun, overall: { verdict: 'none', reason: 'x has no verdict yet; y is a go.', candidates: ['x', 'y'] } }
    expect(word(waiting)).toBe('no verdict yet')
    // Candidates that agree, one candidate, and a document with no overall verdict read as they did.
    expect(word({ ...REPOS.full, overall: { verdict: 'go', reason: 'All 2 candidates are a go.', candidates: [first.model, 'other/model'] } })).toBe('go')
    expect(draw({ ...REPOS.full, overall: { verdict: 'go', reason: 'All 2 candidates are a go.', candidates: [first.model, 'other/model'] } })).not.toContain('on its own')
    expect(word(REPOS.full)).toBe('go')
    expect(fromLive(REPOS.full, help).overall).toEqual({ verdict: 'go', reason: REPOS.full.reason, candidates: [first.model] })
    expect(draw(REPOS.full)).not.toContain('on its own')
    expect(word(REPOS.lost)).toMatch(/^no-go, \d+ lost$/)
  })

  it('what needs you draws the repo’s own request breaks and its one rewrite, by the Stack’s own word', () => {
    const p = REPOS.lost.port!
    const t = page('lost', 'fix')
    expect(t).toContain(p.accepted ? 'Accepted.' : 'Not accepted.')
    expect(t).toContain(`${p.wonBack.length} of ${p.lostBefore.length} lost calls came back`)
    for (const id of p.newlyLost) expect(t).toContain(id)
    expect(read(live('lost')).arms.map((a) => a.arm)).toEqual(['informed'])
    const b = page('breaks', 'fix')
    for (const a of REPOS.breaks.adapted) {
      expect(b).toContain(a.case)
      expect(b).toContain(`${a.passed} of ${a.trials}`)
    }
    expect(REPOS.breaks.adapted.length).toBeGreaterThan(0)
  })

  it('Ask answers from the repo’s own files in every state, with no number outside the records it cites', () => {
    const ask = LIVE_SPEC.ask!
    let answered = 0
    for (const k of Object.keys(REPOS) as Repo[]) {
      const s = live(k)
      for (const stage of [...STAGE_IDS, 'commands'] as Screen<StageId>[]) {
        const c = { spec: LIVE_SPEC, s, stage: stage === 'commands' ? 'setup' : stage, screen: stage, own: LIVE_SPEC.own(s), unit: null, step: 0, replay: { at: null, start() {}, stop() {} }, go() {}, command() {}, settings() {}, setOwn() {}, open() {}, setStep() {}, detail: { current: null } } as StationCtx<StageId, Sample, ReturnType<typeof LIVE_SPEC.own>>
        const records = ask.records(c)
        for (const q of ask.questions.filter((x) => x.on.includes(stage))) {
          const question = q.question(c)
          if (!question) continue
          const a = q.answer(c)
          expect(unbacked(a, records, question), `${k} ${stage} ${q.id}`).toEqual([])
          expect(strays(a, help.verbs), `${k} ${stage} ${q.id}`).toEqual([])
          expect([question, ...a.says].join(' ')).not.toMatch(/the lab|lab’s|recording/i)
          answered++
        }
      }
    }
    expect(answered).toBeGreaterThan(40)
    // The next step is offered on every stage and fills in the command `status` names.
    const next = ask.questions.find((q) => q.id === 'next')!
    const c = { spec: LIVE_SPEC, s: live('nobase'), stage: 'calls', screen: 'calls', own: LIVE_SPEC.own(live('nobase')), unit: null, step: 0, replay: { at: null, start() {}, stop() {} }, go() {}, command() {}, settings() {}, setOwn() {}, open() {}, setStep() {}, detail: { current: null } } as StationCtx<StageId, Sample, ReturnType<typeof LIVE_SPEC.own>>
    expect(next.answer(c).then![0].command).toMatchObject({ verb: 'validate' })
    expect(plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('lost')} start="verdict" host={host} asking />))).toContain('Which lost calls share a cause?')
  })

  it('the switch lists every name the endpoint answers, with what each model’s calls would get', () => {
    for (const k of ['norun', 'full', 'lost'] as Repo[]) {
      const t = page(k, 'switch')
      for (const r of REPOS[k].routes) expect(t).toContain(r.name)
    }
    expect(page('empty', 'switch')).toContain('There is no name to answer yet')
    expect(page('full', 'switch')).toContain('Nothing lost on your 6 calls')
    expect(page('lost', 'switch')).toMatch(/would fail every time/)
  })

  it('warns about a move only when the model moved to is itself a no-go, whichever candidate is listed first', () => {
    // A repo with two candidates: the first in the config a no-go, the second a go (a real run, 2026-12-02).
    const base = live('lost')
    const noGo = base.alternatives.find((x) => x.verdict === 'no-go')!
    const s: Sample = { ...base, verdict: 'no-go', alternatives: [noGo, { ...noGo, to: 'other/safe-model', label: 'other/safe-model', named: false, verdict: 'go', lost: 0 }] }
    const name = s.routes[0].name
    const drawn = (to: string) => {
      const c = { spec: LIVE_SPEC, s, stage: 'switch', screen: 'switch', own: { ...LIVE_SPEC.own(s), serve: { [name]: to } }, unit: null, step: 0, replay: { at: null, start() {}, stop() {} }, go() {}, command() {}, settings() {}, setOwn() {}, open() {}, setStep() {}, detail: { current: null } } as unknown as Parameters<typeof LiveSwitch>[0]['c']
      return plain(renderToStaticMarkup(<LiveSwitch c={c} />))
    }
    const safe = drawn('other/safe-model')
    expect(safe).toContain('That is the whole move')
    expect(safe).not.toContain('does not recommend')
    const risky = drawn(noGo.to)
    expect(risky).toContain(`${noGo.to} got a no-go on your calls, so the Stack does not recommend moving a name to it.`)
  })

  it('runs and saves where there is a host, and says it is a recording where there is none', () => {
    expect(page('full', 'commands')).toMatch(/Run|Start/)
    expect(page('full', 'commands')).not.toContain('This page is a recording')
    expect(html('commands')).toContain('This page is a recording')
    expect(page('full', 'settings')).not.toContain('This page is a recording')
    // Every verb with an action on the site has one here, under the same name.
    for (const v of Object.keys(SPEC.commands!.verbs)) expect(LIVE_SPEC.commands!.verbs[v].label).toBe(SPEC.commands!.verbs[v].label)
    // No estimate at the lab's cost a call is offered on a buyer's files: the command's own dry run prices it.
    for (const x of Object.values(LIVE_SPEC.commands!.verbs)) expect(x.estimate?.(live('full'), {}) ?? null).toBeNull()
    expect(LIVE_SPEC.ask!.note).not.toMatch(/lab|recording/i)
  })

  it('shows the two switches in its header, and holds them where the station was started to show only', () => {
    const at = (settings: StationSettings) => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('full')} start="setup" host={host} settings={settings} />))
    const open = at(SETTINGS)
    // Each switch is one dropdown on the journey's row, named by where it stands; its stops open from it.
    expect(open).toContain('This station may Run with my yes Ask may Fill in')
    expect(open).not.toContain('Show only')
    // The site has no host, so it has no switches.
    expect(html('setup')).not.toContain('This station may')
    // Ask never does more than the station: at show only it answers, whatever its own switch says.
    const shown = at({ ...SETTINGS, may: 'show', mayNow: 'show', ask: { ...SETTINGS.ask, may: 'run' }, askMayNow: 'answer' })
    expect(shown).toContain('This station may Show only Ask may Answer')
    const locked = renderToStaticMarkup(<Switches settings={{ ...SETTINGS, locked: true, mayNow: 'show', askMayNow: 'answer' }} onChange={() => {}} />)
    expect(locked).toContain('started to show only')
    expect(locked.match(/<button[^>]*aria-haspopup="menu"[^>]*disabled/g)).toHaveLength(2)
    expect(renderToStaticMarkup(<Switches settings={{ ...SETTINGS, problem: 'may is one of show, propose, run' }} onChange={() => {}} />)).toContain('the defaults stand')
  })

  it('takes a typed question only where a model is named for Ask and the station may call one', () => {
    const rail = (settings: StationSettings | undefined, h: Host | undefined = host) => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('full')} start="verdict" host={h} settings={settings} asking />))
    // No model named: the box is shut and says how to open it. A model is never assumed.
    expect(rail(SETTINGS)).toContain('Choose a model for Ask')
    expect(rail(SETTINGS)).not.toContain('Until then Ask answers the prepared questions')
    expect(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('full')} start="verdict" host={host} settings={SETTINGS} asking />)).toMatch(/<textarea[^>]*\sdisabled=""/)
    const named = { ...SETTINGS, ask: { ...SETTINGS.ask, model: 'strong' } }
    expect(rail(named)).toContain('Answers on strong, on your own key.')
    expect(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('full')} start="verdict" host={host} settings={named} asking />)).not.toMatch(/<textarea[^>]*\sdisabled=""/)
    expect(rail({ ...named, may: 'show', mayNow: 'show', askMayNow: 'answer' })).toContain('Show only: prepared questions, and no model is called.')
    // A Stack with no ask command shows the box shut; so does the site, which says it is a recording.
    expect(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('full')} start="verdict" host={host} settings={{ ...named, canAsk: false }} asking />)).toMatch(/<textarea[^>]*\sdisabled=""/)
    const site = renderToStaticMarkup(<ModelMigrationStation start="verdict" asking />)
    expect(site).toMatch(/<textarea[^>]*\sdisabled=""/)
    expect(text(site)).toContain('This is a recording, so Ask answers the prepared questions here.')
  })

  it('draws the Guide from the Stack’s own state document: the journey, what blocks, the next step and what is out of date', () => {
    const guide = {
      journey: [
        { id: 'set-up', title: 'Set up this repo', done: false },
        { id: 'named', title: 'Name the model you run and one to move to', done: true, at: { slot: 'setup' } },
        { id: 'proven', title: 'Prove the checks', done: false, at: { slot: 'units' } },
      ],
      items: [
        { id: 'key-openrouter', kind: 'blocking' as const, title: 'Set OPENROUTER_API_KEY', reason: 'Two models are called on OpenRouter, and its key’s variable is not set.', at: { part: 'spend' }, label: 'See the models and keys' },
        { id: 'next-validate', kind: 'next' as const, title: 'The checks are unproven', reason: 'It is free and offline.', effect: 'Free and offline.', verb: 'validate', label: 'Open swap validate' },
        { id: 'ask-model', kind: 'next' as const, title: 'Choose a model for Ask', reason: 'Name one.', at: { part: 'settings-ask' }, label: 'Choose a model' },
        { id: 'stale-unproven', kind: 'stale' as const, title: 'Answers are on file for checks nobody has proven', reason: 'Prove them.', at: { slot: 'units' }, label: 'See your cases' },
      ],
    }
    const state = { ...live('full'), guide }
    const shut = renderToStaticMarkup(<Station spec={LIVE_SPEC} state={state} start="verdict" host={host} settings={SETTINGS} />)
    // The pill counts what must be fixed first.
    expect(plain(shut)).toContain('1 to fix')
    const open = plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={state} start="verdict" host={host} settings={SETTINGS} asking />))
    for (const x of ['Your journey: 1 of 3', 'Set up this repo', 'Prove the checks', 'Done', 'To fix first', 'Set OPENROUTER_API_KEY', 'See the models and keys', 'Next', 'The checks are unproven', 'Free and offline.', 'Open swap validate', 'Out of date', 'Answers are on file for checks nobody has proven', 'Press ? to open or close this panel']) expect(open, x).toContain(x)
    // An item the person hid stays hidden, kept in the station's settings; what blocks cannot be hidden.
    const hid = plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={state} start="verdict" host={host} settings={{ ...SETTINGS, hidden: ['ask-model', 'key-openrouter'] }} asking />))
    expect(hid).not.toContain('Choose a model Name one.')
    expect(hid).toContain('Set OPENROUTER_API_KEY')
    const html = renderToStaticMarkup(<Station spec={LIVE_SPEC} state={state} start="verdict" host={host} settings={SETTINGS} asking />)
    expect(html).toContain('aria-label="Hide: The checks are unproven"')
    expect(html).not.toContain('aria-label="Hide: Set OPENROUTER_API_KEY"')
  })

  it('answers on a Claude Code or Codex sign-in where the person names one, and says no key is used', () => {
    expect(signInOf('claude-code')).toEqual({ id: 'claude-code', name: 'Claude Code', vendor: 'Anthropic', bin: 'claude', model: null })
    expect(signInOf('codex:gpt-6:high')).toMatchObject({ id: 'codex', name: 'Codex', vendor: 'OpenAI', model: 'gpt-6:high' })
    for (const name of ['', 'strong', 'toString', 'claude-code-x', 'openai/codex']) expect(signInOf(name)).toBeNull()
    const on = (model: string, start: 'verdict' | 'settings') => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('full')} start={start} host={host} settings={{ ...SETTINGS, ask: { ...SETTINGS.ask, model } }} asking />))
    // The box under Ask says who answers, and never claims a key.
    expect(on('claude-code:haiku', 'verdict')).toContain('Answers on your Claude Code sign-in.')
    expect(on('codex', 'verdict')).toContain('Answers on your Codex sign-in.')
    expect(on('codex', 'verdict')).not.toContain('Answers on codex, on your own key')
    // Settings say where the question goes and that the month’s stop cannot count it.
    const settings = on('claude-code:haiku', 'settings')
    for (const x of ['Or claude-code or codex, which answers on that sign-in on this machine and uses no key.', 'Your Claude Code sign-in, on haiku. The records and the question go to Anthropic through claude on this machine, started with no access to this repo.', 'A sign-in’s use is on that plan and is not counted.', 'Your Claude Code sign-in. No cap applies.']) expect(settings).toContain(x)
    // The models list shows it with no provider and no key variable.
    const listed = plain(renderToStaticMarkup(<ModelsSettings models={{ file: '.stackassay/models.json', exists: false, month: '2026-12', problem: null, cap: { monthlyUsd: 20, isDefault: true, spentUsd: 0, state: 'ok' }, providers: [], roles: [], used: [{ as: 'Ask', name: 'codex', role: false, provider: '', model: '', problem: null, signIn: 'codex' }] }} save={async () => {}} />))
    expect(listed).toContain('OpenAI, through codex on this machine')
    expect(listed).toContain('your Codex sign-in, no key')
    // What leaves this machine names it.
    expect(LIVE_SPEC.commands!.leaves.some((l) => l.startsWith('Name claude-code or codex for Ask and the same goes to Anthropic or OpenAI through that command line'))).toBe(true)
  })

  it('carries the turns before a typed question to the host, the newest few', async () => {
    const sent: unknown[] = []
    const was = globalThis.fetch
    globalThis.fetch = (async (_url: string, init?: { body?: string }) => {
      sent.push(JSON.parse(init?.body ?? 'null'))
      return { ok: true, status: 200, json: async () => ({}) }
    }) as unknown as typeof fetch
    try {
      const h = httpHost({ runs: [], settings: SETTINGS, plan: null }, () => {})
      await h.ask('Why?')
      await h.ask('And the second one?', [{ question: 'Which were lost?', says: ['refund-12 and refund-13.'] }])
      expect(sent).toEqual([{ question: 'Why?' }, { question: 'And the second one?', turns: [{ question: 'Which were lost?', says: ['refund-12 and refund-13.'] }] }])
      expect(MAX_TURNS).toBe(6)
    } finally {
      globalThis.fetch = was
    }
  })

  // The five defects of the first paid run (2026-12-01), page side. 1: no estimate before a typed question.
  it('states a typed question’s estimate before the question is asked, and asks nothing when the estimate fails', async () => {
    const answer = { question: 'Why?', model: 'haiku', answer: null, problems: [], records: [], calls: 1, usd: 0.003, month: null } as HostAnswer
    const order: string[] = []
    const h = {
      estimate: async () => {
        order.push('estimate')
        return { estimated: true, model: 'haiku', signIn: null, records: 7, tokensIn: 5200, estimateUsd: 0.0031 }
      },
      ask: async () => {
        order.push('ask')
        return answer
      },
    }
    expect(await estimateThenAsk(h, 'Why?', [], (e) => order.push(`shown: ${estimateSays(e)}`))).toBe(answer)
    expect(order).toEqual(['estimate', 'shown: haiku reads 7 records, about 5200 tokens. Estimate $0.0031.', 'ask'])
    // A dry run that fails (no model named, a key missing) is the answer, and no model is called.
    const asked: string[] = []
    const failing = { estimate: async () => Promise.reject(new Error('name the model Ask answers on')), ask: async () => (asked.push('ask'), answer) }
    await expect(estimateThenAsk(failing, 'Why?', [], () => {})).rejects.toThrow('name the model Ask answers on')
    expect(asked).toEqual([])
    // A host from before the estimate existed is asked as it always was.
    expect(await estimateThenAsk({ ask: h.ask }, 'Why?', [], () => order.push('never'))).toBe(answer)
    expect(order).not.toContain('never')
    // The words: a key states its estimate, a sign-in says no key is used, and a Stack with no dry run says nothing.
    expect(estimateSays({ estimated: true, model: 'claude-code', signIn: 'claude-code', records: 1, tokensIn: 900, estimateUsd: null }, 'Claude Code')).toBe('Your Claude Code sign-in reads 1 record, about 900 tokens. No model key is used.')
    expect(estimateSays({ estimated: false })).toBeNull()
    // The rail shows it while the question is with the model.
    const pending: AskEntry = { id: 'a1', key: 'a1', question: 'Why?', answer: { says: [], from: [] }, from: [], problems: [], pending: true, estimate: 'haiku reads 7 records, about 5200 tokens. Estimate $0.0031.' }
    expect(plain(renderToStaticMarkup(<AskRail screen="The verdict" entries={[pending]} suggestions={[]} onAsk={() => {}} onClear={() => {}} onOpen={() => {}} onGo={() => {}} onCommand={() => {}} />))).toContain('haiku reads 7 records, about 5200 tokens. Estimate $0.0031. Reading this repo’s records.')
    // The page asks the host for it as the same question, marked as a dry run.
    const sent: unknown[] = []
    const was = globalThis.fetch
    globalThis.fetch = (async (url: string, init?: { body?: string }) => {
      sent.push([url, JSON.parse(init?.body ?? 'null')])
      return { ok: true, status: 200, json: async () => ({}) }
    }) as unknown as typeof fetch
    try {
      await httpHost({ runs: [], settings: SETTINGS, plan: null }, () => {}).estimate!('Why?')
      expect(sent).toEqual([['/api/ask', { question: 'Why?', dryRun: true }]])
    } finally {
      globalThis.fetch = was
    }
  })

  // 5: Ask's thread and a finished plan were gone after a reload, so a paid answer was lost.
  it('reads Ask’s thread and the last plan back after a reload, and checks each kept answer again', async () => {
    const records = [{ id: 'cases', label: 'the 6 cases on file', text: '6 cases, 4 trials each. 1 lost.' }]
    const paid: AskEntry<StageId> = { id: 'a2', key: 'a2', question: 'How many calls were lost?', answer: { says: ['1 of the 6 cases was lost.'], from: ['cases'], plan: { steps: [{ verb: 'validate', values: {}, why: 'Prove the checks first.' }] } }, from: ['the 6 cases on file'], problems: [], by: 'Answered by haiku for $0.0031.', records }
    const waiting: AskEntry<StageId> = { id: 'a3', key: 'a3', question: 'And now?', answer: { says: [], from: [] }, from: [], problems: [], pending: true }
    // What the host is handed: every settled entry with the records it cites, and nothing still with the model.
    const kept = JSON.parse(JSON.stringify(keptEntries([paid, waiting]))) as unknown[]
    expect(kept).toHaveLength(1)
    expect(restoredEntries<StageId>(kept)).toEqual([paid])
    // The file is read as data: what is not an entry is dropped, and an answer whose number is in no kept record is held back.
    expect(restoredEntries(['x', null, { id: 'a9' }])).toEqual([])
    const forged = restoredEntries<StageId>([{ ...(kept[0] as object), answer: { says: ['40 of the 6 cases were lost.'], from: ['cases'] } }])
    expect(forged[0].problems).toEqual(['The number 40 is not in the records the answer cites.'])

    const done: HostPlan = { ...PLAN, id: 'p4', maxUsd: 2, spentUsd: 0.4, endedAt: '2026-12-01T10:05:00Z', steps: [{ verb: 'validate', flags: {}, line: 'swap validate', run: 'r9', state: 'done', code: 0, note: null }] }
    const named = { ...SETTINGS, ask: { ...SETTINGS.ask, model: 'haiku', may: 'run' as const }, askMayNow: 'run' as const }
    const page = (h: Partial<Host>) => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('full')} start="verdict" host={{ ...host, ...h }} settings={named} asking />))
    const back = page({ threadAtLoad: { entries: kept, planOf: { entry: 'a2', id: 'p4' } }, planAtLoad: done })
    for (const x of ['How many calls were lost?', '1 of the 6 cases was lost.', 'From the 6 cases on file. Checked: every number above is in them. Answered by haiku for $0.0031.', 'A plan of 1 command, in order', '1. swap validate', 'Exit 0', 'The plan ran to its end. Spent $0.4000 of the $2.00 stop.']) expect(back, x).toContain(x)
    // A forged answer in the file is held back on the page too.
    expect(page({ threadAtLoad: { entries: [{ ...(kept[0] as object), answer: { says: ['40 of the 6 cases were lost.'], from: ['cases'] } }], planOf: null } })).toContain('Ask held this answer back. The number 40 is not in the records the answer cites.')
    // A plan still running whose entry was kept stays under that entry; one with no entry is taken up on its own.
    const running = { ...done, endedAt: null, steps: [{ ...done.steps[0], state: 'running' as const, code: null }] }
    expect(page({ threadAtLoad: { entries: kept, planOf: { entry: 'a2', id: 'p4' } }, planAtLoad: running })).not.toContain('A plan was running when this page opened.')
    expect(page({ threadAtLoad: { entries: kept, planOf: null }, planAtLoad: running })).toContain('A plan was running when this page opened.')
    // With nothing kept, Ask opens empty, as before.
    expect(page({ threadAtLoad: null })).not.toContain('How many calls were lost?')

    // The page hands the thread to the host, and reads the one the host's document carries.
    const sent: unknown[] = []
    const was = globalThis.fetch
    globalThis.fetch = (async (url: string, init?: { body?: string }) => {
      sent.push([url, JSON.parse(init?.body ?? 'null')])
      return { ok: true, status: 200, json: async () => ({}) }
    }) as unknown as typeof fetch
    try {
      const h = httpHost({ runs: [], settings: SETTINGS, plan: null, thread: { entries: kept, planOf: null } }, () => {})
      expect(h.threadAtLoad).toEqual({ entries: kept, planOf: null })
      await h.keepThread!({ entries: kept, planOf: { entry: 'a2', id: 'p4' } })
      expect(sent).toEqual([['/api/thread', { entries: kept, planOf: { entry: 'a2', id: 'p4' } }]])
      expect(httpHost({ runs: [], settings: SETTINGS, plan: null }, () => {}).threadAtLoad).toBeNull()
    } finally {
      globalThis.fetch = was
    }
  })

  it('takes up a plan the host was already running when the page opened, in Ask’s panel and on its pill', () => {
    const goingPlan: HostPlan = {
      ...PLAN,
      id: 'p7',
      maxUsd: 2,
      spentUsd: 0.4,
      steps: [
        { verb: 'validate', flags: {}, line: 'swap validate', run: 'r1', state: 'done', code: 0, note: null },
        { verb: 'assay', flags: { candidates: 'a/b', 'max-usd': 1.6, odd: { not: 'a flag value' } }, line: 'swap assay --candidates a/b --max-usd 1.6', run: 'r2', state: 'running', code: null, note: 'Its own spend stop is what is left of the plan’s: $1.60.' },
      ],
    }
    const named = { ...SETTINGS, ask: { ...SETTINGS.ask, model: 'strong', may: 'run' as const }, askMayNow: 'run' as const }
    const page = (plan: HostPlan | null, asking: boolean) => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('full')} start="verdict" host={{ ...host, planAtLoad: plan }} settings={named} asking={asking} />))
    const open = page(goingPlan, true)
    for (const x of ['A plan was running when this page opened. It was started from this station, and it kept going while the page was away.', 'A plan of 2 commands, in order', '1. swap validate', 'Exit 0', '2. swap assay --candidates a/b --max-usd 1.6', 'Running', 'Its own spend stop is what is left of the plan’s: $1.60.', 'Spent $0.4000 of the $2.00 stop.', 'Stop the plan']) expect(open).toContain(x)
    // Nobody asked, so nothing is cited and nothing is said to be checked or held back.
    expect(open).not.toContain('Checked: every number above is in them.')
    expect(open).not.toContain('Ask held this answer back')
    // While it runs there is no second yes to give.
    expect(open).not.toContain('Run the plan')
    // Shut, the pill says a plan is running.
    expect(page(goingPlan, false)).toContain('a plan is running')
    expect(page({ ...goingPlan, dryRun: true, maxUsd: null }, true)).toContain('An estimate was running when this page opened.')
    expect(page({ ...goingPlan, dryRun: true, maxUsd: null }, false)).toContain('an estimate is running')
    // A plan that had already ended is history: the commands screen holds it, and Ask opens empty.
    const ended = page({ ...goingPlan, endedAt: '2026-12-01T10:05:00Z' }, true)
    expect(ended).not.toContain('when this page opened')
    expect(page({ ...goingPlan, endedAt: '2026-12-01T10:05:00Z' }, false)).not.toContain('a plan is running')
    expect(page(null, true)).not.toContain('when this page opened')
  })

  it('shows a plan under its answer, and runs it only as far as the two switches allow', () => {
    const plan: AskPlan = { steps: [{ verb: 'validate', values: {}, why: 'Free and offline.' }, { verb: 'assay', values: { candidates: 'a/b', 'dry-run': false }, why: 'The verdict.' }] }
    const entry: AskEntry<StageId> = { id: 'x', key: 'a1', question: 'What would it take?', answer: { says: ['Two commands.'], from: ['files'], plan }, from: ['the answers on file'], problems: [] }
    const base: PlanControls = { bin: 'swap', spends: (v) => v === 'assay', ask: 'run', may: 'run', stop: 2, now: null, problem: null, exit: help.exit, run: () => {}, halt: () => {} }
    const rail = (c: PlanControls, may: 'answer' | 'fill' | 'run' = c.ask) => plain(renderToStaticMarkup(<AskRail screen="The verdict" entries={[entry]} suggestions={[]} onAsk={() => {}} onClear={() => {}} onOpen={() => {}} onGo={() => {}} onCommand={() => {}} plans={c} may={may} />))
    expect(stepLine('swap', plan.steps[1])).toBe('swap assay --candidates a/b')
    expect(stepLine('swap', { verb: 'ask', values: { question: 'why a no-go?', 'no-plan': true } })).toBe("swap ask --question 'why a no-go?' --no-plan")
    const run = rail(base)
    for (const x of ['A plan of 2 commands, in order', '1. swap validate', '2. swap assay --candidates a/b', 'Run the plan, up to $2.00', 'Estimate, spend nothing', 'Stop at, in US dollars', 'no paid command starts past the stop']) expect(run).toContain(x)
    // Ask set to fill in: each step opens in commands, and nothing runs from the plan.
    const fill = rail({ ...base, ask: 'fill' })
    expect(fill).toContain('Open it in commands')
    expect(fill).not.toContain('Run the plan')
    expect(fill).toContain('Ask is set to fill in.')
    // The station at propose: the estimate and nothing else. At answer, no plan is shown.
    const propose = rail({ ...base, may: 'propose' })
    expect(propose).toContain('Estimate, spend nothing')
    expect(propose).not.toContain('Run the plan')
    expect(rail({ ...base, ask: 'answer' })).not.toContain('A plan of')
    // A recording shows the plan and says it does not run here.
    expect(rail({ ...base, run: undefined })).toContain('This page is a recording, so nothing runs here.')
    // As it goes: each step's state from the host, what was spent of the stop, and why it ended where it did.
    const going = rail({ ...base, now: { entry: 'a1', plan: { ...PLAN, steps: [{ verb: 'validate', flags: {}, line: 'swap validate', run: 'r1', state: 'done', code: 0, note: null }, { verb: 'assay', flags: {}, line: 'swap assay --candidates a/b --max-usd 1', run: 'r2', state: 'running', code: null, note: 'Its own spend stop is what is left of the plan’s: $1.00.' }], spentUsd: 0.25 } } })
    for (const x of ['Exit 0: done, and the answer is yes.', 'Running', '2. swap assay --candidates a/b --max-usd 1', 'Spent $0.2500 of the $1.00 stop.', 'Stop the plan']) expect(going).toContain(x)
    expect(going).not.toContain('Run the plan')
    const over = rail({ ...base, now: { entry: 'a1', plan: { ...PLAN, endedAt: '2026-12-01T10:05:00Z', why: 'swap assay ended with exit 1, so the plan stopped there.', steps: [] } } })
    expect(over).toContain('swap assay ended with exit 1, so the plan stopped there.')
    // Another answer's plan is not drawn as this one's.
    expect(rail({ ...base, now: { entry: 'a9', plan: PLAN } })).not.toContain('Stop the plan')
  })

  it('holds a plan to the Stack’s own commands, and its reasons to the records', () => {
    const ok: AskAnswer = { says: ['Run it.'], from: ['files'], plan: { steps: [{ verb: 'validate', values: {} }, { verb: 'assay', values: { 'dry-run': true } }] } }
    expect(strays(ok, help.verbs)).toEqual([])
    expect(strays({ ...ok, plan: { steps: [{ verb: 'serve', values: {} }] } }, help.verbs)).toEqual(['The answer plans serve, which runs until it is stopped.'])
    expect(strays({ ...ok, plan: { steps: [{ verb: 'deploy', values: {} }] } }, help.verbs)).toHaveLength(1)
    expect(strays({ ...ok, plan: { steps: [{ verb: 'assay', values: { force: true } }] } }, help.verbs)).toHaveLength(1)
    const records = [{ id: 'files', label: 'the answers on file', text: '6 cases, 4 trials each.' }]
    expect(unbacked({ ...ok, plan: { steps: [{ verb: 'assay', values: {}, why: 'It makes 24 calls.' }] } }, records)).toEqual(['The number 24 is not in the records the answer cites.'])
    expect(unbacked({ ...ok, plan: { steps: [{ verb: 'assay', values: {}, why: 'It answers 6 cases.' }] } }, records)).toEqual([])
    // The prepared plan is offered while there is no verdict, and it records the model you run only when that is short.
    const to = LIVE_SPEC.ask!.questions.find((q) => q.id === 'to-verdict')!
    const ctx = (k: Repo) => ({ spec: LIVE_SPEC, s: live(k), stage: 'run', screen: 'run', own: LIVE_SPEC.own(live(k)), unit: null, step: 0, replay: { at: null, start() {}, stop() {} }, go() {}, command() {}, settings() {}, setOwn() {}, open() {}, setStep() {}, detail: { current: null } }) as StationCtx<StageId, Sample, ReturnType<typeof LIVE_SPEC.own>>
    expect(to.answer(ctx('nobase')).plan!.steps.map((x) => x.verb)).toEqual(['validate', 'baseline', 'assay'])
    expect(to.answer(ctx('norun')).plan!.steps.map((x) => x.verb)).toEqual(['validate', 'assay'])
    expect(to.question(ctx('full'))).toBeNull()
    expect(to.question(ctx('empty'))).toBeNull()
    expect(LIVE_SPEC.ask!.after).toBe('next')
  })

  it('lists what has been done from the Stack’s events, wherever each command was run from', () => {
    const events = [
      { at: '2026-12-01T10:09:00.000Z', stack: 'model-migration@0.2.0', kind: 'command' as const, subject: 'assay', line: 'swap assay', summary: 'Verdict: no. 2 cases regressed.', exit: 1, from: 'station' as const, usd: 0.4, verdict: 'no' },
      { at: '2026-12-01T10:00:00.000Z', stack: 'model-migration@0.2.0', kind: 'command' as const, subject: 'validate', line: 'swap validate', summary: 'Every check holds on 6 cases.', exit: 0, from: 'claude-code' as const },
    ]
    const done = plain(renderToStaticMarkup(<Done events={events} exit={help.exit} spent={{ usd: 0.4012, tracks: [{ track: 'swap assay', usd: 0.4 }, { track: 'swap ask', usd: 0.0012 }] }} recorded={false} />))
    for (const x of ['swap assay', 'from the station', '$0.4000', 'No. Verdict: no. 2 cases regressed.', 'from Claude Code', 'Yes. Every check holds on 6 cases.', '$0.4012 spent in all', 'swap ask $0.0012']) expect(done).toContain(x)
    // The commands screen carries it on a buyer's machine and on the site, where it says there is no history.
    expect(page('full', 'commands')).toContain('What has been done')
    expect(page('full', 'commands')).toContain('Nothing yet.')
    expect(text(html('commands'))).toContain('This page is a recording, so there is no history here.')
  })

  it('keeps what Ask runs on in the station’s own settings, beside the Stack’s', () => {
    const named = { ...SETTINGS, ask: { model: 'strong', may: 'fill' as const } }
    const on = plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('full')} start="settings" host={host} settings={named} />))
    for (const x of ['Ask and the station', '.stackassay/station.json', 'The model Ask answers on', 'What Ask may spend', 'Ask has no cap of its own.', 'counts toward the month’s one cap, set under Models and spend', 'The month’s cap, with every other paid command.', 'The station: run with my yes. Ask: fill in.']) expect(on).toContain(x)
    expect(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live('full')} start="settings" host={host} settings={named} />)).toContain('value="strong"')
    expect(text(html('settings'))).toContain('a typed question is answered by the model you name here')
    // What leaves this machine says what a typed question sends, and where.
    expect(LIVE_SPEC.commands!.leaves.some((l) => l.startsWith('A question you type to Ask goes to the model you name for Ask, on your own key.'))).toBe(true)
  })

  it('shows every model it would call with where its key goes, and the shared file as a form that never holds a key', () => {
    const models: ModelsState = {
      file: '.stackassay/models.json',
      exists: true,
      month: '2026-12',
      problem: null,
      cap: { monthlyUsd: 50, isDefault: false, spentUsd: 41.5042, state: 'near' },
      providers: [
        { name: 'openrouter', label: 'OpenRouter', kind: 'openai-chat', baseUrl: 'https://openrouter.ai/api/v1', host: 'openrouter.ai', keyEnv: 'OPENROUTER_API_KEY', auth: 'key', builtIn: true, keySet: false, needsAllow: false, spentUsd: 0 },
        { name: 'openai', label: 'OpenAI API', kind: 'openai-chat', baseUrl: 'https://api.openai.com/v1', host: 'api.openai.com', keyEnv: 'OPENAI_API_KEY', auth: 'key', builtIn: true, keySet: true, needsAllow: false, spentUsd: 41.5 },
        { name: 'gateway', label: 'gateway', kind: 'openai-chat', baseUrl: 'https://gw.example.com/v1', host: 'gw.example.com', keyEnv: 'GATEWAY_API_KEY', auth: 'key', builtIn: false, keySet: true, needsAllow: true, spentUsd: 0.0042 },
      ],
      roles: [
        { name: 'old', provider: 'openai', model: 'gpt-5-mini', params: { reasoning_effort: 'low' }, inPerM: 0.25, outPerM: 2 },
        { name: 'next', provider: 'gateway', model: 'm-2', params: null, inPerM: null, outPerM: null },
      ],
      used: [
        { as: 'current', name: 'old', role: true, provider: 'openai', model: 'gpt-5-mini', problem: null },
        { as: 'candidates', name: 'next', role: true, provider: 'gateway', model: 'm-2', problem: null },
        { as: 'candidates', name: 'vendor/bare', role: false, provider: 'openrouter', model: 'vendor/bare', problem: null },
      ],
    }
    const on = plain(renderToStaticMarkup(<ModelsSettings models={models} save={async () => {}} />))
    for (const x of ['Models and spend', '.stackassay/models.json', 'gpt-5-mini at OpenAI API', 'OPENAI_API_KEY set', 'm-2 at gateway', 'vendor/bare at OpenRouter', 'OPENROUTER_API_KEY not set', '--allow-hosts gw.example.com', 'Add a role', 'Add a provider', 'It is never typed here.']) expect(on).toContain(x)
    // One cap for the month across every provider, as a field, and each provider's share under it: the same parts as Platform's.
    for (const x of ['Spend and cap', 'One cap covers every provider you pay by key', '$41.50 of $50.00 this month', 'Near the cap.', 'Cap for the month, in US dollars', 'Save cap', 'Where it went', 'OpenAI API', '$41.50', '$0.0042', 'No key on file.', 'A Claude Code or Codex sign-in is not counted.', 'start again when the month turns', 'spend ledger for December']) expect(on).toContain(x)
    const form = renderToStaticMarkup(<ModelsSettings models={models} save={async () => {}} />)
    expect(form).toMatch(/aria-label="Cap for the month, in US dollars"[^>]*value="50"/)
    expect(form).toContain('id="spend"')
    expect(form).not.toContain('Spend caps for the month')
    // On a recording the cap is shown and cannot be changed.
    expect(renderToStaticMarkup(<ModelsSettings models={models} />)).toMatch(/<input[^>]*disabled=""[^>]*aria-label="Cap for the month, in US dollars"/)
    // A saved cap is a change to the file, at its top; null goes back to the default.
    expect(patchLines(models.file, { monthlyUsd: 5 })).toBe('.stackassay/models.json\n+ monthlyUsd: 5')
    expect(patchLines(models.file, { monthlyUsd: null })).toBe('.stackassay/models.json\n- monthlyUsd')
    // The header's line, in the words Platform's header uses: the month against the one cap, the providers, the models, one link.
    const view = spendView(models)
    expect(view.cap).toEqual({ capUsd: 50, isDefault: false, countedUsd: 41.5042, state: 'near' })
    expect(view.providers.map((p) => [p.label, p.hasKey])).toEqual([['OpenRouter', true], ['OpenAI API', true], ['gateway', true]])
    expect(view.active).toBeNull()
    expect(runModels(models)).toEqual(['old', 'next', 'vendor/bare'])
    const strip = plain(renderToStaticMarkup(<MonthSpend models={models} />))
    expect(strip.trim()).toBe('Spent this month $41.50 of $50.00 on OpenAI API and gateway, near the cap Runs call old, next, vendor/bare Models and spend')
    expect(renderToStaticMarkup(<MonthSpend models={models} />)).toContain('href="#spend"')
    // The model Ask answers on is named as answering now: a model on a key by its provider, a sign-in as not counted.
    const asked = (name: string, extra: object) => spendView({ ...models, used: [...models.used, { as: 'Ask', name, role: false, provider: '', model: '', problem: null, ...extra }] }).active
    expect(asked('old', { role: true, provider: 'openai', model: 'gpt-5-mini' })).toEqual({ label: 'OpenAI API', model: 'gpt-5-mini', counted: true })
    expect(asked('claude-code:haiku', { signIn: 'claude-code' })).toEqual({ label: 'Claude Code', model: 'haiku', counted: false })
    // A repo on a sign-in alone, with nothing spent and no key, states no spend: only who answers.
    const signedIn = { ...models, cap: { monthlyUsd: 20, isDefault: true, spentUsd: 0, state: 'ok' as const }, used: [{ as: 'Ask', name: 'codex', role: false, provider: '', model: '', problem: null, signIn: 'codex' }], providers: models.providers.map((p) => ({ ...p, spentUsd: 0, keySet: false })) }
    expect(plain(renderToStaticMarkup(<MonthSpend models={signedIn} />)).trim()).toBe('Answering now Codex, not counted Models and spend')
    expect(monthName('2027-01')).toBe('January')
    // Each model's price with where it is from: the person's own, the list price with its day, or none found.
    const priced: ModelsState = {
      ...models,
      pricesAsOf: '2026-12-01',
      roles: models.roles.map((r) => (r.name === 'next' ? r : { ...r, inPerM: null, outPerM: null, list: { inPerM: 0.3, outPerM: 2.4, asOf: '2026-12-01', from: 'vendor' as const } })),
      used: [
        { ...models.used[0], price: { inPerM: 0.25, outPerM: 2, source: 'config' } },
        { ...models.used[1], price: null },
        { ...models.used[2], price: { inPerM: 2, outPerM: 10, source: 'list', asOf: '2026-12-01', from: 'openrouter' } },
      ],
    }
    const prices = plain(renderToStaticMarkup(<ModelsSettings models={priced} save={async () => {}} />))
    for (const x of ['Price, a million tokens', '$0.25 in, $2.00 out', 'your price, from the role', '$2.00 in, $10.00 out', 'list price as of 2026-12-01', 'No price found. Estimates use a default that errs high.', 'built on 2026-12-01', 'not your bill', 'An empty price shows the list price, which is used until you type your own.']) expect(prices).toContain(x)
    // A role with no price of its own shows the list price in its empty fields.
    expect(renderToStaticMarkup(<ModelsSettings models={priced} save={async () => {}} />)).toMatch(/placeholder="0\.3"/)
    expect(priceFrom({ inPerM: 1, outPerM: 2, source: 'list', asOf: '2026-11-30', from: 'vendor' })).toBe('list price as of 2026-11-30, from the vendor’s page')
    expect(perMillion({ inPerM: 0.825, outPerM: 4.125 })).toBe('$0.825 in, $4.125 out')
    expect(perMillion({ inPerM: 0.1, outPerM: 0.6 })).toBe('$0.10 in, $0.60 out')
    // No field on the form takes a key.
    expect(renderToStaticMarkup(<ModelsSettings models={models} save={async () => {}} />)).not.toMatch(/type="password"/)
    // On a recording the form is shut and says where a key is set.
    const shut = renderToStaticMarkup(<ModelsSettings models={models} />)
    expect(shut).not.toContain('Add a role')
    expect(text(shut)).toContain('A key is set in your shell or in the repo’s .env, never here.')
    // The change the form holds is only what differs from the file, and a removal is a null.
    const rows = [
      { name: 'old', provider: 'openai', model: 'gpt-5-mini-2', inPerM: '0.25', outPerM: '' },
      { name: 'next', provider: 'gateway', model: 'm-2', inPerM: '', outPerM: '', removed: true },
      { name: 'fresh', provider: 'openrouter', model: 'vendor/new', inPerM: '1', outPerM: '4', added: true },
      { name: '', provider: 'openrouter', model: '', inPerM: '', outPerM: '', added: true },
    ]
    const own = [{ name: 'gateway', baseUrl: 'https://gw2.example.com/v1', keyEnv: 'GATEWAY_API_KEY' }]
    const patch = modelsPatch(models, rows, own)
    expect(patch).toEqual({ roles: { old: { model: 'gpt-5-mini-2', outPerM: '' }, next: null, fresh: { provider: 'openrouter', model: 'vendor/new', inPerM: 1, outPerM: 4 } }, providers: { gateway: { baseUrl: 'https://gw2.example.com/v1' } } })
    expect(patchLines(models.file, patch)).toBe(['.stackassay/models.json', '+ providers.gateway: {"baseUrl":"https://gw2.example.com/v1"}', '+ roles.old: {"model":"gpt-5-mini-2","outPerM":""}', '- roles.next', '+ roles.fresh: {"provider":"openrouter","model":"vendor/new","inPerM":1,"outPerM":4}'].join('\n'))
    expect(modelsPatch(models, [{ name: 'old', provider: 'openai', model: 'gpt-5-mini', inPerM: '0.25', outPerM: '2' }, { name: 'next', provider: 'gateway', model: 'm-2', inPerM: '', outPerM: '' }], [{ name: 'gateway', baseUrl: 'https://gw.example.com/v1', keyEnv: 'GATEWAY_API_KEY' }])).toEqual({})
    // The settings screen carries it on a buyer's machine and on the site, from the Stack's own state document.
    expect(RECORDING.suite.models!.used.map((u) => u.as)).toEqual(['current', 'candidates'])
    expect(RECORDING.suite.models!.providers.every((p) => p.keySet === null)).toBe(true)
    expect(text(html('settings'))).toContain('Models and spend')
    expect(page('lost', 'settings')).toContain('The models this Stack calls')
  })

  /* A model per job, on a repo's own files */

  // One job under the size the Stack reads in cases, as its report would hold it: six cases, one fixed, one steadied.
  const SMALL: NonNullable<MigrationState['jobs']>[number] = {
    job: 'tool calls',
    cases: 6,
    named: 0,
    small: true,
    before: { trials: 24, passed: 18, steady: 4, passRate: null, usdPerCall: null },
    after: { trials: 24, passed: 24, steady: 6, passRate: null, usdPerCall: null },
    counts: { held: 4, regression: 0, unsteady: 0, noise: 1, fixed: 1, 'better-unsteady': 0, 'fails-both': 0, 'no-baseline': 0, 'not-run': 0 },
    lost: [],
    fixed: ['tools-r09'],
    steadied: ['tools-r42'],
  }
  const oneJob = (): Sample => fromLive({ ...RECORDING.suite, jobs: [SMALL], gain: 'Better, with 1 of 6 cases fixed. Steadier, with 1 of 6 cases that passed only sometimes now passing every time.' }, help)
  const drawn = (s: Sample, start: Screen<StageId>) => plain(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={s} start={start} host={host} />))

  it('the verdict gives the Stack’s sentence on gains under its own words, and the same calls by job', () => {
    const t = page('lost', 'verdict')
    expect(t).toContain(said(REPOS.lost.gain!))
    // The gains are read with the verdict's row; the Stack's reason is one click under it.
    expect(t.indexOf(said(REPOS.lost.gain!))).toBeLessThan(t.indexOf('Why this verdict'))
    expect(t.indexOf('Why this verdict')).toBeLessThan(t.indexOf(said(REPOS.lost.reason)))
    expect(t).toContain('The same calls, by job')
    expect(t).toMatch(/tool choice 60 89\.2% of trials, 214 of 240 95\.8% of trials, 230 of 240 2 6 1 1 \$0\.00016 before, \$0\.00036 now/)
    // The stage's own content comes first: the job table follows what now.
    expect(t.indexOf('Keep the verdict')).toBeLessThan(t.indexOf('The same calls, by job'))
    expect(page('lost', 'run')).toMatch(/Verdict, no-go\. 8 calls lost on every trial, 7 fixed\. Job Cases Before Now Lost Fixed tool choice 60/)
  })

  it('draws a small job in cases and never as a percentage, and says why', () => {
    const t = drawn(oneJob(), 'verdict')
    expect(t).toMatch(/tool calls 6 4 of 6 cases passed every trial 6 of 6 cases passed every trial 0 1 1 0/)
    expect(t).toContain('A job with fewer than 20 cases is given in cases. One case moves its pass rate by more than five points.')
    expect(t).toContain('A case with no job of its own is placed by what its checks grade')
    const part = t.slice(t.indexOf('One job on file'))
    expect(part).not.toContain('%')
    expect(jobSide(SMALL, SMALL.before)).toBe('4 of 6 cases passed every trial')
    // No call was priced, so the table has no cost column.
    expect(part).not.toContain('Cost a call')
  })

  it('with one job keeps the one row, and its heading says there is one', () => {
    const t = drawn(oneJob(), 'verdict')
    expect(t).toContain('One job on file')
    expect(t).toContain('Every case here belongs to one job, tool calls, so this row is the whole run.')
    expect(t).not.toContain('The same calls, by job')
    expect(t).toContain('Better, with 1 of 6 cases fixed. Steadier, with 1 of 6 cases that passed only sometimes now passing every time.')
    expect(t.match(/<table/g) ?? []).toHaveLength(0)
  })

  it('draws a state document written before jobs were counted as before, with no empty table or list', () => {
    // Documents an earlier version of the Stack wrote (0.2.0, kept as they were), and the lab's own with the new
    // fields taken away, which reads the same way.
    const was = (k: 'full' | 'norun') => fromLive((earlier as unknown as Record<string, MigrationState>)[k], help)
    const { jobs: _jobs, gain: _gain, failsToday: _fails, smallJob: _small, ...old } = RECORDING.suite
    const before = fromLive({ ...old, cases: old.cases.map(({ job: _job, ...c }) => c), candidates: old.candidates.map(({ jobs: _j, gain: _g, ...c }) => c) } as MigrationState, help)
    expect(before).toMatchObject({ gain: '', jobs: [], failsToday: null })
    for (const s of [before, was('full'), was('norun')])
      for (const stage of ['run', 'verdict', 'fix'] as StageId[]) {
        const t = drawn(s, stage)
        expect(t, stage).not.toMatch(/by job|One job on file|cannot do yet|Steadied|undefined|NaN/)
      }
    expect(drawn(before, 'verdict')).toContain(`${old.counts.regression} of ${old.cases.length} calls`)
    expect(drawn(before, 'verdict')).toContain('Keep the verdict')
    expect(drawn(before, 'fix')).toContain('Fix what was lost, and prove the fix')
    // Ask offers neither question, and holds neither record.
    const c = { spec: LIVE_SPEC, s: before, stage: 'verdict', screen: 'verdict', own: LIVE_SPEC.own(before), unit: null, step: 0, replay: { at: null, start() {}, stop() {} }, go() {}, command() {}, settings() {}, setOwn() {}, open() {}, setStep() {}, detail: { current: null } } as StationCtx<StageId, Sample, ReturnType<typeof LIVE_SPEC.own>>
    for (const id of ['jobs', 'cannot-yet']) expect(LIVE_SPEC.ask!.questions.find((q) => q.id === id)!.question(c)).toBeNull()
    expect(LIVE_SPEC.ask!.records(c).some((r) => r.id === 'jobs' || r.id === 'fails-today')).toBe(false)
  })

  it('what needs you lists what the model you run cannot do yet, after the stage’s own parts', () => {
    const f = REPOS.lost.failsToday!
    const t = page('lost', 'fix')
    expect(t).toContain(`What ${f.current} cannot do yet`)
    expect(t).toContain(`${f.count} calls fail on every trial of ${f.current}. At least one candidate passes ${f.passedBySome} of them on every trial. No candidate passes the other ${f.passedByNone}.`)
    expect(t.indexOf('lost for what the model said')).toBeLessThan(t.indexOf('cannot do yet'))
    for (const x of f.cases) expect(t).toContain(x.id)
    // With one candidate the line names it, and with none run it says so.
    const single = fromLive({ ...RECORDING.suite, failsToday: { ...f, candidates: [f.candidates[0]], passedBySome: 7, passedByNone: 11 } }, help)
    expect(cannotYetSays(single)[1]).toBe(`${f.candidates[0]} passes 7 of them on every trial and not the other 11.`)
    expect(cannotYetSays(fromLive({ ...RECORDING.suite, failsToday: { ...f, candidates: [], passedBySome: 0, passedByNone: f.count } }, help))[1]).toBe('No candidate has been run on them yet.')
    expect(cannotYetSays(fromLive({ ...RECORDING.suite, failsToday: { ...f, count: 0, cases: [] } }, help))).toEqual([])
  })

  it('set up names the second way in, and starts the same forms from a candidate', () => {
    for (const k of ['empty', 'full', 'lost'] as Repo[]) {
      const t = page(k, 'setup')
      expect(t).toContain('A switch starts one of two ways. Your model retires, or a new model arrived')
      expect(t).toContain('A new model arrived')
      expect(t).toContain('Add it to the candidates in settings')
      expect(t).toContain('Price a run on it')
    }
    // The candidates setting says the same in the Stack's own help.
    expect(help.config.fields.find((x) => x.key === 'candidates')!.says).toContain('A new model you want to try is a candidate like a successor the vendor names.')
    expect(LIVE_SPEC.stages.map((x) => x.label)).toEqual(['Set up', 'Your calls', 'The run', 'The verdict', 'What needs you', 'Switch and watch'])
  })
})

describe('a model per job, on the recording', () => {
  const ask = SPEC.ask!
  const ctx = (stage: StageId, at: number | null = null): StationCtx<StageId, Sample, ReturnType<typeof SPEC.own>> => ({ spec: SPEC, s: SAMPLE, stage, own: SPEC.own(SAMPLE), unit: null, step: 0, screen: stage, replay: { at, start() {}, stop() {} }, go() {}, command() {}, settings() {}, setOwn() {}, open() {}, setStep() {}, detail: { current: null } })
  const GAIN = 'Worse at triage, with 6 of 40 cases lost and 1 fixed. Better at tool choice, with 6 of 60 cases fixed and 2 lost. The lost cases are named below.'

  it('gives the Stack’s own sentence on gains directly under the verdict’s words', () => {
    const t = text(html('verdict'))
    expect(RECORDING.suite.gain).toBe(GAIN)
    expect(t).toMatch(/No-go 8 of 100 calls lost on every trial\. .* Worse at triage, with 6 of 40 cases lost and 1 fixed\. Better at tool choice, with 6 of 60 cases fixed and 2 lost\. The lost cases are named below\. See what needs you Quality .* Why this verdict .*fail every time on the one you would move to\. Every answer, not an average/)
    // The journey's word for the step is still the verdict alone.
    expect(SPEC.stages.find((x) => x.id === 'verdict')!.word(ctx('verdict'))).toBe('no-go, 8 lost')
    expect(t).toContain(`No-go 8 of ${SAMPLE.cases.length} calls lost on every trial.`)
  })

  it('draws the lab’s two jobs with their numbers, below the stage’s own parts', () => {
    const t = text(html('verdict'))
    expect(t).toMatch(/The same calls, by job .* Job Cases Before Now Lost Fixed Steadied Unsteady now Cost a call/)
    expect(t).toMatch(/tool choice 60 89\.2% of trials, 214 of 240 95\.8% of trials, 230 of 240 2 6 1 1 \$0\.00016 before, \$0\.00036 now/)
    expect(t).toMatch(/triage 40 65\.0% of trials, 104 of 160 56\.3% of trials, 90 of 160 6 1 3 3 \$0\.00018 before, \$0\.00018 now/)
    expect(t.indexOf('Switch anyway')).toBeLessThan(t.indexOf('The same calls, by job'))
    // The rows are the Stack's, and they add up to the verdict's own counts.
    const jobs = SAMPLE.jobs
    expect(jobs.map((j) => [j.job, j.cases, j.small])).toEqual([['tool choice', 60, false], ['triage', 40, false]])
    for (const k of ['regression', 'fixed', 'unsteady'] as const) expect(jobs.reduce((n, j) => n + j.counts[k], 0)).toBe(SAMPLE.counts[k])
  })

  it('opens the calls behind a count, each as the chip that opens its why', () => {
    const triage = SAMPLE.jobs.find((j) => j.job === 'triage')!
    expect(jobCases(SAMPLE, triage, 'lost')).toEqual(['triage-t07', 'triage-t14', 'triage-t21', 'triage-t23', 'triage-t33', 'triage-t37'])
    expect(jobCases(SAMPLE, triage, 'steadied')).toEqual(triage.steadied)
    for (const j of SAMPLE.jobs) {
      expect(jobCases(SAMPLE, j, 'unsteady')).toHaveLength(j.counts.unsteady)
      // A document that lists no steadied calls gives the same ones, read from the calls themselves.
      expect(jobCases(SAMPLE, { ...j, steadied: undefined }, 'steadied')).toEqual(j.steadied)
    }
    const h = renderToStaticMarkup(<JobTable c={ctx('verdict')} initial={{ job: 'triage', what: 'lost' }} />)
    expect(h.match(/aria-expanded="true"/g)).toHaveLength(1)
    expect(text(h)).toMatch(/Lost at triage\s+triage-t07\s+triage-t14\s+triage-t21\s+triage-t23\s+triage-t33\s+triage-t37/)
    // Closed, every count that names a call is a button, and a count of none is not.
    const closed = renderToStaticMarkup(<JobTable c={ctx('verdict')} />)
    expect(closed.match(/aria-expanded="false"/g)).toHaveLength(8)
  })

  it('the run adds a row a job once the replay has ended, and none while it plays', () => {
    const t = text(html('run'))
    expect(t).toMatch(/Verdict: no-go\. 8 calls lost on every trial, 7 fixed\. Job Cases Before Now Lost Fixed tool choice 60 89\.2% of trials, 214 of 240 95\.8% of trials, 230 of 240 2 6 triage 40 65\.0% of trials, 104 of 160 56\.3% of trials, 90 of 160 6 1/)
    expect(t).not.toContain('Steadied')
  })

  it('what needs you lists what the model the lab runs cannot do yet, with who passes each call', () => {
    const f = RECORDING.suite.failsToday!
    expect([f.count, f.passedBySome, f.passedByNone, f.candidates.length]).toEqual([18, 16, 2, 5])
    const t = text(html('fix'))
    expect(t).toContain('What Gemini 2.5 Flash cannot do yet')
    expect(t).toContain('18 calls fail on every trial of Gemini 2.5 Flash. At least one candidate passes 16 of them on every trial. No candidate passes the other 2.')
    expect(t).toContain('A call no candidate passes points at the case or its check.')
    expect(t).toMatch(/tools-r09\s+Find trains from Boston to New York on Friday\.\s+tool choice\s+all five candidates/)
    expect(t).toMatch(/triage-t11 .*? triage\s+Gemini 3\.8 Flash, GPT-6\.1 Terra, GPT-6 Luna/)
    expect(t).toMatch(/triage-t18 .*? triage\s+no candidate\s+on some trials, GPT-6\.1 Terra/)
    // The stage's own parts come first.
    expect(t.indexOf('calls lost for what the model said')).toBeLessThan(t.indexOf('cannot do yet'))
    // Every call on the list failed every trial of the model the lab runs.
    for (const x of f.cases) expect(SAMPLE.cases.find((c) => c.id === x.id)!.before.passed, x.id).toBe(0)
  })

  it('set up names both ways in, and keeps the six steps', () => {
    const t = text(html('setup'))
    expect(t).toContain('A switch starts one of two ways. Your model retires, or a new model arrived and you want to know what it would do to your calls.')
    expect(t).toContain('A new model arrived')
    expect(t).toContain('A model you want to try is a candidate like a named successor.')
    expect(t).toContain('Nothing is named here.')
    expect(SPEC.stages.map((x) => x.label)).toEqual(['Set up', 'Your calls', 'The run', 'The verdict', 'What needs you', 'Switch and watch'])
  })

  it('Ask answers where the switch helps and hurts, and what the model cannot do yet, from records', () => {
    const q = (id: string) => ask.questions.find((x) => x.id === id)!
    expect(q('jobs').question(ctx('verdict'))).toBe('Where does the switch help and where does it hurt?')
    // While the replay plays there is no verdict to cut by job, so the question is not offered.
    expect(q('jobs').question(ctx('run', 120))).toBeNull()
    const jobs = q('jobs').answer(ctx('verdict'))
    expect(jobs.says).toEqual([GAIN, 'Counted out, tool choice went from 214 of 240 trials passed to 230 and triage went from 104 of 160 trials passed to 90.', 'The verdict is read from the lost calls alone, so a gain in one job never offsets a loss in another.'])
    expect(jobs.units!.map((u) => [u.label, u.ids.length])).toEqual([['Lost at tool choice, 2', 2], ['Fixed at tool choice, 6', 6], ['Lost at triage, 6', 6], ['Fixed at triage, 1', 1]])
    expect(jobs.from).toEqual(['jobs'])
    expect(q('cannot-yet').question(ctx('fix'))).toBe('What can Gemini 2.5 Flash not do yet?')
    const yet = q('cannot-yet').answer(ctx('verdict'))
    expect(yet.says).toEqual(['18 calls fail on every trial of Gemini 2.5 Flash.', 'At least one candidate passes 16 of them on every trial. No candidate passes the other 2.', 'A call no candidate passes points at the case or its check.'])
    expect(yet.units!.map((u) => [u.label, u.ids.length])).toEqual([['A candidate passes on every trial, 16', 16], ['No candidate passes on every trial, 2', 2]])
    expect(yet.then).toEqual([{ label: 'Open what needs you', go: 'fix' }])
    for (const a of [jobs, yet]) expect(unbacked(a, ask.records(ctx('verdict')))).toEqual([])
    // A number that is in neither record is still held back.
    expect(unbacked({ ...jobs, says: ['Triage fell by 93 points.'] }, ask.records(ctx('verdict')))).toEqual(['The number 93 is not in the records the answer cites.'])
  })

  it('names no idea brief, in the stages, Ask or the page’s opening copy', () => {
    const slugs = Object.keys((JSON.parse(readFileSync(new URL('../../tracks/src/bridge.gen.json', import.meta.url), 'utf8')) as { briefs: Record<string, unknown> }).briefs)
    expect(slugs.length).toBeGreaterThan(0)
    const dir = new URL('./model-migration/', import.meta.url)
    const files = [...readdirSync(dir).filter((n) => /\.tsx?$/.test(n)).map((n) => new URL(n, dir)), new URL('./copy.ts', import.meta.url)]
    const found: string[] = []
    for (const f of files) {
      const body = readFileSync(f, 'utf8')
      for (const slug of slugs) if (body.includes(slug)) found.push(`${f.pathname.split('/').pop()}: ${slug}`)
      if (body.includes(`/${'ideas'}/`)) found.push(`${f.pathname.split('/').pop()}: the briefs’ address`)
    }
    expect(found).toEqual([])
  })
})
