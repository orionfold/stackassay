/**
 * The spend ledger (docs/patterns/run-budget.md): one JSON line per recorded cell or run, per track, in the
 * gitignored `.spend/ledger.jsonl` at the repo root. Recorders check a track's budget against it before spending,
 * so a budget holds across sessions and recorders, not just within one run's --max-usd.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const LEDGER = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '.spend', 'ledger.jsonl')

export interface SpendEntry {
  /** ISO time. */
  at: string
  track: string
  /** What was bought: a cell id, a run id, or a note. */
  item: string
  /** Dollars charged to a metered key (OpenRouter), exact where the gateway attributed the calls. */
  usd: number
  /** How usd was measured. */
  source: 'openrouter-exact' | 'token-estimate' | 'key-usage'
  /** List-price value of work done on the Claude Code subscription (not charged per call). */
  subscriptionListUsd?: number
  note?: string
}

export function parseLedger(text: string): SpendEntry[] {
  return text
    .split('\n')
    .filter((l) => l.trim().startsWith('{'))
    .flatMap((l) => {
      try {
        return [JSON.parse(l) as SpendEntry]
      } catch {
        return []
      }
    })
}

export function readLedger(file = LEDGER): SpendEntry[] {
  return existsSync(file) ? parseLedger(readFileSync(file, 'utf8')) : []
}

export function appendSpend(e: Omit<SpendEntry, 'at'>, file = LEDGER): void {
  mkdirSync(dirname(file), { recursive: true })
  appendFileSync(file, JSON.stringify({ at: new Date().toISOString(), ...e }) + '\n')
}

export function trackSpent(entries: SpendEntry[], track: string): { usd: number; subscriptionListUsd: number } {
  const mine = entries.filter((e) => e.track === track)
  return { usd: mine.reduce((s, e) => s + e.usd, 0), subscriptionListUsd: mine.reduce((s, e) => s + (e.subscriptionListUsd ?? 0), 0) }
}

/** Refuse to start when what is already spent plus this run's estimate would pass the track's budget. */
export function checkBudget(entries: SpendEntry[], track: string, budgetUsd: number, estimateUsd: number): { ok: boolean; spent: number; remaining: number; message: string } {
  const spent = trackSpent(entries, track).usd
  const remaining = budgetUsd - spent
  const ok = estimateUsd <= remaining
  return { ok, spent, remaining, message: `${track}: spent $${spent.toFixed(2)} of $${budgetUsd.toFixed(2)}; this run is estimated at $${estimateUsd.toFixed(2)}${ok ? '' : ` — over budget by $${(estimateUsd - remaining).toFixed(2)}`}` }
}
