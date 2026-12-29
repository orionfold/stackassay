import { BRIDGE_FULL } from './bridge'
import { BRIDGE } from './bridge-lite'
import type { Ask, AskAnswer } from './asks-lite'
import { IDEA_PARTS } from './ideas'

/**
 * What a reader can ask the lab for (2026-12-07): every place on What AI can do where we may have nothing yet. A
 * row with nothing published to decide with, a row with nothing shipped to deliver with, and a part the lab has not
 * packaged. Physical rows are left out, since software does not do that work.
 *
 * Where an ask stands is read from the files the site already keeps and from nothing else, so it cannot drift from
 * them: `open` while we have nothing; `taken` when the part's own standing says the lab has started on it (its word
 * is given, "Planned"); `out` once something is published or shipped, with what answers it. The list holds all
 * three, so an ask made last month can still be named and shown as out. The site writes it to /data/asks.json: the
 * form's list, the list the newsletter Worker checks an ask against, and what the account reads a standing from.
 * Kept out of the package's index, like the rows it reads.
 */
export { ASKS_PATH, askStandingWord, type Ask, type AskAnswer, type AskKind, type AskStanding } from './asks-lite'

/** A part's standings that mean the lab has started on it, short of packaging it. */
const STARTED: readonly string[] = ['candidate', 'track', 'built']
const lines = (list: { name: string; path: string }[]): AskAnswer[] => list.map((o) => ({ name: o.name, path: o.path.replace(/^\//, '') }))

export const ASKS: Ask[] = [
  ...BRIDGE_FULL.rows.filter((r) => !r.physical).map((r): Ask => ({ key: `decide-${r.id}`, kind: 'decide', name: r.name, says: `Something published to decide with on ${r.name}`, ...(r.publish.length ? { standing: 'out', answers: lines(r.publish) } : { standing: 'open' }) })),
  ...BRIDGE_FULL.rows.filter((r) => !r.physical).map((r): Ask => ({ key: `deliver-${r.id}`, kind: 'deliver', name: r.name, says: `Something shipped to deliver with on ${r.name}`, ...(r.ship.length ? { standing: 'out', answers: lines(r.ship) } : { standing: 'open' }) })),
  ...BRIDGE_FULL.techs.map((t): Ask => {
    const part = IDEA_PARTS[t.id]
    const head = { key: `part-${t.id}`, kind: 'part' as const, name: t.name, says: `${t.name}, measured in the lab and packaged`, ...(part && part.name !== t.name ? { onBriefs: part.name } : {}) }
    const made = BRIDGE.parts[t.id]
    if (t.packaged !== 'none') return { ...head, standing: 'out', answers: lines([...(made?.publish ?? []), ...(made?.ship ?? [])]) }
    return part && STARTED.includes(part.status) ? { ...head, standing: 'taken', word: part.word } : { ...head, standing: 'open' }
  }),
]

/** The asks a reader can still make: everything that is not out. */
export const ASKS_OPEN: Ask[] = ASKS.filter((a) => a.standing !== 'out')
export const askByKey = (key: string): Ask | undefined => ASKS.find((a) => a.key === key)
/** The ask for a part of a brief, when a reader can still make it. */
export const askForPart = (part: string): Ask | undefined => ASKS_OPEN.find((a) => a.key === `part-${part}`)
