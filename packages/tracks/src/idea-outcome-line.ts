/**
 * What a brief's page says about its outcome file, and where the file is served. Kept apart from `idea-outcome.ts`,
 * which reads the pages behind every claim: a page's script carries this file and never that one.
 */
import type { Idea } from './ideas'

/** Where a brief's outcome file is served, from the site root. */
export const ideaOutcomePath = (slug: string) => `ideas/${slug}.outcome.json`

/** Whether the brief's file carries a price: one with a page read for it, or with the brief's own reason. Pure. */
export const ideaOutcomePriced = (idea: Idea): boolean => Boolean(idea.priceBasis) || (idea.claims?.price?.listed ?? 0) > 0

/**
 * The line a brief's page and its Markdown copy show under the price: what the file is for, before and after the
 * link. The second sentence changes where the file carries no price. Pure.
 */
export function ideaOutcomeLine(idea: Idea): { before: string; link: string; after: string } {
  return {
    before: 'Building this? Start a Stack from ',
    link: 'this brief’s outcome file',
    after: ideaOutcomePriced(idea) ? '. It carries the outcome and this price with the pages it rests on, so a run’s cost is set beside what the work sells for today.' : '. It carries the outcome for a run to be read against.',
  }
}
