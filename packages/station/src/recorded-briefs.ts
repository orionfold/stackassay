import { hubUrl } from '@stackassay/pages'
import { IDEAS } from '@stackassay/tracks'
import { ideaOutcome } from '@stackassay/tracks/idea-outcome'
import type { OutcomeChoice } from './state'

/**
 * The idea briefs a recording lists on Set up: the site's own researched briefs, each as the choice a Stack's release
 * carries for it (the same fields the kit's published outcomes give a buyer's station). For the site and Platform,
 * which play recordings; a buyer's page never loads this file, since its list comes from its own host.
 *
 * A recording writes nothing, so its list has no start: the tile says what one press does on your machine and links
 * to the brief.
 */
export function recordedBriefs(): OutcomeChoice[] {
  return IDEAS.filter((i) => i.claims).map((i) => {
    const o = ideaOutcome(i)
    return { id: o.from.id, name: o.from.name, outcome: o.outcome, ...(o.unit ? { unit: o.unit } : {}), ...(o.check ? { check: o.check } : {}), ...(o.bar.cost.value ? { price: o.bar.cost.value.words } : {}), card: o.card }
  })
}

/** Where a brief is read, by its id. */
export const briefHref = (id: string): string => hubUrl(['ideas', id, ''].join('/'))

/** What a recording hands its station: the list, loaded with the Set up stage, and the link. */
export const RECORDED_BRIEFS = { choices: () => Promise.resolve(recordedBriefs()), href: briefHref }
