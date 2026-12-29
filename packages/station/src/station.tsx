import { Assist, GuideItem, GuideJourney, GuideList, Panel, track, waitingWords, type GuideEntry } from '@stackassay/lab-kit'
import { SlidersHorizontal, Terminal, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ComponentType, type ReactNode, type RefObject } from 'react'
import { AskRail, keptEntries, restoredEntries, strays, unbacked, type AskAnswer, type AskEntry, type AskRecord, type AskStep, type PlanControls } from './ask'
import { Commands, type Values, type VerbExtra } from './actions'
import { Done } from './done'
import { estimateSays, estimateThenAsk, MAX_TURNS, usePlan, useRuns, type Host, type HostAnswer, type HostPlan, type HostPrices } from './host'
import { AskSettings, Settings, SettingsIndex, type Draft } from './settings'
import { ExplainBody, ExplainTo, type Explained } from './explain'
import { modelOptions, ModelsSettings } from './models'
import { OutcomeSettings } from './outcome'
import type { OutcomeChoice, OutcomeState } from './state'
import { Journey, Part, RailHead, StageHead, Stepper, type Step, type Tone } from './shell'
import { signInOf, type GuideAt, type Help, type ModelsState, type Slot, type StackEvent, type StationGuide, type StationSettings } from './state'
import { SPEND_HASH } from './spend'
import { Switches } from './switches'

/**
 * The station a Stack fills in. A Stack writes one spec (its stages, its unit, the steps of its "why", its replay and
 * its closing words) and the shell runs it: one stage on screen at a time, each at its own address, a unit opened
 * beside its grid, the replay of a recording, Ask's rail beside every stage. Nothing here knows what a Stack's unit is or what its state holds.
 */

/** The four stages every Stack's `status` reports. Each station stage belongs to one, and they come in this order. */
export const STATUS_STAGES = ['adopt', 'prove', 'fix', 'watch'] as const
export type StatusStage = (typeof STATUS_STAGES)[number]

/** The two screens beside the journey: every command as an action, and the settings. */
export const EXTRAS = ['commands', 'settings'] as const
export type Extra = (typeof EXTRAS)[number]
/** What is on screen: a stage of the journey, or one of the two screens beside it. */
export type Screen<K extends string> = K | Extra

/** What a stage's body is handed: the state it draws from and the shell's moves. */
export interface StationCtx<K extends string, S, O> {
  spec: StationSpec<K, S, O>
  /** The state document: a recording on the site, live files on the buyer's machine. */
  s: S
  stage: K
  /** What is on screen now: the stage, or a screen beside the journey. */
  screen: Screen<K>
  go: (k: K) => void
  /** Opens the commands screen on one verb, with these flags filled in. `by` says what filled them, when it was not the reader. */
  command: (verb: string, values?: Values, by?: string) => void
  /** Opens the settings, with these changes drawn up in the form and nothing saved. */
  settings: (draft?: Draft) => void
  /**
   * Starting the repo's outcome from a published one, where the host carries them: the list, and the write. A
   * recording has neither.
   */
  outcomes?: { choices: () => Promise<OutcomeChoice[]>; /** Absent on a recording, which writes nothing. */ start?: (id: string, replace: boolean) => Promise<void>; /** Where a brief is read, by its id. */ href?: (id: string) => string }
  /** The Stack's own choices on screen (a filter, a count, a draft), kept across stages. */
  own: O
  setOwn: (patch: Partial<O>) => void
  /** The unit open beside this stage's grid, if one is. */
  unit: string | null
  /** Opens a unit: in place on a stage that shows units, otherwise on the unit's home stage. */
  open: (id: string) => void
  step: number
  setStep: (i: number) => void
  replay: {
    /** How far a replay has got, or null when none is playing and the recording stands whole. */
    at: number | null
    start: () => void
    stop: () => void
  }
  detail: RefObject<HTMLDivElement | null>
}

export interface StageSpec<K extends string, S, O> {
  id: K
  label: string
  icon: LucideIcon
  /** Which of the six stages every station has this one is. Its stage of `status` follows from it. */
  slot: Slot
  /** The stage of `status` this one belongs to. */
  status: StatusStage
  /** Where the stage stands, in a few words under its name. */
  word: (c: StationCtx<K, S, O>) => string
  tone?: (c: StationCtx<K, S, O>) => Tone
  /** Set when the stage shows units beside their detail. `first` names the unit open when the stage is first shown. */
  units?: { first?: (s: S) => string | undefined }
  Body: ComponentType<{ c: StationCtx<K, S, O> }>
}

