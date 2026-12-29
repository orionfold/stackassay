import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * Secondary actions as rounded pills with a Lucide icon before the label (founder, 2026-11-23): "Read the assay",
 * "Open the lab", "Markdown", "Open in Claude". Rounded-full and quiet, so they never compete with the rectangular CTA
 * buttons (See the Stacks, Join early access). Styled by `.lk-pill` in theme.css, which the pre-rendered story pages use
 * too. Never an arrow at the end of the label (DESIGN.md T19); the icon says what the action is.
 */
export const ACTION_PILL = 'lk-pill'

interface Common {
  icon: LucideIcon
  children: ReactNode
  className?: string
}

export function ActionLink({ icon: Icon, children, className = '', ...a }: Common & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'className'>) {
  return (
    <a {...a} className={`${ACTION_PILL} ${className}`}>
      <Icon aria-hidden="true" size={15} strokeWidth={1.75} />
      {children}
    </a>
  )
}

export function ActionButton({ icon: Icon, children, className = '', ...b }: Common & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'>) {
  return (
    <button type="button" {...b} className={`${ACTION_PILL} ${className}`}>
      <Icon aria-hidden="true" size={15} strokeWidth={1.75} />
      {children}
    </button>
  )
}

/** A row of pills, wrapping on narrow screens. */
export function ActionRow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-wrap items-center gap-2 ${className}`}>{children}</div>
}
