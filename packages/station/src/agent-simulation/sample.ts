/** What the Agent simulation station's stages read from the state document (./state.ts), counted once and in one way. */
import type { CellState, FailedConversation, Lab, Sample } from './state'

export type { Sample }

/** The site's recording: the lab's facts and a finished assay. The lab's own words are said only of this. */
export type LabSample = Sample & { lab: Lab & { says: string }; assay: NonNullable<Sample['assay']> }
export const isLab = (s: Sample): s is LabSample => Boolean(s.lab && s.assay)

/** A share as a percentage, to one decimal where it has one: 0.925 is "92.5%". */
export const pct = (x: number | null) => (x === null ? 'no rate' : `${Math.round(x * 1000) / 10}%`)
/** Points, to one decimal where it has one. */
export const pts = (x: number) => String(Math.round(x * 10) / 10)
export const usd = (x: number) => (x > 0 && x < 0.01 ? 'under $0.01' : `$${x.toFixed(2)}`)
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
export const numberWord = (n: number) => WORDS[n] ?? String(n)
export const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)
export const list = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** "2026-11-20" (or a full timestamp) as "20 November 2026". */
export function longDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

/** A model as the page names it: the lab's own name on its recording, else the label the Stack gives, else the config's name. */
export function label(s: Sample, name: string): string {
  return s.lab?.labels[name] ?? [...s.setup.agents, ...s.setup.simulators].find((m) => m.name === name)?.label ?? s.assay?.trust.find((t) => t.simulator === name)?.label ?? name
}

/**
 * A sentence of the Stack's own, with each model named as this page names it. On the lab's recording the Stack's
 * "Your flat-plan endpoint" is the lab's own access path, and goes by the lab's name for it.
 */
export function said(s: Sample, text: string): string {
  if (!s.lab) return text
  let out = text
  for (const m of [...s.setup.agents, ...s.setup.simulators]) {
    const to = s.lab.labels[m.name]
    if (to && to !== m.label) out = out.split(m.label).join(to)
  }
  return out
}

/** One conversation's id on the station: its cell, task and trial, as the Stack's own Ask records name it. */
export const unitId = (c: Pick<FailedConversation, 'cell' | 'task' | 'trial'>) => `${c.cell}:${c.task}:${c.trial}`
export const unitOf = (s: Sample, id: string): FailedConversation | undefined => s.conversations.shown.find((c) => unitId(c) === id)

/** The grid as the run stage draws it: the newest assay's cells where one is on file, else the cells today's config would run. */
export function grid(s: Sample): { cells: CellState[]; agents: string[]; simulators: string[]; checks: string[]; planned: boolean } {
  const cells: CellState[] = s.assay
    ? s.assay.cells
    : s.setup.cells.map((c) => ({ ...c, onFile: false, planned: true, n: 0, k: 0, rate: null, lo: null, hi: null, infra: 0, trials: 0, trialRates: [], usd: null, calls: 0, planCalls: 0, agentCalls: 0, unpriced: 0, recordedAt: null, words: false }))
  const uniq = (xs: string[]) => [...new Set(xs)]
  const plain = cells.filter((c) => c.kind === 'plain')
  // The config's order where it names them, so the grid reads as the person wrote it.
  const order = (xs: string[], named: string[]) => [...named.filter((n) => xs.includes(n)), ...xs.filter((x) => !named.includes(x))]
  return {
    cells,
    agents: order(uniq(plain.map((c) => c.agent)), s.setup.agents.map((a) => a.name)),
    simulators: order(uniq(cells.map((c) => c.simulator)), s.setup.simulators.map((a) => a.name)),
    checks: uniq(cells.filter((c) => c.kind === 'known-better').map((c) => c.agent)),
    planned: !s.assay,
  }
}

/** The cells in the order they were recorded, for the replay: a cell with no time comes last. */
export const recordedOrder = (cells: CellState[]): CellState[] => cells.filter((c) => c.onFile).sort((a, b) => (a.recordedAt ?? '9').localeCompare(b.recordedAt ?? '9') || a.id.localeCompare(b.id))

