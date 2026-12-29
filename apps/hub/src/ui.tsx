import { useState } from 'react'

/** The hub's own link and button styles, and a copy button: shared by the account, the email page and the product pages. */
export const link = 'text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent'
export const primary = 'inline-flex items-center justify-center gap-2 rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-bg hover:opacity-85 disabled:opacity-50'
export const secondary = 'inline-flex items-center justify-center gap-2 rounded border border-line bg-surface px-4 py-2.5 text-[16px] font-medium text-ink hover:border-ink-3 disabled:opacity-50'

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className={secondary}
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true)
          setTimeout(() => setDone(false), 2000)
        })
      }}
    >
      {done ? 'Copied' : label}
    </button>
  )
}
