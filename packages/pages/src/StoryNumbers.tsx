import { track as fire } from '@stackassay/lab-kit'
import { useEffect, useState } from 'react'

/**
 * A number opens to its record (the reader's file, train B2). Every number in a story's prose is filled in when the
 * page is built, from the lab's recorded data or a cited source, and the build leaves its source on it. Pointing at
 * a number, or pressing it, shows where it came from, with a link to the experiment or the source where there is
 * one. It is the station's rule for Ask, brought to prose: no number without its record.
 */
export const STORY_NUMBER_COPY = {
  from: 'is from',
  open: (lab: boolean) => (lab ? 'Open the experiment' : 'Open the source'),
  all: 'Where every number comes from',
}
const C = STORY_NUMBER_COPY

/** What a number's span carries, read from the page. */
export interface NumberRecord {
  text: string
  source: string
  href?: string
}

/** A source in words for the popover: the file path in brackets is for the page's own list, not for here. Pure. */
export const sourceWords = (source: string): string => source.replace(/\s*\((?:labs|packages|apps)\/[^)]*\)/g, '').replace(/,?\s*https?:\/\/\S+$/, '').trim()

interface Open extends NumberRecord {
  top: number
  left: number
  below: boolean
}

export function StoryNumbers({ root, story }: { /** A selector for the story's root element. */ root: string; story: string }) {
  const [open, setOpen] = useState<Open | null>(null)
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(root)
    if (!el) return
    el.classList.add('nums-on')
    let hide = 0
    const show = (n: HTMLElement, how: string) => {
      window.clearTimeout(hide)
      const r = n.getBoundingClientRect()
      const below = r.top < 190
      setOpen((was) => {
        if (!was || was.text !== n.textContent || was.top !== (below ? r.bottom + 8 : r.top - 8)) fire('select_content', { content_type: 'story_number', item_id: story, from: how })
        return { text: n.textContent ?? '', source: n.dataset.src ?? '', href: n.dataset.href, top: below ? r.bottom + 8 : r.top - 8, left: Math.max(170, Math.min(window.innerWidth - 170, r.left + r.width / 2)), below }
      })
    }
    const numOf = (t: EventTarget | null) => (t as Element | null)?.closest?.<HTMLElement>('.story-num') ?? null
    const over = (e: Event) => {
      const n = numOf(e.target)
      if (n) show(n, 'point')
    }
    const out = (e: Event) => {
      if (numOf(e.target)) hide = window.setTimeout(() => setOpen(null), 250)
    }
    const press = (e: Event) => {
      const n = numOf(e.target)
      if (n) show(n, 'press')
      else if (!(e.target as Element | null)?.closest?.('[data-story-number]')) setOpen(null)
    }
    const gone = () => setOpen(null)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    el.addEventListener('mouseover', over)
    el.addEventListener('mouseout', out)
    document.addEventListener('click', press)
    document.addEventListener('keydown', key)
    window.addEventListener('scroll', gone, { passive: true })
    const stay = () => window.clearTimeout(hide)
    document.addEventListener('story-number-stay', stay)
    return () => {
      window.clearTimeout(hide)
      el.classList.remove('nums-on')
      el.removeEventListener('mouseover', over)
      el.removeEventListener('mouseout', out)
      document.removeEventListener('click', press)
      document.removeEventListener('keydown', key)
      window.removeEventListener('scroll', gone)
      document.removeEventListener('story-number-stay', stay)
    }
  }, [root, story])
  if (!open) return null
  const lab = Boolean(open.href?.startsWith('/'))
  return (
    <div
      data-story-number
      role="status"
      style={{ top: open.top, left: open.left }}
      onMouseEnter={() => document.dispatchEvent(new Event('story-number-stay'))}
      onMouseLeave={() => setOpen(null)}
      className={`fixed z-50 w-[20rem] max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-lg border border-line bg-surface p-3 text-[14.5px] leading-snug text-ink-2 shadow-lg ${open.below ? '' : '-translate-y-full'}`}
    >
      <p>
        <span className="font-mono font-semibold text-ink">{open.text}</span> {C.from} {sourceWords(open.source)}.
      </p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {open.href && (
          <a href={open.href} {...(lab ? {} : { target: '_blank', rel: 'noopener' })} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
            {C.open(lab)}
          </a>
        )}
        <a href="#where-the-numbers-come-from" onClick={() => setOpen(null)} className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
          {C.all}
        </a>
      </p>
    </div>
  )
}
