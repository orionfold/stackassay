/**
 * What a kept thing is, from its reference (ADR 0043): its words on the site today, the page it is on and its
 * address. A reader's file holds only the reference, the day and the words as they stood; everything shown beside
 * them is read from the research data here, so it cannot drift from the pages. Pure, and tested without a browser.
 */
import { refKind, registerReaderStory, siteUrl, type KeepKind, type ReaderCall, type ReaderCalled, type ReaderKept } from '@stackassay/lab-kit'
import { CONTENT_BUNDLE } from './manifest'
import { BRIDGE_PATH, BRIDGE_ROWS, RECORD_WORDS, recordReading, SIGNAL_ROUTES, SIGNALS, STACKS, TRACKS, type Signal, type SignalClaim } from '@stackassay/tracks'

export interface KeptInfo {
  kind: KeepKind
  /** The thing's words on the site today. A story's units have none here: the stories' full text stays out of this file. */
  words?: string
  /** The page it is on, by name, and what kind of page that is. */
  page: string
  where: string
  /** Its address on the site, as a path with the unit's anchor. */
  path: string
}

export const KIND_WORDS: Record<KeepKind, string> = { claim: 'Claim', finding: 'Finding', figure: 'Figure', table: 'Table', passage: 'Passage', row: 'What AI can do', track: 'Track', stack: 'Stack' }

/** A passage's unit: the anchor it sits under, then six characters from its words. */
const PASSAGE_UNIT = /^([a-z0-9-]{1,100})-([a-z0-9]{6})$/

/** Six characters that stand for some words: the same words give the same six. Not a secret, only a name. Pure. */
export function wordsTag(words: string): string {
  let h = 2166136261
  for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36).padStart(6, '0').slice(-6)
}

/** The reference of words selected on a story or a read, under the nearest anchor above them. Pure. */
export const passageRef = (page: string, anchor: string, words: string): string => `passage:${page}/${anchor.slice(0, 100)}-${wordsTag(words.trim().replace(/\s+/g, ' '))}`

/** A story unit's id inside its story, per kind. */
export const STORY_UNIT = { finding: /^[1-9][0-9]?$/, figure: /^figure-[1-9][0-9]?$/, table: /^table-[1-9][0-9]?$/ }

const split = (ref: string): [string, string | undefined] => {
  const [page, unit] = ref.slice(ref.indexOf(':') + 1).split('/')
  return [page, unit]
}

export const claimOf = (ref: string): { signal: Signal; claim: SignalClaim } | null => {
  const [page, unit] = split(ref)
  const signal = SIGNALS.find((s) => s.id === page)
  const claim = signal?.claims.find((c) => c.id === unit)
  return signal && claim ? { signal, claim } : null
}

/** What a reference points at today, or null when the site no longer has it. */
export function keptInfo(ref: string): KeptInfo | null {
  const kind = refKind(ref)
  const [page, unit] = split(ref)
  if (kind === 'claim') {
    const c = claimOf(ref)
    return c ? { kind, words: c.claim.text, page: c.signal.title, where: 'Signal read', path: `signal/${c.signal.id}/#claim-${c.claim.id}` } : null
  }
  if (kind === 'row') {
    const r = BRIDGE_ROWS.find((x) => x.id === page)
    return r ? { kind, words: `${r.name}. ${r.means}`, page: 'What AI can do', where: 'Capability row', path: `${BRIDGE_PATH}#row-${r.id}` } : null
  }
  if (kind === 'track') {
    const t = TRACKS.find((x) => x.id === page)
    return t ? { kind, words: `${t.title}. ${t.tagline}`, page: t.title, where: 'Track', path: `tracks/${t.id}/` } : null
  }
  if (kind === 'stack') {
    const s = STACKS.find((x) => x.id === page)
    return s ? { kind, words: `${s.name}. ${s.summary}`, page: s.name, where: 'Stack', path: `stacks/${s.id}/` } : null
  }
  // Words the reader selected: `passage:<story or read>/<nearest anchor>-<six of the words' hash>`.
  if (kind === 'passage') {
    const anchor = unit && PASSAGE_UNIT.exec(unit)?.[1]
    if (!anchor) return null
    const read = SIGNALS.find((s) => s.id === page)
    if (read) return { kind, page: read.title, where: 'Signal read', path: `signal/${read.id}/#${anchor}` }
    const st = CONTENT_BUNDLE.items.find((i) => i.kind === 'story' && i.id === page)
    return st ? { kind, page: st.title, where: 'Lab story', path: `stories/${page}/#${anchor}` } : null
  }
  // A story's finding, figure or table: `finding:<story>/<n>`, `figure:<story>/figure-<n>`, `table:<story>/table-<n>`.
  const story = CONTENT_BUNDLE.items.find((i) => i.kind === 'story' && i.id === page)
  if (!story || !unit || !STORY_UNIT[kind as 'finding' | 'figure' | 'table']?.test(unit)) return null
  return { kind, page: story.title, where: 'Lab story', path: `stories/${page}/#${kind === 'finding' ? 'key-findings' : unit}` }
}

