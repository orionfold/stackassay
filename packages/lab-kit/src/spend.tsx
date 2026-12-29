import { useEffect, useState, type FormEvent, type ReactNode } from 'react'

/**
 * The month's spend against one cap, as every Stack Assay screen shows it: the line in the header ("Spent this month
 * $0.15 of $20.00 on OpenRouter and Anthropic API", "Answering now …", "Models and spend"), the cap as a field, and
 * where the month's money went by provider. Platform and every Stack's station draw these same parts and hand in
 * their own figures, so the words and the layout are the same wherever a person meets them.
 *
 * One cap covers every provider paid by key, each call priced at its own provider's prices. A sign-in (Claude Code,
 * Codex) is a subscription and is never counted. Nothing here fetches or saves: the host hands in the month and
 * what Save does.
 */

/** One provider's share of the month. */
export interface SpendProvider {
  id: string
  /** The provider as people know it: "OpenRouter", "Anthropic API". */
  label: string
  /** What the cap counts here this month, in US dollars. */
  countedUsd: number
  /** Whether a key is on file for it; a provider with a key is named in the line even with nothing counted. */
  hasKey?: boolean
  /** What the figure is made of, in words ("$0.10 runs, $0.04 Platform's own calls"); empty when nothing is counted. */
  from?: string
}

/** The month against the one cap. */
export interface SpendCap {
  capUsd: number
  /** True until the owner sets a cap of their own. */
  isDefault: boolean
  countedUsd: number
  state: 'ok' | 'near' | 'reached'
}

/** The model answering now. `counted` is false for a sign-in, which the cap never counts. */
export interface SpendActive {
  label: string
  /** The model id; empty where a sign-in's own default answers. */
  model: string
  counted: boolean
}

export interface SpendView {
  cap: SpendCap
  active?: SpendActive | null
  providers: SpendProvider[]
}

