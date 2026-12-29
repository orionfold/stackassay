import type { FolderView } from '@stackassay/lab-kit'
import { useEffect, useRef, useState } from 'react'
import { Square } from 'lucide-react'
import type { Values } from './actions'
import type { AskRecord } from './ask'
import { Act, Inset, Raw } from './shell'
import type { ModelsPatch, OutcomeChoice, OutcomePatch, StationSettings } from './state'

/**
 * The station's host, as the page sees it: the buyer's machine, where `<bin> station` serves this page, reads the
 * Stack's files and starts the Stack's own command line for every action. The site has no host, so there the same
 * screens say they are a recording. Everything here talks to the address the page came from and to nothing else.
 */

/** One command the host started: its line, what it prints as a terminal would show it and, once it ends, its exit code. */
export interface HostRun {
  id: string
  verb: string
  /** The command as typed in a terminal. */
  line: string
  startedAt: string
  endedAt: string | null
  /** 0 yes, 1 no, 2 could not run. Null while it runs or when it was stopped. */
  code: number | null
  stopped: boolean
  longRunning: boolean
  /** The lines the command printed. A read may hold only the lines after the ones already held. */
  log: string[]
  /** How many lines the command has printed in all. */
  lines: number
}

/** One command of a plan as the host holds it: waiting, running, done or skipped, with the run it became. */
export interface HostPlanStep {
  verb: string
  flags: Record<string, unknown>
  line: string
  run: string | null
  state: 'waiting' | 'running' | 'done' | 'skipped'
  code: number | null
  note: string | null
}

/** A plan of commands the host runs in order on one yes, to its spend stop or the first step that is not a yes. */
export interface HostPlan {
  id: string
  steps: HostPlanStep[]
  /** Each paid step's own dry run only. */
  dryRun: boolean
  maxUsd: number | null
  spentUsd: number
  startedAt: string
  endedAt: string | null
  stopped: boolean
  why: string | null
}

/** A question asked before this one and what Ask said, as the next question carries it. An answer held back says nothing. */
export interface AskTurn {
  question: string
  says: string[]
}

/** A question carries at most this many turns, the newest ones, as the kit keeps them. */
export const MAX_TURNS = 6

/** What the Stack's own `ask` command gives back for a typed question. */
export interface HostAnswer {
  question: string
  /** The model that answered, as the settings name it. */
  model: string
  /** Set when a sign-in on this machine answered (`claude-code`, `codex`): no key was used and no cost is known. */
  signIn?: string | null
  /** The answer, or null when the Stack held it back. */
  answer: { says: string[]; from: string[]; notCovered: boolean; units: string[]; plan: { verb: string; flags: Record<string, string | number | boolean>; why: string }[] } | null
  problems: string[]
  /** The records the answer cites, so the page can run the check again. */
  records: AskRecord[]
  calls: number
  usd: number | null
  /** The provider the question was paid for at, with what the month has taken there and its cap. Null on a sign-in. */
  month: { endpoint: string; spentUsd: number; capUsd: number } | null
}

/** What the Stack's own `ask --dry-run` says before a typed question is asked: who would read what, and the estimate. */
export interface HostEstimate {
  /** False when the Stack's ask has no dry run, so there is nothing to state. */
  estimated: boolean
  model?: string
  /** Set when a sign-in on this machine would answer: no key is used and no cost is known. */
  signIn?: string | null
  records?: number
  tokensIn?: number
  /** The estimate in US dollars, or null on a sign-in. */
  estimateUsd?: number | null
}

/** A typed question's estimate in a sentence or two, as the command line states it before it asks. Pure. */
export function estimateSays(e: HostEstimate, signInName?: string): string | null {
  if (!e.estimated || typeof e.records !== 'number' || typeof e.tokensIn !== 'number') return null
  const reads = `reads ${e.records} ${e.records === 1 ? 'record' : 'records'}, about ${e.tokensIn} tokens`
  if (e.signIn) return `Your ${signInName ?? e.signIn} sign-in ${reads}. No model key is used.`
  return `${e.model} ${reads}.${typeof e.estimateUsd === 'number' ? ` Estimate $${e.estimateUsd.toFixed(4)}.` : ''}`
}

