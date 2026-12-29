import { useKnownWho } from './reader-account'

export type WhoKey = 'name' | 'email' | 'company'
export interface WhoAsk {
  key: WhoKey
  label: string
  required?: boolean
  /** The field's wrapper class, for a grid's spans. */
  className?: string
}

const INPUT: Record<WhoKey, { type: string; autoComplete: string; maxLength: number }> = {
  name: { type: 'text', autoComplete: 'name', maxLength: 100 },
  email: { type: 'email', autoComplete: 'email', maxLength: 254 },
  company: { type: 'text', autoComplete: 'organization', maxLength: 150 },
}

/**
 * A form's name, email and company (founder, 2026-12-08): a signed-in reader is never asked for their address again,
 * and a name or company given once is never asked again. What is known goes in hidden inputs under the same names, so
 * the form reads it as if typed, and one line says whom it is from. Call `useKnownWho().remember` on send.
 */
export function WhoFields(props: WhoFieldsProps) {
  const k = useKnownWho()
  return <WhoFieldsView {...props} known={{ name: k.name, email: k.email, company: k.company }} />
}

interface WhoFieldsProps {
  id: string
  ask: WhoAsk[]
  field: string
  label: string
  lineClassName?: string
}

/** WhoFields given what is known. Pure. */
export function WhoFieldsView({ id, ask, field, label, lineClassName = '', known }: WhoFieldsProps & { known: Record<WhoKey, string | null> }) {
  const have = ask.filter((a) => known[a.key])
  return (
    <>
      {have.length > 0 && (
        <p className={`text-[15px] text-ink-2 ${lineClassName}`}>
          {have.map((a) => (
            <input key={a.key} type="hidden" name={a.key} value={known[a.key]!} />
          ))}
          From {have.map((a) => known[a.key]).join(', ')}.
        </p>
      )}
      {ask
        .filter((a) => !known[a.key])
        .map((a) => (
          <div key={a.key} className={a.className}>
            <label htmlFor={`${id}-${a.key}`} className={label}>
              {a.label}
            </label>
            <input id={`${id}-${a.key}`} name={a.key} required={a.required} {...INPUT[a.key]} className={field} />
          </div>
        ))}
    </>
  )
}
