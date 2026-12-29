import type { ReactNode } from 'react'

/**
 * A small hero on the blueprint (the founder, 2026-12-08): a headline, a paragraph or two and the actions on the
 * left, the app's picture on the right. Used for the close of a Signal read and for Assay Platform under a Stack's
 * Other Stacks. Without a picture (an app that has none to give) it is a plain bordered band.
 */
export function ProductHero({ id, title, children, actions, aside, className = '' }: { id: string; title: ReactNode; children?: ReactNode; actions?: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`grid items-center gap-x-12 gap-y-8 py-12 ${aside ? 'lk-blueprint-band lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]' : 'border-y border-line'} ${className}`}>
      <div className="min-w-0">
        <h2 id={id} className="font-display text-[2rem] leading-[1.12] font-medium text-ink sm:text-[2.3rem]">
          {title}
        </h2>
        {children}
        {actions && <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
      {aside && <div className="min-w-0">{aside}</div>}
    </section>
  )
}

/** A paragraph in a ProductHero. */
export const HERO_P = 'mt-4 max-w-xl text-[18px] leading-relaxed text-ink-2'