/** What the stages say in words, counted once from the sample. */
export function read(s: Sample) {
  const g = grid(s)
  const onFile = g.cells.filter((c) => c.onFile)
  const plain = onFile.filter((c) => c.kind === 'plain')
  // Under each simulated user, the agent or agents with the highest pass rate among the cells on file.
  const leaders = g.simulators.flatMap((sim) => {
    const row = plain.filter((c) => c.simulator === sim && c.rate !== null)
    if (row.length < 2) return []
    const top = Math.max(...row.map((c) => c.rate!))
    return [{ simulator: sim, top: row.filter((c) => c.rate === top).map((c) => c.agent), rate: top }]
  })
  // How many simulated users each agent tops outright.
  const tops = g.agents.map((a) => ({ agent: a, n: leaders.filter((l) => l.top.length === 1 && l.top[0] === a).length }))
  // How far each agent's pass rate moves with the simulated user, in points.
  const spread = g.agents.flatMap((a) => {
    const row = plain.filter((c) => c.agent === a && c.rate !== null)
    if (row.length < 2) return []
    const lo = Math.min(...row.map((c) => c.rate!))
    const hi = Math.max(...row.map((c) => c.rate!))
    return [{ agent: a, lo, hi, pts: Math.round((hi - lo) * 1000) / 10 }]
  })
  const trust = s.assay?.trust ?? []
  const checked = trust.filter((t) => t.check)
  const taus = (s.assay?.agreement ?? []).flatMap((a) => (a.tau === null ? [] : [a.tau]))
  const agree = (s.assay?.agreement ?? []).map((a) => a.taskAgreement)
  return {
    grid: g,
    onFile,
    plain,
    /** Cells of the grid, and how many are on file. */
    cells: g.cells.length,
    done: onFile.length,
    leaders,
    tops,
    spread,
    trust,
    trusted: trust.filter((t) => t.trusted),
    /** Simulated users the known-better check ran under, and those that failed it. */
    checked,
    failedCheck: checked.filter((t) => !t.trusted),
    /** Of those it ran under: the ones that ranked the agent handed the expected actions higher. */
    passedCheck: checked.filter((t) => t.check!.passes),
    /** The ones the check had nothing to tell under, because the plain agent passed every task. */
    noHeadroom: checked.filter((t) => !t.check!.passes && !t.check!.headroom),
    /** Simulated users trusted on the known-worse arm instead. */
    onKnownWorse: trust.filter((t) => t.onKnownWorse),
    /** Kendall tau between two simulated users' orders of the agents: the lowest and the highest. */
    tau: taus.length ? { min: Math.min(...taus), max: Math.max(...taus) } : null,
    /** The share of tasks two simulated users judged the same way: the lowest and the highest. */
    taskAgreement: agree.length ? { min: Math.min(...agree), max: Math.max(...agree) } : null,
    /** Tasks the document knows of: the assay's, else the domain's. */
    tasks: s.assay?.tasks.length ?? s.domain.tasks.length + s.domain.tasksLeft,
    /** The failed conversations carried with their words. */
    shown: s.conversations.shown,
  }
}

/** The rate where setting the simulated user's failures aside moves the measured figure furthest, or nothing. */
/** What the rules put on each cause, as one clause: "18 on the simulated user, 8 on the task and 11 on the agent". */
export const putOn = (t: { simulatedUser: number; task: number; agent: number }) => `${t.simulatedUser} on the simulated user, ${t.task} on the task and ${t.agent} on the agent`

export function widestRestated(s: Sample) {
  const rows = (s.triage?.rates ?? []).filter((r) => r.restatedN !== r.n)
  return rows.sort((a, b) => b.restatedRate - b.rate - (a.restatedRate - a.rate))[0]
}

/** The replay's ticks as cells on file: with no replay, all of them. */
export const landed = (s: Sample, at: number | null): Set<string> => {
  const order = recordedOrder(s.assay?.cells ?? [])
  return new Set((at === null ? order : order.slice(0, at)).map((c) => c.id))
}
