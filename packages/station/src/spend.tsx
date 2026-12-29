import { SpendLine, type SpendView } from '@stackassay/lab-kit'
import { signInOf, type ModelsState } from './state'

/**
 * This month's spend in a station, as the same line Platform's header carries (lab-kit `SpendLine`): what the Stacks
 * in this repo have spent on model keys against the repo's one cap, the providers it went to, the model Ask answers
 * on, and one link to the cap's field in Settings. The figures are the repo's own spend ledger, not the provider's
 * bill. A sign-in is a subscription and is never counted.
 */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** `2026-12` as "December". Pure. */
export const monthName = (month: string): string => MONTHS[Number(month.slice(5, 7)) - 1] ?? month

/** The setting whose model answers Ask, as every Stack's state document names it. */
export const ASK_SETTING = 'Ask'

/**
 * The state document's models as the shared spend parts take them. A provider is named in the line when its key is
 * set, a model here is called on it, or the month has spend there. Pure.
 */
export function spendView(m: ModelsState): SpendView {
  const called = new Set(m.used.filter((u) => !u.signIn && !u.problem).map((u) => u.provider))
  const ask = m.used.find((u) => u.as === ASK_SETTING && !u.problem)
  const on = ask?.signIn ? signInOf(ask.name) : null
  const at = ask && !on ? m.providers.find((p) => p.name === ask.provider) : null
  return {
    cap: { capUsd: m.cap.monthlyUsd, isDefault: m.cap.isDefault, countedUsd: m.cap.spentUsd, state: m.cap.state },
    active: on ? { label: on.name, model: on.model ?? '', counted: false } : ask && at ? { label: at.label, model: ask.model, counted: true } : null,
    providers: m.providers.map((p) => ({ id: p.name, label: p.label, countedUsd: p.spentUsd, hasKey: p.keySet === true || called.has(p.name) })),
  }
}

/** The models a run calls, as the settings name them, apart from the one Ask answers on. Pure. */
export const runModels = (m: ModelsState): string[] => [...new Set(m.used.filter((u) => u.as !== ASK_SETTING && !u.problem).map((u) => u.name))]

/** Where the line's link goes: the cap's field, in Settings. The station opens Settings on this address. */
export const SPEND_HASH = 'spend'

export function MonthSpend({ models, className }: { models: ModelsState; className?: string }) {
  const runs = runModels(models)
  return (
    <SpendLine
      spend={spendView(models)}
      href={`#${SPEND_HASH}`}
      className={className}
      also={
        runs.length > 0 && (
          <>
            <span>Runs call</span>
            <span className="text-ink">{runs.join(', ')}</span>
          </>
        )
      }
    />
  )
}