const routeWord = (c: ReaderCall): string => SIGNAL_ROUTES.find((r) => r.id === c)!.label

/** Where ours stands on a claim, as the token a call keeps: our call, the verdict, the public record's reading. */
export const stoodToken = (s: Signal, c: SignalClaim): string => [c.route, c.verdict, recordReading(s, c) ?? 'none'].join('/')

/**
 * What changed on a claim since the reader called it, in words: our call, our verdict, the public record. Empty when
 * nothing did, and for a call made before this was kept. Pure.
 */
export function callChanges(called: ReaderCalled, s: Signal, c: SignalClaim): string[] {
  if (!called.was) return []
  const [route, verdict, record] = called.was.split('/')
  const now = recordReading(s, c)
  const out: string[] = []
  if (route !== c.route && SIGNAL_ROUTES.some((r) => r.id === route)) out.push(`Our call moved from ${routeWord(route as ReaderCall)} to ${routeWord(c.route)}.`)
  if (verdict !== c.verdict) out.push(`Our verdict moved from ${verdict.replace('-', ' ')} to ${c.verdict.replace('-', ' ')}.`)
  if (record !== (now ?? 'none')) out.push(now ? `The public record now reads ${RECORD_WORDS[now].label.toLowerCase()}.` : 'The public record no longer bears on it.')
  return out
}

/** Whether a kept thing's words on the site differ from the words the reader kept. */
export const keptChanged = (k: ReaderKept, info: KeptInfo): boolean => Boolean(k.words) && info.words !== undefined && k.words !== info.words.slice(0, 600)

/** The day as the reader's own clock has it: a press late in their evening is not dated tomorrow. */
const day = (ms: number): string => new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

/**
 * A reader's kept things and calls as one Markdown file, each with its source's address, so the file stands as their
 * own sourced notes. `link` turns a site path into a full, tagged address. Pure.
 */
