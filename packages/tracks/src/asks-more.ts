import type { Ask } from './asks-lite'
import { CLAIM_NAMES, IDEA_FIELDS, IDEAS, fieldName } from './ideas'
import { SIGNALS } from './signals'
import { STACKS, stackOnSale } from './stacks'
import { TRENDS } from './trends'

/**
 * What a reader can ask the lab for beyond What AI can do (train D of the reader's file, 2026-12-07): the gaps the
 * pages already show. A claim on a brief that no page bears out yet, a brief whose gatekeepers' terms are unread, a
 * claim of a Signal read the lab has run nothing on, a trend the lab watches and has not read, a field with few
 * briefs, and a Stack that is not on sale. Each ask's standing is read from the data that draws the page, as the
 * asks on What AI can do are: `open` while the gap is there, `out` once it is filled, with the page that fills it.
 * A field's ask stays open: briefs keep coming in every field, and the weekly email already puts a reader's field
 * first. Joined with ASKS only where /data/asks.json is written, so no page's script carries these.
 */
const brief = (slug: string) => `ideas/${slug}/`

export const ASKS_MORE: Ask[] = [
  ...IDEAS.flatMap((b) =>
    b.claims
      ? CLAIM_NAMES.map(([id, name]): Ask => {
          const head = { key: `check-${b.slug}-${id}`, kind: 'check' as const, name: `${name}, on ${b.name}`, says: `Check “${name}” on ${b.name} against pages we read`, on: `${brief(b.slug)}#where` }
          return b.claims![id].status === 'sourced' ? { ...head, standing: 'out', answers: [{ name: b.name, path: brief(b.slug) }] } : { ...head, standing: 'open' }
        })
      : [],
  ),
  ...IDEAS.map((b): Ask => {
    const head = { key: `gate-${b.slug}`, kind: 'gate' as const, name: `Who can stop it, on ${b.name}`, says: `Read who can stop ${b.name}`, on: `${brief(b.slug)}#where` }
    return b.gates?.length ? { ...head, standing: 'out', answers: [{ name: b.name, path: brief(b.slug) }] } : { ...head, standing: 'open' }
  }),
  ...SIGNALS.flatMap((s) =>
    s.claims.map((c): Ask => {
      const head = { key: `run-${s.id}-${c.id}`, kind: 'run' as const, name: c.text, says: `Run this claim of ${s.title} in the lab`, on: `signal/${s.id}/#claim-${c.id}` }
      return c.verdict === 'untested' ? { ...head, standing: 'open' } : { ...head, standing: 'out', answers: [{ name: s.title, path: `signal/${s.id}/#claim-${c.id}` }] }
    }),
  ),
  ...TRENDS.map((t): Ask => {
    const read = t.read ? SIGNALS.find((s) => s.id === t.read) : undefined
    const head = { key: `read-${t.cite}`, kind: 'read' as const, name: t.trend, says: `Read the trend “${t.trend}” claim by claim`, on: 'signal/#watching' }
    return read ? { ...head, standing: 'out', answers: [{ name: read.title, path: `signal/${read.id}/` }] } : { ...head, standing: 'open' }
  }),
  ...IDEA_FIELDS.map((f): Ask => ({ key: `field-${f}`, kind: 'field', name: `More briefs in ${fieldName(f)}`, says: `More idea briefs in ${fieldName(f)}`, on: `ideas/?field=${f}`, standing: 'open' })),
  ...STACKS.map((s): Ask => {
    const head = { key: `stack-${s.id}`, kind: 'stack' as const, name: `${s.name} Stack`, says: `The ${s.name} Stack on sale`, on: `stacks/${s.id}/` }
    return stackOnSale(s) ? { ...head, standing: 'out', answers: [{ name: `${s.name} Stack`, path: `stacks/${s.id}/` }] } : { ...head, standing: 'open' }
  }),
]

/** One of these asks by key. */
export const askMoreByKey = (key: string): Ask | undefined => ASKS_MORE.find((a) => a.key === key)
