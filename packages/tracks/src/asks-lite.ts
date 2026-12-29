/**
 * The light half of what a reader can ask the lab for (asks.ts): the shape of an ask, where the site serves the list,
 * and a standing in words. No data, so the account can carry it and read the list from the served file.
 */
/** The list as the site serves it: `{ updated, home, asks }`, an ask's answers each with its `url` beside its path. */
export const ASKS_PATH = 'data/asks.json'

/**
 * `decide`, `deliver` and `part` are asked on What AI can do. Since train D of the reader's file (2026-12-07):
 * `check` a claim on a brief, `gate` read who can stop a brief, `run` an untested claim of a Signal read, `read` a
 * watched trend next, `field` more briefs for a field, `stack` a Stack that is not on sale.
 */
export type AskKind = 'decide' | 'deliver' | 'part' | 'check' | 'gate' | 'run' | 'read' | 'field' | 'stack'
export type AskStanding = 'open' | 'taken' | 'out'
export interface AskAnswer { name: string; path: string }
export interface Ask {
  /** Names the ask in the list's records, so it stays short and plain: `part-schedule`, `decide-language`. */
  key: string
  kind: AskKind
  name: string
  /** The ask in the reader's words. */
  says: string
  /** For a part: its name on an idea brief, where it differs ("Deadlines and reminders" for Durable schedule). */
  onBriefs?: string
  standing: AskStanding
  /** The part's own standing word, when the lab has taken it up: "Planned". */
  word?: string
  /** The page the ask is made on, as a hub path, for the account's link back. */
  on?: string
  /** What answers the ask now that it is out, each with its page on the site. */
  answers?: AskAnswer[]
}

/**
 * Where a reader's ask stands, in the account's words: asked while we have nothing, the part's own word once the lab
 * has taken it up, out when something answers it. Pure, so the account can read it from /data/asks.json.
 */
export const askStandingWord = (a: Pick<Ask, 'standing' | 'word'>): string => (a.standing === 'out' ? 'Out' : a.standing === 'taken' ? (a.word ?? 'Taken up') : 'Asked')
