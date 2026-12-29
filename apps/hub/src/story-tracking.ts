/**
 * What a story page reports: how far a reader got (`story_read`, once per milestone, `percent` of the article
 * scrolled past) and a click on the offer under the title (`select_content`, the link's `data-track`). A page view
 * alone says only that a link was followed.
 */
import { track } from '@stackassay/lab-kit'
import { useEffect } from 'react'

export const READ_MILESTONES = [10, 25, 50, 75, 100] as const

/** Share of the article above the bottom of the viewport, 0 to 100. Pure. */
export function readPercent(articleTop: number, articleHeight: number, viewportHeight: number): number {
  if (articleHeight <= 0) return 0
  return Math.max(0, Math.min(100, Math.round(((viewportHeight - articleTop) / articleHeight) * 100)))
}

/** The milestones newly reached at `percent`, given those already sent. Pure. */
export const newMilestones = (percent: number, sent: ReadonlySet<number>): number[] => READ_MILESTONES.filter((m) => percent >= m && !sent.has(m))

/** Sends the story's read depth and offer clicks. The first screen of a long story never reaches the first milestone. */
export function useStoryTracking(story: string): void {
  useEffect(() => {
    const article = document.querySelector<HTMLElement>('article.story')
    if (!article) return
    const sent = new Set<number>()
    let queued = false
    const measure = () => {
      queued = false
      const r = article.getBoundingClientRect()
      for (const m of newMilestones(readPercent(r.top, r.height, window.innerHeight), sent)) {
        sent.add(m)
        track('story_read', { story, percent: m })
      }
    }
    const onScroll = () => {
      if (queued) return
      queued = true
      requestAnimationFrame(measure)
    }
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[data-track]')
      if (a) track('select_content', { content_type: 'cta', item_id: a.getAttribute('data-track') })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    article.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('scroll', onScroll)
      article.removeEventListener('click', onClick)
    }
  }, [story])
}
