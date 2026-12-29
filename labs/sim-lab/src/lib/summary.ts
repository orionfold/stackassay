/**
 * Pure helpers shared by the recorder and the lab UI: turn τ²-bench results into compact records, and the
 * statistics the experiments report (pass rate with a Wilson interval, pass^k, Kendall τ between leaderboards).
 */
import type { CellTrace, SimRecord, Transcript, TranscriptLine } from '../traces/types'

interface RawUsage {
  prompt_tokens?: number
  completion_tokens?: number
}
interface RawMessage {
  role: string
  content?: string | null
  tool_calls?: { name?: string; arguments?: unknown }[] | null
  usage?: RawUsage | null
}
interface RawSim {
  task_id: string
  trial: number
  termination_reason: string
  duration: number
  reward_info?: { reward?: number; db_check?: { db_match?: boolean } | null } | null
  messages: RawMessage[]
}
export interface RawResults {
  simulations: RawSim[]
}
export interface Price {
  inPerM: number
  outPerM: number
}

/** An identifier the agent would otherwise have to ask for: an order id, an email address or a US zip. */
const IDENTIFIER = /#?W\d{7}|[\w.+-]+@[\w-]+\.[\w.]+|\b\d{5}\b/

export function volunteered(firstUserText: string): boolean {
  return IDENTIFIER.test(firstUserText)
}

const usd = (u: RawUsage | null | undefined, p: Price) => ((u?.prompt_tokens ?? 0) * p.inPerM + (u?.completion_tokens ?? 0) * p.outPerM) / 1e6

export function summariseSim(s: RawSim, agentPrice: Price, userPrice: Price): SimRecord {
  const agent = s.messages.filter((m) => m.role === 'assistant')
  const user = s.messages.filter((m) => m.role === 'user')
  const sum = (ms: RawMessage[], k: keyof RawUsage) => ms.reduce((t, m) => t + (m.usage?.[k] ?? 0), 0)
  return {
    task: s.task_id,
    trial: s.trial,
    pass: (s.reward_info?.reward ?? 0) >= 1 - 1e-6,
    dbMatch: Boolean(s.reward_info?.db_check?.db_match),
    end: s.termination_reason,
    userTurns: user.length,
    agentTurns: agent.length,
    toolCalls: agent.reduce((t, m) => t + (m.tool_calls?.length ?? 0), 0),
    agentIn: sum(agent, 'prompt_tokens'),
    agentOut: sum(agent, 'completion_tokens'),
    userIn: sum(user, 'prompt_tokens'),
    userOut: sum(user, 'completion_tokens'),
    agentUsd: +agent.reduce((t, m) => t + usd(m.usage, agentPrice), 0).toFixed(6),
    userUsd: +user.reduce((t, m) => t + usd(m.usage, userPrice), 0).toFixed(6),
    durationS: +s.duration.toFixed(1),
    volunteered: volunteered(user[0]?.content ?? ''),
  }
}

const clip = (t: string, n = 600) => (t.length > n ? `${t.slice(0, n)}…` : t)

export function transcript(s: RawSim): Transcript {
  const lines: TranscriptLine[] = []
  for (const m of s.messages) {
    if (m.role === 'tool') lines.push({ role: 'tool', text: clip(m.content ?? '', 300) })
    else if (m.role === 'assistant' || m.role === 'user') {
      const calls = (m.tool_calls ?? []).map((c) => `→ ${c.name}(${clip(JSON.stringify(c.arguments ?? {}), 200)})`)
      const text = [m.content ?? '', ...calls].filter(Boolean).join('\n')
      if (text) lines.push({ role: m.role, text: clip(text) })
    }
  }
  return { task: s.task_id, trial: s.trial, pass: (s.reward_info?.reward ?? 0) >= 1 - 1e-6, end: s.termination_reason, lines }
}

/** Records for every simulation, plus the first passing and first failing conversation as samples. */
export function summariseResults(raw: RawResults, agentPrice: Price, userPrice: Price): Pick<CellTrace, 'runs' | 'samples'> {
  const sims = [...raw.simulations].sort((a, b) => Number(a.task_id) - Number(b.task_id) || a.trial - b.trial)
  const runs = sims.map((s) => summariseSim(s, agentPrice, userPrice))
  const firstPass = sims.find((_, i) => runs[i].pass)
  const firstFail = sims.find((_, i) => !runs[i].pass)
  return { runs, samples: [firstPass, firstFail].filter((s): s is RawSim => Boolean(s)).map(transcript) }
}

// ---------- statistics ----------

/** Share passed with a 95% Wilson score interval. */
export function passRate(runs: Pick<SimRecord, 'pass'>[]): { n: number; k: number; rate: number; lo: number; hi: number } {
  const n = runs.length
  const k = runs.filter((r) => r.pass).length
  if (!n) return { n, k, rate: 0, lo: 0, hi: 0 }
  const z = 1.96
  const p = k / n
  const d = 1 + (z * z) / n
  const c = (p + (z * z) / (2 * n)) / d
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d
  return { n, k, rate: p, lo: Math.max(0, c - h), hi: Math.min(1, c + h) }
}

/** τ-bench's pass^k: the chance that k independent trials of a task all pass, averaged over tasks (unbiased
 *  estimator C(c,k)/C(n,k) per task, with c passes out of n trials). */
export function passHatK(runs: Pick<SimRecord, 'task' | 'pass'>[], k: number): number {
  const byTask = new Map<string, boolean[]>()
  for (const r of runs) byTask.set(r.task, [...(byTask.get(r.task) ?? []), r.pass])
  const comb = (n: number, r: number) => {
    if (r > n) return 0
    let x = 1
    for (let i = 0; i < r; i++) x = (x * (n - i)) / (i + 1)
    return x
  }
  const per = [...byTask.values()].filter((v) => v.length >= k).map((v) => comb(v.filter(Boolean).length, k) / comb(v.length, k))
  return per.length ? per.reduce((a, b) => a + b, 0) / per.length : 0
}

/** Kendall's τ-b between two score maps over the same keys (ties allowed). */
export function kendallTau(a: Record<string, number>, b: Record<string, number>): number {
  const keys = Object.keys(a).filter((k) => k in b)
  let concordant = 0
  let discordant = 0
  let tiesA = 0
  let tiesB = 0
  for (let i = 0; i < keys.length; i++)
    for (let j = i + 1; j < keys.length; j++) {
      const da = Math.sign(a[keys[i]] - a[keys[j]])
      const db = Math.sign(b[keys[i]] - b[keys[j]])
      if (da === 0 && db === 0) continue
      if (da === 0) tiesA++
      else if (db === 0) tiesB++
      else if (da === db) concordant++
      else discordant++
    }
  const denom = Math.sqrt((concordant + discordant + tiesA) * (concordant + discordant + tiesB))
  return denom ? (concordant - discordant) / denom : 0
}

/** The keys in descending score order. */
export const ranking = (scores: Record<string, number>) => Object.keys(scores).sort((x, y) => scores[y] - scores[x])