/** US dollars for a spend line: cents as a rule, four places for an amount under a cent that is not nothing. Pure. */
export const spendMoney = (n: number): string => (n > 0 && n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`)

/** "OpenRouter", "OpenRouter and Anthropic API", "OpenRouter, OpenAI API and Anthropic API". Pure. */
export const listWords = (names: string[]): string => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)

/**
 * The month in one phrase: "$0.15 of $20.00 on OpenRouter and Anthropic API". The providers named are the ones the
 * month's spend went to; with nothing counted yet, the ones with a key on file, which the cap covers. Null when
 * there is neither, since a sign-in is never counted. Pure.
 */
export function monthWords(s: Pick<SpendView, 'cap' | 'providers'>): string | null {
  const counted = s.providers.filter((p) => p.countedUsd > 0)
  const on = (counted.length ? counted : s.providers.filter((p) => p.hasKey)).map((p) => p.label)
  if (!on.length) return null
  return `${spendMoney(s.cap.countedUsd)} of ${spendMoney(s.cap.capUsd)} on ${listWords(on)}`
}

/** The model answering now: "OpenRouter, anthropic/claude-haiku-5.5", or "Claude Code, not counted" for a sign-in. Pure. */
export const activeWords = (a: SpendActive): string => [a.label, a.model, a.counted ? '' : 'not counted'].filter(Boolean).join(', ')

/** Where the cap's field lives on the page that holds it: the link in the line ends here. */
export const SPEND_CAP_ID = 'spend'

/**
 * The header's spend line: this month against the one cap with the providers it went to, the model answering now,
 * and one link, "Models and spend", to the cap's field. Draws nothing when there is neither spend to state nor a
 * model answering. `also` is a further phrase for a screen that calls other models than the one answering.
 */
export function SpendLine({ spend, href, onOpen, also, className = '' }: { spend: SpendView; /** Where "Models and spend" goes. */ href: string; /** Called on the link's click, for a screen that moves without a page load. */ onOpen?: () => void; also?: ReactNode; className?: string }) {
  const words = monthWords(spend)
  const active = spend.active ?? null
  if (!words && !active) return null
  const { state } = spend.cap
  return (
    <p className={`flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[14.5px] text-ink-2 ${className}`} data-spend-strip>
      {words && (
        <>
          <span>Spent this month</span>
          <span className={`tabular-nums ${state === 'reached' ? 'font-semibold text-warn' : state === 'near' ? 'font-medium text-ink' : 'text-ink'}`}>
            {words}
            {state === 'reached' ? ', cap reached' : state === 'near' ? ', near the cap' : ''}
          </span>
        </>
      )}
      {active && (
        <>
          <span>Answering now</span>
          <span className="text-ink" data-active-model>
            {activeWords(active)}
          </span>
        </>
      )}
      {also}
      <a
        href={href}
        onClick={
          onOpen &&
          ((e) => {
            e.preventDefault()
            onOpen()
          })
        }
        className="whitespace-nowrap text-accent underline underline-offset-2"
      >
        Models and spend
      </a>
    </p>
  )
}

/**
 * The month's one cap as a field. An empty field goes back to the default. Without `onSave` the field is shown and
 * cannot be changed (a recording). `onSave` rejects with why a cap was not saved.
 */
export function SpendCapForm({ cap, onSave, reached = 'The cap is reached, so nothing starts on a model key.' }: { cap: SpendCap; onSave?: (monthlyUsd: number | null) => Promise<unknown>; /** What a reached cap stops, in a sentence. */ reached?: string }) {
  const [value, setValue] = useState(String(cap.capUsd))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => setValue(String(cap.capUsd)), [cap.capUsd])
  const changed = value.trim() !== String(cap.capUsd)
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!onSave) return
    setError('')
    const monthlyUsd = value.trim() === '' ? null : Number(value)
    if (monthlyUsd !== null && !(Number.isFinite(monthlyUsd) && monthlyUsd >= 0)) return setError('A cap is a number of US dollars, 0 or more.')
    setBusy(true)
    try {
      await onSave(monthlyUsd)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div data-spend-cap>
      <form onSubmit={save} className="flex flex-wrap items-end gap-x-5 gap-y-2">
        {/* On a phone the words take their own line above the field; beside it from sm up. */}
        <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
          <p className={`text-[1.35rem] font-medium tabular-nums ${cap.state === 'reached' ? 'text-warn' : 'text-ink'}`}>
            {spendMoney(cap.countedUsd)} of {spendMoney(cap.capUsd)} this month
          </p>
          <p className={`text-[15px] ${cap.state === 'reached' ? 'font-medium text-warn' : 'text-ink-2'}`}>{cap.state === 'reached' ? reached : cap.state === 'near' ? 'Near the cap.' : cap.isDefault ? 'The cap is the default until you set your own.' : 'The cap is the one you set.'}</p>
        </div>
        <label className="text-[14.5px] text-ink-2">
          Cap for the month, in US dollars
          <input inputMode="decimal" value={value} disabled={!onSave} onChange={(e) => setValue(e.target.value)} placeholder="20" aria-label="Cap for the month, in US dollars" className="mt-1 block w-32 rounded border border-line bg-bg px-3 py-1.5 text-[16px] text-ink tabular-nums focus:border-ink-3 focus:outline-none disabled:opacity-60" />
        </label>
        <button type="submit" disabled={!onSave || busy || !changed} className="rounded border border-line bg-surface px-3 py-1.5 text-[15px] font-medium text-ink hover:border-ink-3 disabled:opacity-50">
          Save cap
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-1.5 text-[15px] text-warn">
          {error}
        </p>
      )}
    </div>
  )
}

/** Where the month's money went: each provider's share, with what it is made of. */
export function SpendShares({ providers }: { providers: SpendProvider[] }) {
  return (
    <div>
      <h3 className="text-[16px] font-semibold text-ink">Where it went</h3>
      <ul className="mt-1 divide-y divide-line border-y border-line">
        {providers.map((p) => (
          <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-0.5 py-3">
            <div className="min-w-0">
              <p className="text-[16px] font-medium text-ink">{p.label}</p>
              <p className="text-[14.5px] text-ink-3">{p.from || (p.countedUsd > 0 ? 'Counted against the cap this month.' : p.hasKey === false ? 'No key on file.' : 'Nothing counted this month.')}</p>
            </div>
            <p className="text-[16px] text-ink tabular-nums">{spendMoney(p.countedUsd)}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
