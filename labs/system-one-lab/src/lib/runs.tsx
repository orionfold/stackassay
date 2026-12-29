/**
 * Shared run state. Every experiment reads traces by (set, model, effort). They start as the recorded traces;
 * a Live run replaces them for the whole lab, so Experiment 2 re-analyses whatever Experiment 1 last ran.
 */
import { decisions, orTurn, turn, type BridgeEffort, type BridgeModel, type SourceMode } from '@stackassay/lab-kit'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { TRIAGE } from '../data/triage'
import { decide, pool, type Callers } from '../decision/run'
import { recorded, runKey } from '../traces'
import type { DecisionTrace, Effort, Model, SetName } from '../traces/types'

export interface RunSpec {
  set: SetName
  model: Model
  effort: Effort
}

interface RunState {
  traces: DecisionTrace[]
  source: 'recorded' | 'live'
  running: boolean
  error?: string
}

interface Ctx {
  get: (s: RunSpec) => RunState
  start: (s: RunSpec, mode: SourceMode, onTrace?: (t: DecisionTrace) => void) => Promise<void>
  stop: (s: RunSpec) => void
}

const RunsCtx = createContext<Ctx | null>(null)

const liveCallers: Callers = {
  cli: (req, signal) => turn({ ...req, model: req.model as BridgeModel, effort: req.effort as BridgeEffort }, signal),
  orChat: (req, signal) => orTurn(req, signal),
  decisions: (req, signal) => decisions(req, signal),
}

/** Live calls in flight at once. Matches the recorder. */
export const CONCURRENCY = 4

export function RunsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Record<string, RunState>>({})
  const aborts = useRef<Record<string, AbortController>>({})

  const get = useCallback(
    (s: RunSpec): RunState => state[runKey(s.set, s.model, s.effort)] ?? { traces: recorded(s.set, s.model, s.effort), source: 'recorded', running: false },
    [state],
  )

  const patch = (k: string, p: Partial<RunState>) => setState((st) => ({ ...st, [k]: { ...(st[k] ?? { traces: [], source: 'recorded', running: false }), ...p } }))

  const start = useCallback(async (s: RunSpec, mode: SourceMode, onTrace?: (t: DecisionTrace) => void) => {
    const k = runKey(s.set, s.model, s.effort)
    aborts.current[k]?.abort()
    const ctrl = new AbortController()
    aborts.current[k] = ctrl
    if (mode === 'scripted') {
      // Staged reveal of the recording, compressed in time; order follows recorded latency.
      const all = [...recorded(s.set, s.model, s.effort)].sort((a, b) => a.meta.totalMs - b.meta.totalMs)
      patch(k, { traces: [], source: 'recorded', running: true, error: undefined })
      for (let i = 0; i < all.length; i++) {
        await new Promise((r) => setTimeout(r, 35))
        if (ctrl.signal.aborted) return
        onTrace?.(all[i])
        setState((st) => ({ ...st, [k]: { ...st[k], traces: [...(st[k]?.traces ?? []), all[i]] } }))
      }
      patch(k, { running: false })
      return
    }
    patch(k, { traces: [], source: 'live', running: true, error: undefined })
    try {
      await pool(
        TRIAGE,
        CONCURRENCY,
        (item) => (ctrl.signal.aborted ? Promise.reject(new DOMException('aborted', 'AbortError')) : decide(liveCallers, item, s.set, s.model, s.effort, ctrl.signal)),
        (t) => {
          onTrace?.(t)
          setState((st) => ({ ...st, [k]: { ...st[k], traces: [...(st[k]?.traces ?? []), t] } }))
        },
      )
      patch(k, { running: false })
    } catch (e) {
      patch(k, { running: false, error: (e as Error).name === 'AbortError' ? 'stopped' : (e as Error).message })
    }
  }, [])

  const stop = useCallback((s: RunSpec) => aborts.current[runKey(s.set, s.model, s.effort)]?.abort(), [])

  return <RunsCtx.Provider value={{ get, start, stop }}>{children}</RunsCtx.Provider>
}

export function useRuns(): Ctx {
  const c = useContext(RunsCtx)
  if (!c) throw new Error('useRuns outside RunsProvider')
  return c
}
