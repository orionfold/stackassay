import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { siteUrl } from './site'

/** Kicker strings in track data use " · "; render them as a plain dateline ("Experiment 1, Architecture"). */
export const dateline = (s: string) => s.split(' · ').join(', ')

/**
 * Section opening (DESIGN.md): display title, then a dateline and the lede. No tracked all-caps label above the title
 * (catalogued tell T6); the kicker text becomes a sentence-case dateline under it.
 */
export function SectionHeader({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 max-w-3xl">
      <h2 className="font-display text-[1.75rem] leading-[1.15] font-medium text-ink sm:text-[2.1rem]">{title}</h2>
      {kicker && <p className="mt-1.5 text-[14px] text-ink-3">{dateline(kicker)}</p>}
      {children && <div className="mt-3 text-[17px] leading-relaxed text-ink-2">{children}</div>}
    </header>
  )
}

/** A surface for one tool or one result (DESIGN.md: 6 px radius, hairline, no, never nested). */
export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-md border border-line bg-surface ${className}`}>{children}</div>
}

/** Status as a word in its colour with a small square marker (DESIGN.md: pills only for toggles). */
export function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'ai' | 'you' | 'warn' }) {
  const cls = { neutral: 'text-ink-2', ai: 'text-ai', you: 'text-you', warn: 'text-warn' }[tone]
  const mark = { neutral: 'bg-ink-3', ai: 'bg-ai', you: 'bg-you', warn: 'bg-warn' }[tone]
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13.5px] font-medium ${cls}`}>
      <span className={`size-1.5 shrink-0 rounded-[1px] ${mark}`} aria-hidden />
      {children}
    </span>
  )
}

/** A track's identity: a small square in its colour before its name (DESIGN.md: never a stripe). */
export function TrackMarker({ color, size = 10 }: { color: string; size?: number }) {
  return <span className="inline-block shrink-0 rounded-[2px]" style={{ width: size, height: size, background: color }} aria-hidden />
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string; disabled?: boolean; title?: string; icon?: LucideIcon }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap rounded border border-line bg-surface-2 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          disabled={o.disabled}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[14px] font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
            value === o.value ? 'bg-surface text-ink ring-1 ring-line' : 'text-ink-2 hover:text-ink'
          }`}
        >
          {o.icon && <o.icon aria-hidden="true" size={14} strokeWidth={1.75} className={value === o.value ? 'text-accent' : 'text-ink-3'} />}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Code({ children, className = '', streaming }: { children: string; className?: string; streaming?: boolean }) {
  return (
    <pre
      // Scrollable, so it must take keyboard focus (WCAG 2.1.1; axe scrollable-region-focusable).
      tabIndex={0}
      className={`overflow-auto rounded bg-code-bg p-3 font-mono text-[13px] leading-relaxed text-code-ink ${className}`}
    >
      <code className={streaming ? 'caret' : ''}>{children}</code>
    </pre>
  )
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  disabled,
  title,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost'
  disabled?: boolean
  title?: string
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition disabled:opacity-40 ${
        variant === 'primary'
          ? 'bg-ink text-bg hover:opacity-85'
          : 'border border-line bg-surface text-ink hover:bg-surface-2'
      }`}
    >
      {children}
    </button>
  )
}

/** Source attribution chip linking out to the original. */
export function Cite({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={siteUrl(href)} target="_blank" rel="noreferrer" className="text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent">
      {children}
    </a>
  )
}