/**
 * A typed question on the buyer's key: its estimate first, from the Stack's own dry run, and only then the question.
 * `onEstimate` is handed the estimate before any model is called. When the dry run fails, the question would fail
 * the same way and is not sent. A host with no estimate to give is asked directly.
 */
export async function estimateThenAsk(host: Pick<Host, 'ask' | 'estimate'>, question: string, turns: AskTurn[], onEstimate: (e: HostEstimate) => void): Promise<HostAnswer> {
  if (host.estimate) onEstimate(await host.estimate(question, turns))
  return host.ask(question, turns)
}

/** Ask's thread as the host keeps it between loads of the page: the page's own entries, and the entry the last plan belongs to. */
export interface HostThread {
  entries: unknown[]
  planOf: { entry: string; id: string } | null
}

export interface Host {
  /** Starts one of the Stack's verbs with these flags. */
  start: (verb: string, flags: Values) => Promise<HostRun>
  /** A run as it stands, with its progress lines from `from` on. */
  read: (id: string, from: number) => Promise<HostRun>
  stop: (id: string) => Promise<HostRun>
  /** Writes these settings to the config file. Rejects with the Stack's own words when it cannot read the change. */
  save: (values: Record<string, unknown>) => Promise<void>
  /** Reads the state again: a command ended or a setting was saved. */
  refresh: () => void
  /** The runs the host held when the page loaded, without their progress lines. */
  runs: HostRun[]
  /** What the station may do and how far Ask goes, as the host holds them now. */
  settings: StationSettings
  /** Changes the station's own settings file. Rejects with what is wrong. */
  set: (patch: { may?: string; ask?: Partial<StationSettings['ask']>; hidden?: string[] }) => Promise<void>
  /** Changes the repo's shared models file: a role or a provider set, or taken out. Never a key. */
  models: (patch: ModelsPatch) => Promise<void>
  /** Changes the repo's outcome file: what is to be got done and its bar. It starts no run. */
  outcome: (patch: OutcomePatch) => Promise<void>
  /** The published outcomes the Stack's release carries, to start the outcome file from. Read on this machine. */
  outcomes?: () => Promise<OutcomeChoice[]>
  /** A typed question, answered by the Stack's own `ask` command on the buyer's key or sign-in. It may carry the turns before it. */
  ask: (question: string, turns?: AskTurn[]) => Promise<HostAnswer>
  /** The same question's estimate, from the verb's own dry run: no model is called and nothing is spent. A host from before it existed has none. */
  estimate?: (question: string, turns?: AskTurn[]) => Promise<HostEstimate>
  /** Ask's thread as the host held it when the page loaded, or null when the host keeps none. */
  threadAtLoad?: HostThread | null
  /** Hands the host Ask's thread to keep, so a reload finds it. A host that keeps none takes it and stores nothing. */
  keepThread?: (thread: HostThread) => Promise<void>
  /** Starts a plan: its steps in order, a spend stop when a step is paid, or each paid step's dry run only. */
  plan: (steps: { verb: string; flags: Values }[], o: { maxUsd?: number; dryRun?: boolean }) => Promise<HostPlan>
  /** The plan the host holds: the one going, or the last one. */
  planNow: () => Promise<HostPlan | null>
  stopPlan: () => Promise<HostPlan | null>
  /** The plan the host held when the page loaded. */
  planAtLoad: HostPlan | null
  /** The price list in use, for the model selector: every listed model with its provider and list price. */
  prices: () => Promise<HostPrices>
  /** One folder of the repo, for a path setting's picker. The host answers only inside the repo. */
  folders: (path: string) => Promise<FolderView>
}

/** The price list as the host hands it to the model selector. */
export interface HostPrices {
  asOf: string
  rows: { provider: string; label: string; model: string; inPerM: number; outPerM: number }[]
}

/**
 * Where the host's routes are: empty when the page is served by the station's own host (`<bin> station`), or a path
 * such as `/station-api/<project>` when another server (Platform) carries the page and passes the calls on.
 */