export function keptMarkdown(o: {
  kept: ({ ref: string } & ReaderKept)[]
  calls: ({ ref: string } & ReaderCalled)[]
  at: Date
  link: (path: string, content: string) => string
  /** A kept figure's picture and a kept table's rows, by reference, where the stories were read; and a picture's full address. */
  details?: Record<string, StoryUnitDetail>
  asset?: (src: string) => string
}): string {
  const cell = (c: string) => c.replace(/\|/g, '\\|')
  const out = ['# My kept items and calls from Stack Assay', '', `Exported ${day(o.at.getTime())}.`, '']
  if (o.calls.length) {
    out.push('## My calls on Signal claims', '')
    for (const c of o.calls) {
      const x = claimOf(c.ref)
      if (!x) continue
      out.push(`### ${x.claim.text}`, '', `- My call, ${day(c.at)}: **${routeWord(c.call)}**`, `- Stack Assay's call: ${routeWord(x.claim.route)} (verdict ${x.claim.verdict.replace('-', ' ')})`, `- Why they made it: ${x.claim.why}`, `- Source: [${x.signal.title}](${o.link(`signal/${x.signal.id}/#claim-${x.claim.id}`, `claim-${x.signal.id}-${x.claim.id}`)})`, '')
    }
  }
  if (o.kept.length) {
    out.push('## Kept', '')
    for (const k of o.kept) {
      const info = keptInfo(k.ref)
      const words = k.words ?? info?.words
      if (!words) continue
      out.push(`> ${words}`, '')
      const d = o.details?.[k.ref]
      // The picture stays on the site and the file points at it; a table is written out whole.
      if (d?.img) out.push(`![${d.img.alt.replace(/[\[\]]/g, '')}](${(o.asset ?? ((x: string) => x))(d.img.src)})`, '')
      if (d?.table) out.push(`| ${d.table.head.map(cell).join(' | ')} |`, `| ${d.table.head.map(() => '---').join(' | ')} |`, ...d.table.rows.map((r) => `| ${r.map(cell).join(' | ')} |`), '')
      out.push(info ? `${KIND_WORDS[info.kind]}, kept ${day(k.at)}. Source: [${info.page}](${o.link(info.path, k.ref.replace(/[:/]/g, '-'))})${keptChanged(k, info) ? ' (the page’s words have changed since)' : ''}` : `Kept ${day(k.at)}. The page no longer carries it.`, '')
    }
  }
  return `${out.join('\n').trimEnd()}\n`
}

export interface StoryUnit {
  ref: string
  what: 'finding' | 'figure' | 'table'
  /** The unit's words as the page has them: a finding's sentence, a figure's or table's caption. */
  words: string
  el: Element
}

/**
 * The units of a drawn story a reader can keep: each key finding, and each numbered figure and table. Read from the
 * page itself, so a reference names what the reader saw. Takes the story's root element; pure beyond reading it.
 */
export function storyUnits(root: ParentNode, slug: string): StoryUnit[] {
  const text = (e: Element | null) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim()
  const findings = [...root.querySelectorAll('.key-findings li')].map((el, i): StoryUnit => ({ ref: `finding:${slug}/${i + 1}`, what: 'finding', words: text(el), el }))
  const figures = [...root.querySelectorAll('figure.story-figure[id], figure.story-table[id]')].flatMap((el): StoryUnit[] => {
    const what = el.classList.contains('story-table') ? 'table' : 'figure'
    const words = text(el.querySelector('figcaption')) || el.querySelector('img')?.getAttribute('alt') || ''
    return STORY_UNIT[what].test(el.id) && words ? [{ ref: `${what}:${slug}/${el.id}`, what, words, el }] : []
  })
  return [...findings, ...figures].filter((u) => u.words)
}

/** What the account draws beside a kept figure or table: the figure's picture, or the table's head and first rows. */
export interface StoryUnitDetail {
  /** The unit's words on the page today. */
  words: string
  img?: { src: string; alt: string }
  /** The whole table; the account draws its first rows, the Markdown file all of them. */
  table?: { head: string[]; rows: string[][] }
}

export const KEPT_TABLE_ROWS = 3

/**
 * Every unit of a story with what the account draws for it, by reference. Takes the story's root element, so the
 * picture and the rows are the page's own and nothing is copied into a reader's file.
 */
export function storyDetails(root: ParentNode, slug: string): Record<string, StoryUnitDetail> {
  const text = (e: Element) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()
  const out: Record<string, StoryUnitDetail> = {}
  for (const u of storyUnits(root, slug)) {
    const d: StoryUnitDetail = { words: u.words }
    const img = u.what === 'figure' ? u.el.querySelector('img') : null
    const src = img?.getAttribute('src')
    if (src) d.img = { src, alt: img!.getAttribute('alt') ?? '' }
    const body = u.what === 'table' ? [...u.el.querySelectorAll('tbody tr')] : []
    if (body.length) d.table = { head: [...u.el.querySelectorAll('thead th')].map(text), rows: body.map((tr) => [...tr.children].map(text)) }
    out[u.ref] = d
  }
  return out
}

// What the header needs to say where a reader stopped in a story (lab-kit, reader-read.tsx): its title and address.
registerReaderStory((slug) => {
  const s = CONTENT_BUNDLE.items.find((i) => i.kind === 'story' && i.id === slug)
  return s && { title: s.title, href: siteUrl(`http://localhost:5170/stories/${slug}/`) }
})

/** What one part of a story holds, and how many things in it the reader kept. */
export interface StoryPart {
  figures: number
  tables: number
  boxes: number
  experiments: number
  kept: number
}

/**
 * A map of a drawn story: for each part in its contents list, what it holds and how many of the reader's kept
 * things sit in it. A thing belongs to the last part whose heading comes before it; what comes before the first
 * heading (the abstract, the key findings) belongs to the first part. Takes the story's root element.
 */
export function storyMap(root: ParentNode, slug: string, partIds: string[], kept: string[]): Record<string, StoryPart> {
  const out: Record<string, StoryPart> = Object.fromEntries(partIds.map((id) => [id, { figures: 0, tables: 0, boxes: 0, experiments: 0, kept: 0 }]))
  const heads = partIds.flatMap((id) => {
    const el = root.querySelector(`[id="${id}"]`)
    return el ? [{ id, el }] : []
  })
  const partOf = (el: Element): StoryPart | undefined => {
    let at = partIds[0]
    for (const h of heads) if (h.el === el || h.el.compareDocumentPosition(el) & 4) at = h.id
    return out[at]
  }
  const count = (sel: string, key: keyof StoryPart) => {
    for (const el of root.querySelectorAll(sel)) {
      const p = partOf(el)
      if (p) p[key]++
    }
  }
  count('figure.story-figure', 'figures')
  count('figure.story-table', 'tables')
  count('figure.story-box', 'boxes')
  count('aside.story-experiment', 'experiments')
  const units = new Map(storyUnits(root, slug).map((u) => [u.ref, u.el]))
  for (const ref of kept) {
    let el = units.get(ref)
    if (!el && ref.startsWith(`passage:${slug}/`)) {
      const anchor = PASSAGE_UNIT.exec(ref.slice(ref.indexOf('/') + 1))?.[1]
      el = (anchor && root.querySelector(`[id="${anchor}"]`)) || undefined
    }
    const p = el && partOf(el)
    if (p) p.kept++
  }
  return out
}

const some = (n: number, one: string, many = `${one}s`) => (n ? `${n} ${n === 1 ? one : many}` : '')
/** A part's line in the story's rail: "3 figures, 2 tables, 1 experiment. 2 kept". Empty when the part holds only prose. Pure. */
export function storyPartNote(p: StoryPart | undefined): string {
  if (!p) return ''
  const holds = [some(p.figures, 'figure'), some(p.tables, 'table'), some(p.boxes, 'box', 'boxes'), some(p.experiments, 'experiment')].filter(Boolean).join(', ')
  const kept = p.kept ? `${p.kept} kept` : ''
  return [holds, kept].filter(Boolean).join('. ')
}