export interface StationSpec<K extends string, S, O> {
  /** The Stack's id in @stackassay/tracks. */
  stack: string
  /** The Stack’s name as people say it. The station is "<name> station". */
  name: string
  /** What the station is for, in a sentence or two, under its title: the job to be done. */
  job: string
  /** What the journey is, for a screen reader. */
  journey: string
  /** The journey's rail, named for a first look: a short title and one line on what the steps are. */
  rail: { title: string; says: string }
  stages: StageSpec<K, S, O>[]
  unit: {
    /** What one unit is called: a call, a ticket, a task. */
    noun: string
    /** The stage a unit opens on when the current stage shows none. */
    home: K
    /** The group a unit sorts into, for the play events. */
    kind: (s: S, id: string) => string | undefined
  }
  /** One unit, a step at a time. */
  why: {
    icon: LucideIcon
    title: (s: S, id: string) => string
    /** A line under the title: the unit in a sentence. */
    lede: (s: S, id: string) => string
    steps: (s: S, id: string, open: (id: string) => void) => Step[]
  }
  /** The Stack's own choices as the station opens. */
  own: (s: S) => O
  /** A recording played again: `of` ticks in all, and where each tick moves to. */
  replay?: { of: (s: S) => number; next: (at: number, s: S) => number; everyMs?: number }
  /**
   * Where the work stands, on live files: the stage the next step belongs to, and the verb `status` names as next.
   * The station opens on that stage and marks it, and the commands screen marks that verb. A recording has none.
   */
  now?: (s: S) => { stage: K; verb: string | null } | null
  /** The page's last word and where it sends the reader. */
  closing: { says: (s: S) => string; href: string; label: string }
  /** Every command as an action, and the settings, drawn from the Stack's `help --json` and its config. */
  commands?: {
    help: (s: S) => Help
    /** The config's values as the file holds them. */
    config: (s: S) => Record<string, unknown> | null
    /** What the Stack adds to each verb that has an action. */
    verbs: Record<string, VerbExtra<S, K>>
    /** The verbs with no action, each with why. */
    without: Record<string, string>
    /** What a change to these settings puts out of date, in a sentence, or nothing. */
    outdates?: (keys: string[]) => string | null
    /** What leaves this machine: the whole list, a line each. */
    leaves: string[]
    /** Models and keys: the shared settings file and every model the Stack would call, from the state document. */
    models?: (s: S) => ModelsState | undefined
    /** What has been done: the commands on the Stack's events file, newest first, and the spend ledger's totals. */
    done?: (s: S) => { events: StackEvent[]; spent: { usd: number; tracks: { track: string; usd: number }[] } }
  }
  /** The Guide: the journey and what waits now, from the state document. A recording has none. */
  guide?: (s: S) => StationGuide | undefined
  /** Ask's rail: the Stack's records as Ask reads them, and its prepared questions. */
  ask?: {
    /** What Ask is asked about, in a few words: "this switch". */
    about: string
    /** A line at the rail's foot: where these answers come from. */
    note?: string
    records: (c: StationCtx<K, S, O>) => AskRecord[]
    questions: AskQuestion<K, S, O>[]
    /** The prepared question Ask answers by itself when a plan has run, so the reader sees what the run left: "what next". */
    after?: string
  }
}

/** A prepared question: where it is offered, and its answer drawn from the state. */
/** The entry a plan found running is shown under. */
const RESUMED = 'resumed'
const going = (p: HostPlan | null | undefined): p is HostPlan => Boolean(p && !p.endedAt)

/** A plan the host was already running when the page opened, as an entry in Ask's panel: nobody asked, so nothing is cited. */
function resumed<K extends string>(p: HostPlan): AskEntry<K> {
  const steps = p.steps.map((x) => ({ verb: x.verb, values: Object.fromEntries(Object.entries(x.flags).flatMap(([k, v]): [string, string | boolean][] => (typeof v === 'boolean' ? [[k, v]] : typeof v === 'string' || typeof v === 'number' ? [[k, String(v)]] : []))) }))
  return {
    id: RESUMED,
    key: RESUMED,
    question: '',
    note: p.dryRun ? 'An estimate was running when this page opened. It was started from this station, and it spends nothing.' : 'A plan was running when this page opened. It was started from this station, and it kept going while the page was away.',
    answer: { says: [], from: [], plan: { steps } },
    from: [],
    problems: [],
  }
}

export interface AskQuestion<K extends string, S, O> {
  id: string
  /** The screens it is offered on. */
  on: Screen<K>[]
  /** The question as it stands now, or null when the state gives it nothing to ask about. */
  question: (c: StationCtx<K, S, O>) => string | null
  answer: (c: StationCtx<K, S, O>) => AskAnswer<K>
}

/**
 * `host` is the buyer's machine: with one, a command runs here and a setting is saved to the file. Without one the
 * state is a recording, and the same screens say so.
 */