let API_BASE = ''
export const setApiBase = (base: string) => {
  API_BASE = base.replace(/\/+$/, '')
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(API_BASE + path, body === undefined ? { credentials: 'same-origin' } : { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = (await r.json().catch(() => ({ error: `the station answered ${r.status}` }))) as T & { error?: string }
  if (!r.ok) throw new Error(data.error ?? `the station answered ${r.status}`)
  return data
}

/** What the host hands the page when it loads: the Stack, the repo, `help --json`, the state document and its runs. */
export interface HostDocument<S> {
  stack: string
  bin: string
  repo: string
  /** The repo's path as a page shows it, the home folder as `~`. A host from before it existed sends none. */
  repoShown?: string
  help: unknown
  state: S
  runs: HostRun[]
  settings: StationSettings
  plan: HostPlan | null
  /** Ask's thread as the host keeps it, or null when it keeps none. A host from before it existed sends none. */
  thread?: HostThread | null
}

/** The station's document. `query` is a Stack's own choice of what its state draws, as its command reads it (`?name=value`). */
export const readStation = <S,>(query = '') => call<HostDocument<S>>(`/api/station${query}`)

/** The host at the address this page came from. */
export function httpHost(doc: Pick<HostDocument<unknown>, 'runs' | 'settings' | 'plan' | 'thread'>, refresh: () => void): Host {
  const { runs } = doc
  return {
    settings: doc.settings,
    set: async (patch) => {
      await call('/api/settings', patch)
    },
    models: async (patch) => {
      await call('/api/models', patch)
    },
    outcome: async (patch) => {
      await call('/api/outcome', patch)
    },
    outcomes: () => call<{ outcomes: OutcomeChoice[] }>('/api/outcomes').then((r) => r.outcomes),
    ask: (question, turns = []) => call<HostAnswer>('/api/ask', turns.length ? { question, turns } : { question }),
    estimate: (question, turns = []) => call<HostEstimate>('/api/ask', { question, ...(turns.length ? { turns } : {}), dryRun: true }),
    threadAtLoad: doc.thread ?? null,
    keepThread: async (thread) => {
      await call('/api/thread', thread)
    },
    plan: async (steps, o) => (await call<{ plan: HostPlan }>('/api/plans', { steps, ...o })).plan,
    planNow: async () => (await call<{ plan: HostPlan | null }>('/api/plan')).plan,
    stopPlan: async () => (await call<{ plan: HostPlan | null }>('/api/plan/stop', {})).plan,
    planAtLoad: doc.plan,
    start: (verb, flags) => call<HostRun>('/api/runs', { verb, flags }),
    read: (id, from) => call<HostRun>(`/api/runs/${id}?from=${from}`),
    stop: (id) => call<HostRun>(`/api/runs/${id}/stop`, {}),
    save: async (values) => {
      await call('/api/config', { values })
    },
    refresh,
    runs,
    prices: () => call<HostPrices>('/api/prices'),
    folders: (path) => call<FolderView>(`/api/folders?path=${encodeURIComponent(path)}`),
  }
}

/** The runs the page follows: the newest of each verb, read again while it goes. */
export interface Runs {
  of: (verb: string) => HostRun | undefined
  /** What the host said when a verb could not be started. */
  problem: (verb: string) => string | undefined
  start: (verb: string, flags: Values) => void
  stop: (verb: string) => void
}

const EVERY_MS = 700

/**
 * `also` names runs the page did not start itself (a plan's steps, started by the host): each is read once and then
 * followed like any other.
 */
export function useRuns(host: Host | undefined, also: string[] = []): Runs | undefined {
  const [runs, setRuns] = useState<Record<string, HostRun>>(() => Object.fromEntries((host?.runs ?? []).map((r) => [r.verb, { ...r, log: [] }])))
  const [problems, setProblems] = useState<Record<string, string>>({})
  const held = useRef(runs)
  held.current = runs

  // A run the page holds fewer lines of than the command has written is read again, until it has ended.
  useEffect(() => {
    if (!host) return
    let off = false
    const tick = async () => {
      for (const r of Object.values(held.current)) {
        if (r.endedAt && r.log.length >= r.lines) continue
        try {
          const next = await host.read(r.id, r.log.length)
          if (off) return
          const now = held.current[r.verb]
          if (!now || now.id !== r.id) continue
          setRuns((x) => ({ ...x, [r.verb]: { ...next, log: [...now.log, ...next.log] } }))
          if (next.endedAt && !now.endedAt) host.refresh()
        } catch {
          // The host has stopped or restarted: the run is shown as it was last read.
          setRuns((x) => ({ ...x, [r.verb]: { ...r, endedAt: r.endedAt ?? new Date().toISOString(), lines: r.log.length, stopped: true } }))
        }
      }
    }
    void tick()
    const t = setInterval(() => void tick(), EVERY_MS)
    return () => {
      off = true
      clearInterval(t)
    }
  }, [host])

  const wanted = also.join(' ')
  useEffect(() => {
    if (!host) return
    for (const id of also) {
      if (Object.values(held.current).some((r) => r.id === id)) continue
      void host.read(id, 0).then(
        (r) => setRuns((x) => (Object.values(x).some((y) => y.id === id) ? x : { ...x, [r.verb]: r })),
        () => {},
      )
    }
  }, [host, wanted])

  if (!host) return undefined
  return {
    of: (verb) => runs[verb],
    problem: (verb) => problems[verb],
    start: (verb, flags) => {
      setProblems((x) => ({ ...x, [verb]: '' }))
      host.start(verb, flags).then(
        (r) => setRuns((x) => ({ ...x, [verb]: r })),
        (e: Error) => setProblems((x) => ({ ...x, [verb]: e.message })),
      )
    },
    stop: (verb) => {
      const r = runs[verb]
      if (r && !r.endedAt) void host.stop(r.id).catch(() => {})
    },
  }
}

/** The plan the host holds, read again while it goes. */
export interface Plans {
  now: HostPlan | null
  /** What the host said when a plan could not be started. */
  problem: string | null
  start: (steps: { verb: string; flags: Values }[], o: { maxUsd?: number; dryRun?: boolean }) => Promise<HostPlan | null>
  stop: () => void
}

export function usePlan(host: Host | undefined): Plans | undefined {
  const [now, setNow] = useState<HostPlan | null>(host?.planAtLoad ?? null)
  const [problem, setProblem] = useState<string | null>(null)
  const going = Boolean(now && !now.endedAt)
  useEffect(() => {
    if (!host || !going) return
    let off = false
    const t = setInterval(() => {
      void host.planNow().then(
        (p) => {
          if (off) return
          setNow(p)
          if (p?.endedAt) host.refresh()
        },
        () => {},
      )
    }, EVERY_MS)
    return () => {
      off = true
      clearInterval(t)
    }
  }, [host, going])
  if (!host) return undefined
  return {
    now,
    problem,
    start: (steps, o) => {
      setProblem(null)
      return host.plan(steps, o).then(
        (p) => {
          setNow(p)
          return p
        },
        (e: Error) => {
          setProblem(e.message)
          return null
        },
      )
    },
    stop: () => void host.stopPlan().then(setNow, () => {}),
  }
}

/** How a run ended, in the command's own meaning of its exit code. */
export function ended(run: HostRun, exit: Record<string, string>): string {
  if (run.stopped) return 'Stopped.'
  const means = exit[String(run.code)]
  return means ? `Exit ${run.code}: ${means}.` : `Exit ${run.code}.`
}

/** Lines kept on screen. */
const SHOWN = 200

/** One run as it goes and as it ended: its line, what it printed, its exit code and its stop. */
export function RunView({ run, exit, onStop }: { run: HostRun; exit: Record<string, string>; onStop: () => void }) {
  const going = !run.endedAt
  const lines = run.log.slice(-SHOWN)
  return (
    <div className="min-w-0 space-y-2" aria-live="polite">
      <p className="text-[15.5px] text-ink">
        <strong className={`font-semibold ${going ? 'text-accent' : run.code === 0 ? 'text-ai' : 'text-warn'}`}>{going ? (run.longRunning ? 'Running until you stop it.' : 'Running.') : ended(run, exit)}</strong> <span className="font-mono text-[13.5px] text-ink-2">{run.line}</span>
      </p>
      {lines.length > 0 && (
        <Inset className="max-h-[28rem] overflow-y-auto">
          <Raw>{lines.join('\n')}</Raw>
        </Inset>
      )}
      {run.log.length > SHOWN && <p className="text-[13.5px] text-ink-3">The last {SHOWN} lines of {run.log.length}.</p>}
      {going && (
        <Act icon={Square} onClick={onStop}>
          Stop
        </Act>
      )}
    </div>
  )
}