export function Station<K extends string, S, O>({
  spec,
  state,
  start,
  host,
  settings,
  asking: askingFirst = false,
  repoName,
  lede,
  briefs,
}: {
  /** On a recording: the idea briefs Set up lists, to read and not to start from. A host brings its own. */
  briefs?: { choices: () => Promise<OutcomeChoice[]>; href?: (id: string) => string }
  spec: StationSpec<K, S, O>
  state: S
  start?: Screen<K>
  host?: Host
  /** The two switches and what Ask runs on, as the host holds them now. Read again with the state. */
  settings?: StationSettings
  /** Ask's panel open as the station is first drawn. The reader's own choice, once made, wins in their browser. */
  asking?: boolean
  /** The repo's folder name, where a path setting's picker starts. */
  repoName?: string
  /** What the station is for, in a sentence or two: said once, above the first stage, where a station has its own page. */
  lede?: string
}) {
  const s = state
  const stageOf = (k: K) => spec.stages.find((x) => x.id === k) ?? spec.stages[0]
  const isExtra = (k: unknown): k is Extra => Boolean(spec.commands) && (EXTRAS as readonly unknown[]).includes(k)
  const now = spec.now?.(s) ?? null
  const [stage, setStage] = useState<K>(start && !isExtra(start) ? start : (now?.stage ?? spec.stages[0].id))
  const [own, setOwnState] = useState<O>(() => spec.own(s))
  const [opened, setOpened] = useState<Partial<Record<K, string>>>(() => {
    const first: Partial<Record<K, string>> = {}
    for (const x of spec.stages) {
      const id = x.units?.first?.(s)
      if (id) first[x.id] = id
    }
    return first
  })
  const [step, setStep] = useState(0)
  const [at, setAt] = useState<number | null>(null)
  const [extra, setExtra] = useState<Extra | null>(isExtra(start) ? start : null)
  const [verb, setVerb] = useState('')
  const [values, setValues] = useState<Record<string, Values>>({})
  const [filled, setFilled] = useState<{ verb: string; by: string } | null>(null)
  const [draft, setDraft] = useState<Draft>({})
  const [saved, setSaved] = useState<{ keys: string[] | null; problem: string | null }>({ keys: null, problem: null })
  // Settings and the Guide: the setting the pointer or the keyboard is on, said by the Guide beside Ask. `quiet` is
  // the person closing the small card, which the pill's See help brings back; the open Guide still says it. `beside` is the panel open, so the form makes room.
  const [explained, setExplained] = useState<Explained | null>(null)
  const [quiet, setQuiet] = useState(false)
  const [beside, setBeside] = useState(false)
  const plans = usePlan(host)
  // A plan's steps are started by the host, so the page follows each one as it would a run it started itself.
  const runs = useRuns(host, (plans?.now?.steps ?? []).flatMap((x) => x.run ?? []))
  // A plan the host was already running when the page opened (a reload, another tab) is Ask's to show: it is taken
  // up as an entry of its own, so its steps, its stop and what it leaves are followed as if the page had started it.
  // Ask's thread as the host kept it (a reload, a new run of the station): what was asked and answered is read back,
  // and the last plan stays under the answer it belongs to, finished or not.
  const [kept] = useState(() => {
    const entries = restoredEntries<K>(host?.threadAtLoad?.entries ?? [])
    const of = host?.threadAtLoad?.planOf ?? null
    const plan = host?.planAtLoad ?? null
    const mine = plan && of && of.id === plan.id && entries.some((e) => e.key === of.entry) ? of : null
    return {
      entries: mine || !going(plan) ? entries : [...entries.filter((e) => e.key !== RESUMED), resumed<K>(plan)],
      planOf: mine ?? (going(plan) ? { entry: RESUMED, id: plan.id } : null),
      // What the host holds already, so only a change is handed back to it.
      held: JSON.stringify({ entries: keptEntries(entries), planOf: of }),
    }
  })
  const [planOf, setPlanOf] = useState<{ entry: string; id: string } | null>(kept.planOf)
  const [switchProblem, setSwitchProblem] = useState<string | null>(null)
  // A new question's key follows the kept ones, so no two entries share one.
  const seq = useRef(Math.max(0, ...kept.entries.map((e) => Number(/^a(\d+)$/.exec(e.key ?? '')?.[1] ?? 0))))
  const may = settings?.mayNow ?? 'run'
  const askMay = settings?.askMayNow ?? 'fill'
  // Guide items hidden on a page with no host to keep them (a recording).
  const [hiddenHere, setHiddenHere] = useState<string[]>([])
  const [asked, setAsked] = useState<AskEntry<K>[]>(kept.entries)
  // The thread is handed to the host as it changes, so an answer that was paid for is there after a reload. A host
  // that keeps none, or a station set to show only, stores nothing, and the page goes on as before.
  const sent = useRef(kept.held)
  useEffect(() => {
    if (!host?.keepThread) return
    const thread = { entries: keptEntries(asked), planOf }
    const now = JSON.stringify(thread)
    if (sent.current === now) return
    sent.current = now
    void host.keepThread(thread).catch(() => undefined)
  }, [asked, planOf, host])
  // The price list the model selectors draw from, read once from the host when Settings is first opened.
  const [prices, setPrices] = useState<HostPrices | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const detail = useRef<HTMLDivElement>(null)

  // A replay of the recording, a few units a tick, until every tick has played.
  const rp = spec.replay
  useEffect(() => {
    if (at === null || !rp) return
    const t = setInterval(() => {
      setAt((x) => {
        if (x === null) return x
        const next = rp.next(x, s)
        return next >= rp.of(s) ? null : next
      })
    }, rp.everyMs ?? 150)
    return () => clearInterval(t)
  }, [at !== null, rp, s])

  // A stage has an address (#verdict), so a link can open on it. Read after the first paint and when it changes; written on each move.
  useEffect(() => {
    const read = () => {
      const k = window.location.hash.slice(1)
      if (spec.stages.some((x) => x.id === k)) {
        setStage(k as K)
        setExtra(null)
      } else if (isExtra(k)) setExtra(k)
      else if (k === SPEND_HASH && isExtra('settings')) {
        // The spend line's link: Settings opens, and the page moves to the cap's own field once it is drawn.
        setExtra('settings')
        requestAnimationFrame(() => document.getElementById(SPEND_HASH)?.scrollIntoView({ block: 'start' }))
      }
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [spec])

  useEffect(() => {
    if (extra !== 'settings' || prices || !host) return
    host.prices().then(setPrices, () => undefined)
  }, [extra, host])

  const go = (k: K) => {
    setStage(k)
    setExtra(null)
    window.history.replaceState(null, '', `#${k}`)
    track('station_stage', { stack: spec.stack, stage: k })
    top.current?.scrollIntoView({ block: 'start' })
  }
  const show = (k: Extra) => {
    setExtra(k)
    window.history.replaceState(null, '', `#${k}`)
    track('station_stage', { stack: spec.stack, stage: k })
    top.current?.scrollIntoView({ block: 'start' })
  }
  /** Opens Settings on one of its parts (the cap, Ask's model), scrolled into view once it is drawn. */
  const part = (id: string) => {
    show('settings')
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
  }
  const command = (name: string, v?: Values, by?: string) => {
    setVerb(name)
    if (v) setValues((x) => ({ ...x, [name]: { ...x[name], ...v } }))
    setFilled(by ? { verb: name, by } : null)
    show('commands')
  }
  const open = (id: string) => {
    // A stage that shows units opens one in place. From any other stage it opens on the unit's home stage.
    const here = !extra && Boolean(stageOf(stage).units)
    const on = here ? stage : spec.unit.home
    setOpened((x) => ({ ...x, [on]: id }))
    setStep(0)
    if (!here || extra) {
      setStage(on)
      setExtra(null)
      window.history.replaceState(null, '', `#${on}`)
    }
    track('station_case', { stack: spec.stack, case: id, kind: spec.unit.kind(s, id) })
    // Where the detail sits beside the grid the page stays where it is. Stacked under it, the page moves to the detail.
    requestAnimationFrame(() => {
      const d = detail.current
      const beside = d && top.current && d.getBoundingClientRect().left > top.current.getBoundingClientRect().left + 8
      if (!here || !beside) d?.scrollIntoView({ block: 'start' })
    })
  }

  const c: StationCtx<K, S, O> = {
    spec,
    s,
    stage,
    screen: extra ?? stage,
    go,
    command,
    settings: (d) => {
      if (d) {
        setDraft((x) => ({ ...x, ...d }))
        setSaved({ keys: null, problem: null })
      }
      show('settings')
    },
    outcomes: host?.outcomes ? { choices: host.outcomes, start: (id, replace) => host.outcome({ from: id, ...(replace ? { replace: true } : {}) }).then(host.refresh) } : briefs,
    own,
    setOwn: (patch) => setOwnState((x) => ({ ...x, ...patch })),
    unit: opened[stage] ?? null,
    open,
    step,
    setStep,
    replay: {
      at,
      start: () => {
        setAt(0)
        track('station_replay', { stack: spec.stack })
      },
      stop: () => setAt(null),
    },
    detail,
  }
  // The stage the work stands on is marked as the one in hand, whatever its own tone.
  const stages = spec.stages.map((x) => ({ id: x.id, label: x.label, icon: x.icon, word: x.word(c), tone: now?.stage === x.id ? ('now' as const) : x.tone?.(c) }))
  const { Body } = stageOf(stage)

  const cmd = spec.commands
  const bin = cmd?.help(s)

  // A plan runs on the host: its steps in order, with a spend stop when one is paid, or each paid step's dry run.
  const spends = (name: string) => Boolean(bin?.verbs.find((v) => v.name === name)?.spends)
  const startPlan = (entry: string, steps: AskStep[], o: { maxUsd?: number; dryRun?: boolean }) => {
    void plans?.start(steps.map((x) => ({ verb: x.verb, flags: x.values })), o).then((p) => setPlanOf(p ? { entry, id: p.id } : null))
  }
  // With Ask set to run, a plan of free commands starts without a further yes. A paid step always waits for one.
  const maybeRun = (entry: string, answer: AskAnswer<K>, problems: string[]) => {
    if (!host || problems.length || !answer.plan || askMay !== 'run' || may !== 'run') return
    if (answer.plan.steps.every((x) => !spends(x.verb))) startPlan(entry, answer.plan.steps, {})
  }

  // Ask: a prepared question is answered from the state as it stands, checked against the records it cites, and kept.
  const ask = spec.ask
  const put = (id: string) => {
    const q = ask?.questions.find((x) => x.id === id)
    const question = q?.question(c)
    if (!ask || !q || !question) return
    const records = ask.records(c)
    const answer = q.answer(c)
    const key = `a${++seq.current}`
    const problems = [...unbacked(answer, records, question), ...strays(answer, bin?.verbs ?? [])]
    const cited = answer.from.flatMap((r) => records.find((x) => x.id === r) ?? [])
    setAsked((x) => [...x, { id, key, question, answer, from: cited.map((r) => r.label), problems, records: cited }])
    track('station_ask', { stack: spec.stack, question: id, stage: c.screen })
    maybeRun(key, answer, problems)
  }

  // A typed question goes to the Stack's own ask command, on the buyer's key. What comes back is checked here again,
  // against the records it cites, before any of it is shown.
  const typed = (question: string) => {
    if (!host) return
    const key = `a${++seq.current}`
    const settle = (patch: Partial<AskEntry<K>>) => setAsked((x) => x.map((e) => (e.key === key ? { ...e, pending: false, ...patch } : e)))
    setAsked((x) => [...x, { id: key, key, question, answer: { says: [], from: [] }, from: [], problems: [], pending: true }])
    track('station_ask', { stack: spec.stack, question: 'typed', stage: c.screen })
    // The question carries the turns before it, prepared and typed alike, so it may refer to them. An answer that
    // was held back is carried as a question with nothing said.
    const turns = asked.filter((e) => !e.note && !e.pending && !e.failed).map((e) => ({ question: e.question, says: e.problems.length ? [] : e.answer.says })).slice(-MAX_TURNS)
    // The estimate comes first, as it does at the command line: the Stack's own dry run, which calls no model. It is
    // shown while the question is with the model. When the dry run fails, the question would too, and is not sent.
    estimateThenAsk(host, question, turns, (e) => {
      const says = estimateSays(e, signInOf(e.signIn ?? '')?.name)
      if (says) settle({ pending: true, estimate: says })
    }).then(
      (r: HostAnswer) => {
        const on = signInOf(r.signIn ?? '')
        const by = on ? `Answered on your ${on.name} sign-in.` : `Answered by ${r.model}${r.usd !== null ? ` for $${r.usd.toFixed(4)}` : ''}.`
        const times = r.calls === 1 ? 'once' : 'twice'
        if (!r.answer) return settle({ problems: r.problems.length ? r.problems : ['It did not hold to the records.'], by: on ? `Your ${on.name} sign-in was asked ${times}.` : `${r.model} was asked ${times}${r.usd !== null ? `, for $${r.usd.toFixed(4)}` : ''}.` })
        const a = r.answer
        const answer: AskAnswer<K> = {
          says: a.says,
          from: a.from,
          notCovered: a.notCovered,
          units: a.units.length ? [{ ids: a.units }] : undefined,
          plan: a.plan.length ? { steps: a.plan.map((x) => ({ verb: x.verb, values: Object.fromEntries(Object.entries(x.flags).map(([k, v]) => [k, typeof v === 'boolean' ? v : String(v)])), why: x.why || undefined })) } : undefined,
        }
        const problems = [...unbacked(answer, r.records, question), ...strays(answer, bin?.verbs ?? [])]
        settle({ answer, from: r.records.map((x) => x.label), problems, by, records: r.records })
        maybeRun(key, answer, problems)
        // The question was paid for, so the ledger on screen is read again.
        host.refresh()
      },
      (e: Error) => settle({ failed: e.message }),
    )
  }

  // When a plan has run, Ask reads what it left: the Stack's own "what next", from the files as they now stand.
  const ended = plans?.now && !plans.now.dryRun ? plans.now.endedAt : null
  const after = useRef<string | null>(ended ?? null)
  const seen = useRef<{ ended: string; s: S } | null>(null)
  useEffect(() => {
    if (!ended || after.current === ended) return
    // The host reads the files again when a plan ends. Ask waits for that reading, so it answers from what the run left.
    if (seen.current?.ended !== ended) {
      seen.current = { ended, s }
      return
    }
    if (seen.current.s === s) return
    after.current = ended
    if (ask?.after && planOf) put(ask.after)
  }, [ended, s])

  // A prepared answer's drawing is not kept with the thread. It is drawn again where the answer still stands as kept.
  const shown = asked.map((e): AskEntry<K> => {
    if (e.answer.figure || e.note || !ask || !kept.entries.includes(e)) return e
    const q = ask.questions.find((x) => x.id === e.id)
    if (!q || q.question(c) === null) return e
    const now = q.answer(c)
    return now.figure && now.says.join('\n') === e.answer.says.join('\n') ? { ...e, answer: { ...e.answer, figure: now.figure } } : e
  })

  const stopField = bin?.config.fields.find((f) => f.type === 'usd')
  const planControls: PlanControls | undefined = bin && {
    bin: bin.bin,
    spends,
    ask: askMay,
    may,
    stop: Number(stopField ? (cmd?.config(s)?.[stopField.key] ?? stopField.default) : 2) || 2,
    now: plans?.now && planOf && plans.now.id === planOf.id ? { entry: planOf.entry, plan: plans.now } : null,
    problem: plans?.problem ?? null,
    runs,
    exit: bin.exit,
    run: host && startPlan,
    halt: plans?.stop,
  }
  const askOn = signInOf(settings?.ask.model ?? '')
  // One short line beside the Ask button: who answers, or the action that names a model. Nothing more sits under the box.
  const typing: { ask?: (question: string) => void; says: ReactNode } | undefined = !ask
    ? undefined
    : !host
      ? { says: 'This is a recording, so Ask answers the prepared questions here.' }
      : !settings?.canAsk
        ? { says: 'Ask answers the prepared questions.' }
        : may === 'show'
          ? { says: 'Show only: prepared questions, and no model is called.' }
          : !settings.ask.model
            ? {
                says: (
                  <button type="button" onClick={() => part('settings-ask')} className="text-accent underline underline-offset-2 hover:text-ink">
                    Choose a model for Ask
                  </button>
                ),
              }
            : { ask: typed, says: askOn ? `Answers on your ${askOn.name} sign-in.` : `Answers on ${settings.ask.model}, on your own key.` }
  // The Guide, from the Stack's own state document: each item's button moves this page or opens the verb's action.
  const guide = spec.guide?.(s)
  const goAt = (at: GuideAt) => {
    if ('slot' in at) {
      const to = spec.stages.find((x) => x.slot === at.slot)
      if (to) go(to.id)
    } else if ('screen' in at) show(at.screen)
    else part(at.part)
  }
  const hidden = host ? (settings?.hidden ?? []) : hiddenHere
  const hide = (id: string) => {
    if (host) void host.set({ hidden: [...new Set([...hidden, id])] }).then(host.refresh, () => undefined)
    else setHiddenHere((x) => [...x, id])
  }
  const waiting: GuideEntry[] = (guide?.items ?? [])
    .filter((x) => x.kind === 'blocking' || !hidden.includes(x.id))
    .map((x) => ({ id: x.id, kind: x.kind, title: x.title, reason: x.reason, effect: x.effect, action: { label: x.label, onClick: () => (x.verb ? command(x.verb) : x.at ? goAt(x.at) : show('commands')) } }))
  const journeyDone = guide?.journey.filter((x) => x.done).length ?? 0
  // The setting the Guide speaks of, only while Settings is the screen in view. While it speaks of one, the Guide's
  // other sections are drawn shut; each still opens on a press.
  const about = extra === 'settings' ? explained : null
  const standBack = Boolean(about)
  const screenName = extra === 'commands' ? 'Commands' : extra === 'settings' ? 'Settings' : stageOf(stage).label
  const suggestions = (ask?.questions ?? []).flatMap((q) => {
    const question = q.on.includes(c.screen) && !asked.some((e) => e.id === q.id) ? q.question(c) : null
    return question ? [{ id: q.id, question }] : []
  })
  return (
    <div ref={top} className="scroll-mt-28 space-y-6">
      {lede && !extra && stage === spec.stages[0].id && <p className="max-w-3xl text-[17px] leading-relaxed text-ink-2">{lede}</p>}
      <div className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <RailHead title={spec.rail.title}>{spec.rail.says}</RailHead>
          {host && settings && (
            <Switches
              settings={settings}
              problem={switchProblem}
              onChange={(patch) => {
                setSwitchProblem(null)
                host.set(patch).then(host.refresh, (e: Error) => setSwitchProblem(e.message))
              }}
            />
          )}
        </div>
        <Journey
          label={spec.journey}
          stages={stages}
          current={extra ? null : stage}
          onGo={go}
          tools={
            cmd && (
              <>
                <ScreenButton icon={Terminal} label="Commands" on={extra === 'commands'} onClick={() => show('commands')} />
                <ScreenButton icon={SlidersHorizontal} label="Settings" on={extra === 'settings'} onClick={() => show('settings')} />
              </>
            )
          }
        />
      </div>
      <div>
        {/* The stage is a container: a grid and its unit sit side by side by the room the stage has, not the window. */}
        <div className="@container min-w-0">
          {extra === 'commands' && cmd && bin ? (
            <div className="space-y-8">
              <StageHead title="Every command">
                <p>
                  Nothing the terminal can do is missing here, and nothing here is missing from the terminal. Each action is one command of <span className="font-mono text-[16px]">{bin.bin}</span>, with its flags, its estimate and the line to copy.
                </p>
              </StageHead>
              <Commands
                help={bin}
                config={cmd.config(s)}
                extras={cmd.verbs}
                s={s}
                verb={verb}
                onVerb={(name) => {
                  setVerb(name)
                  setFilled(null)
                }}
                values={values}
                onValues={(name, v) => setValues((x) => ({ ...x, [name]: v }))}
                filledBy={filled && filled.verb === (verb || filled.verb) ? filled.by : null}
                stageOf={(v) => {
                  const to = spec.stages.find((x) => (cmd.verbs[v.name]?.opens ? x.id === cmd.verbs[v.name].opens : x.slot === v.stage))
                  return to ? { id: to.id, label: to.label } : null
                }}
                onGo={go}
                run={runs}
                next={now?.verb ?? undefined}
              />
              {cmd.done && <Done events={cmd.done(s).events} spent={cmd.done(s).spent} exit={bin.exit} recorded={!host} />}
            </div>
          ) : extra === 'settings' && cmd && bin ? (
            <ExplainTo.Provider value={ask ? setExplained : null}>
              <div className={`space-y-8 ${beside ? 'xl:pr-[max(0px,calc(31.5rem_-_(100vw_-_100%)_/_2))]' : ''}`}>
              <StageHead title="Settings">
                <p>The same files the terminal reads, as a form.</p>
              </StageHead>
              <SettingsIndex />
              <Settings
                file={bin.config.file}
                fields={bin.config.fields}
                values={cmd.config(s)}
                draft={draft}
                onDraft={(d) => {
                  setDraft(d)
                  setSaved({ keys: null, problem: null })
                }}
                outdates={cmd.outdates}
                leaves={cmd.leaves}
                problem={saved.problem}
                saved={saved.keys}
                tools={{ models: modelOptions(cmd.models?.(s), prices), folders: host?.folders, root: repoName }}
                station={
                  <>
                    {cmd.models?.(s) && <ModelsSettings models={cmd.models(s)!} prices={prices} names={{ ...Object.fromEntries(bin.config.fields.filter((f) => f.label).map((f) => [f.key, f.label!])), Ask: 'The model Ask answers on' }} save={host && ((patch) => host.models(patch).then(host.refresh))} />}
                    {(s as { outcome?: OutcomeState }).outcome && <OutcomeSettings outcome={(s as { outcome?: OutcomeState }).outcome!} save={host && ((patch) => host.outcome(patch).then(host.refresh))} choices={host?.outcomes} />}
                    {ask && <AskSettings settings={settings} file=".stackassay/station.json" models={modelOptions(cmd.models?.(s), prices, { signIns: true })} save={host && ((a) => host.set({ ask: a }).then(host.refresh))} />}
                  </>
                }
                save={
                  host &&
                  ((values) => {
                    host.save(values).then(
                      () => {
                        setDraft({})
                        setSaved({ keys: Object.keys(values), problem: null })
                        host.refresh()
                      },
                      (e: Error) => setSaved({ keys: null, problem: e.message }),
                    )
                  })
                }
              />
              </div>
            </ExplainTo.Provider>
          ) : (
            <Body c={c} />
          )}
        </div>
        {ask && (
          <Assist
            storageKey={`station-assist-${spec.stack}`}
            start={askingFirst ? 'panel' : 'pill'}
            startTab={askingFirst || !guide ? 'ask' : 'guide'}
            opens={Boolean(waiting.length && guide)}
            pill={guide ? waitingWords(waiting) : 'Guide'}
            busy={going(plans?.now) ? (plans!.now!.dryRun ? 'an estimate is running' : 'a plan is running') : undefined}
            askLabel={`Ask about ${screenName}`}
            cardLabel={guide ? (journeyDone < guide.journey.length ? `Setup ${journeyDone} of ${guide.journey.length}` : 'Next for you') : 'Guide'}
            card={waiting[0] ? <GuideItem item={waiting[0]} onHide={() => hide(waiting[0].id)} /> : undefined}
            onMode={(m) => setBeside(m === 'panel')}
            peek={
              about
                ? {
                    pill: 'See help',
                    shut: quiet,
                    onOpen: () => setQuiet(false),
                    label: 'About this setting',
                    name: about.title,
                    body: (
                      <>
                        <p className="mb-1.5 text-[15.5px] font-semibold text-ink">{about.title}</p>
                        <ExplainBody>{about.body}</ExplainBody>
                      </>
                    ),
                    onClose: () => setQuiet(true),
                  }
                : null
            }
            ask={<AskRail screen={screenName} entries={shown} suggestions={suggestions} onAsk={put} onClear={() => setAsked([])} onOpen={open} onGo={go} onCommand={(a) => command(a.verb, a.values, a.by)} typed={typing} plans={planControls} may={askMay} />}
            guide={
              guide ? (
                <>
                  {extra === 'settings' && (
                    <section data-guide-setting aria-live="polite">
                      <h3 className="mb-2 text-[15px] font-semibold text-ink">{about ? about.title : 'About a setting'}</h3>
                      <ExplainBody>{about ? about.body : <p>Point at a setting, or move to it with the keyboard, and the Guide says what it does, what a low or a high value changes, and where it lives in the file.</p>}</ExplainBody>
                    </section>
                  )}
                  <GuideJourney shut={standBack} steps={guide.journey.map((x) => ({ id: x.id, title: x.title, done: x.done, onClick: x.at ? () => goAt(x.at!) : undefined }))} />
                  <GuideList shut={standBack} title="To fix first" items={waiting.filter((x) => x.kind === 'blocking')} />
                  <GuideList shut={standBack} title="Next" items={waiting.filter((x) => x.kind === 'next')} empty="Nothing waits on you here." onHide={hide} />
                  <GuideList shut={standBack} title="Out of date" items={waiting.filter((x) => x.kind === 'stale')} onHide={hide} />
                </>
              ) : (
                <p className="text-[15px] leading-snug text-ink-2">This page is a recording, so there is no journey of your own to show. In the station on your own machine the Guide reads your repo’s files and says what is done, what blocks the next step and what to do now.</p>
              )
            }
          />
        )}
      </div>
    </div>
  )
}

/**
 * A grid of units with the opened unit beside it. On a wide screen the grid is on the left and the unit's steps stay
 * in view on the right while the grid scrolls; on a phone the two stack. `idle` is said while no unit is open, and
 * `waiting` stands in for the steps of a unit that cannot be shown yet.
 */
export function Beside<K extends string, S, O>({ c, children, idle, waiting }: { c: StationCtx<K, S, O>; children: ReactNode; idle?: ReactNode; waiting?: ReactNode }) {
  const { why, unit } = c.spec
  const id = c.unit
  const aside = id && <span className="font-mono text-[14px] text-ink-2">{id}</span>
  return (
    <div className="grid items-start gap-x-8 gap-y-10 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {children}
      {id && !waiting ? (
        <div ref={c.detail} className="scroll-mt-28 @3xl:sticky @3xl:top-24 @3xl:max-h-[calc(100vh-7rem)] @3xl:overflow-y-auto">
          <Part title={why.title(c.s, id)} icon={why.icon} aside={aside}>
            <p className="mb-4 max-w-3xl text-ink-2">{why.lede(c.s, id)}</p>
            <Stepper stacked label={`${why.title(c.s, id)}, ${id}`} steps={why.steps(c.s, id, c.open)} at={c.step} onAt={c.setStep} />
          </Part>
        </div>
      ) : (
        <div ref={c.detail} className="scroll-mt-28 @3xl:sticky @3xl:top-24">
          <Part title={`One ${unit.noun}, a step at a time`} icon={why.icon} aside={aside}>
            <Panel className="px-5 py-4">
              <p className="text-[15.5px] text-ink-2" aria-live="polite">
                {waiting ?? idle}
              </p>
            </Panel>
          </Part>
        </div>
      )}
    </div>
  )
}

/** The page's last word, at the foot of a stage. `link` adds the way to the Stack's page inside the sentence. */
export function Closing<K extends string, S, O>({ c, link = true }: { c: StationCtx<K, S, O>; link?: boolean }) {
  const { closing, stack } = c.spec
  return (
    <p className="max-w-3xl basis-full text-[17px] text-ink-2">
      {closing.says(c.s)}
      {link && (
        <>
          {' '}
          <a href={closing.href} onClick={() => track('select_content', { content_type: 'cta', item_id: `station-${stack}` })} className="font-medium text-accent underline underline-offset-[3px] hover:text-ink">
            {closing.label}
          </a>
        </>
      )}
    </p>
  )
}

/** The same way out as a button, for the end of the last stage. */
export function ClosingLink<K extends string, S, O>({ c }: { c: StationCtx<K, S, O> }) {
  const { closing, stack } = c.spec
  return (
    <a href={closing.href} onClick={() => track('select_content', { content_type: 'cta', item_id: `station-${stack}-end` })} className="inline-flex items-center rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-bg hover:opacity-85">
      {closing.label}
    </a>
  )
}

/** A screen beside the journey, as a button in its bar. */
function ScreenButton({ icon: Icon, label, on, onClick }: { icon: LucideIcon; label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-current={on ? 'page' : undefined} onClick={onClick} className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-[15px] font-medium transition ${on ? 'border-accent bg-highlight text-ink' : 'border-line bg-surface text-ink hover:bg-surface-2'}`}>
      <Icon aria-hidden="true" size={16} strokeWidth={1.75} className={on ? 'text-accent' : 'text-ink-3'} />
      {label}
    </button>
  )
}
