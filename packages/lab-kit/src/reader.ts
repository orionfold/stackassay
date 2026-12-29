import { useCallback, useEffect, useState } from 'react'

/**
 * A reader's own read of the idea briefs (2026-12-04): their answer beside ours on each question, what they bring,
 * and the ideas they want to compare. It lives in this browser, under one key, and nothing here sends it anywhere:
 * a reader who saves it to an account does so through reader-account.ts (ADR 0042). The header counts it
 * (reader-read.tsx) and an idea brief fills it in (@stackassay/pages, Ideas).
 * Everything but the hook is pure, so the counts and the wording are tested without a browser.
 */
export const READER_KEY = 'stackassay:read'
export const READER_EVENT = 'stackassay:read'
/** The write number of the account's copy this browser holds, once a reader saved to an account (reader-account.ts). */
export const READER_REV_KEY = 'stackassay:read:rev'
/** The address of the account whose copy this browser holds: a different address signing in here never inherits it. */
export const READER_OWNER_KEY = 'stackassay:read:owner'
/** Until when (milliseconds) a copy sent with Save waits for its sign-in link: for those minutes the page may not say nothing was sent. */
export const READER_SENT_KEY = 'stackassay:read:sent'

/** How a reader would run the business: alone with AI agents, or with a small team. */
export type ReaderTeam = 'solo' | 'team'
/** Whether the reader holds the licence or standing a brief's work needs. */
export type ReaderDepth = 'hold' | 'team' | 'notyet'
/** On a brief whose result someone else must sign: the reader is that signer, works with one, or neither. */
export type ReaderSigner = 'am' | 'with' | 'neither'
/**
 * What the reader builds with (2026-12-07, decision 8 of the reader's file): they build with Claude Code or Codex,
 * work with someone who does, or not yet. It decides what a brief offers first, the Stack or the help form.
 */
export type ReaderBuilds = 'self' | 'with' | 'notyet'
export const READER_BUILDS: readonly ReaderBuilds[] = ['self', 'with', 'notyet']
/**
 * Where a fact was said: the brief (`idea:<slug>`) or the Stack page (`stack:<id>`). The account's What we hold about
 * you shows it beside the fact. Keyed by fact: `field:<id>`, `team`, `done`, `buyers`, `builds`.
 */
export type ReaderSaidOn = Record<string, string>
const SAID_KEY = /^(field:[a-z0-9-]{1,200}|team|done|buyers|builds)$/
const SAID_ON = /^(idea|stack):[a-z0-9-]{1,200}$/

export interface ReaderIdea {
  /** Rubric line to the reader's answer: 5 yes, 4 mostly, 3 partly, 1 no, 0 they do not know yet. */
  answers: Record<string, number>
  shortlist?: boolean
  depth?: ReaderDepth
  signer?: ReaderSigner
  /** When the reader last did something on this brief, for the order of the header's list. */
  at: number
  /**
   * How many entries the record of changes held for this brief when the reader last opened it (markSeen): what came
   * after is what changed since they looked. Absent until a changed brief is opened.
   */
  seen?: number
}

export interface ReaderRead {
  v: 1
  ideas: Record<string, ReaderIdea>
  /**
   * What the reader brings. Their fields and how they would run it are the same on every brief. "Did this work
   * before" and "Know people who buy it" are kept by field of work (2026-12-06): said on a brief, they hold for that
   * brief's fields and for no other, so a brief from another field never says the reader has done its work.
   */
  me: {
    fields: string[]
    team?: ReaderTeam
    done?: string[]
    buyers?: string[]
    builds?: ReaderBuilds
    from?: ReaderSaidOn
    /** The reader's name and company (2026-12-08): given once, on a form or Tell us more about you, never asked again. */
    name?: string
    company?: string
  }
  /** The brief the reader last did something on: where the header's links lead. */
  last?: string
  /** The reader closed the line that follows the third answer. */
  nudged?: boolean
  /**
   * What the reader asked the lab for from this browser (2026-12-07): the ask's key (`part-schedule`) to when they
   * asked. It stays in this browser. An ask goes out only with the address its form takes, and the account lists an
   * address's asks from the list, so nothing here is part of the saved read.
   */
  asks?: Record<string, number>
  /**
   * What the reader kept (2026-12-07, ADR 0043): one citable thing each, a claim of a Signal read, a finding of a
   * story, a row of what AI can do, a track or a Stack. The key is the thing's reference (`claim:<read>/<claim>`),
   * which is also its address on the site. Part of the saved read.
   */
  kept?: Record<string, ReaderKept>
  /** The reader's own call on a claim of a Signal read, beside ours: the claim's reference to the call. Part of the saved read. */
  calls?: Record<string, ReaderCalled>
  /**
   * Where the reader stopped in each lab story (2026-12-07, train B2): the part in view when they left and the parts
   * they read through. Part of the saved read since 2026-12-08 (the founder), so the place follows the reader to
   * another device and the account lists every story.
   */
  stories?: Record<string, ReaderStory>
}

/** A story as its reader left it: the part they were in, the parts they read to the end, how many parts it has, and when. */
export interface ReaderStory {
  at: number
  part: string
  done: string[]
  /** The story's parts when the reader was last in it (2026-12-08), so the header and the account can say how far. */
  of?: number
}
const PART = /^[a-z0-9-]{1,120}$/
const MAX_STORIES = 50
const MAX_PARTS = 40

/** A kept thing: when it was kept and its words as they stood that day, so a later change to the page can be told. */
export interface ReaderKept {
  at: number
  words?: string
}
/** The four calls a Signal read gives a claim; a reader makes their own with the same four. */
export type ReaderCall = 'decide' | 'test' | 'watch' | 'ignore'
export const READER_CALLS: readonly ReaderCall[] = ['decide', 'test', 'watch', 'ignore']
export interface ReaderCalled {
  call: ReaderCall
  at: number
  /** Where ours stood when the reader called: our call, the verdict and the public record's reading (`decide/untested/for`), so a later change can be told. */
  was?: string
}
const WAS = /^[a-z-]{1,24}(\/[a-z-]{1,24}){0,2}$/
/** The kinds of thing a reader can keep. */
export const KEEP_KINDS = ['claim', 'finding', 'figure', 'table', 'passage', 'row', 'track', 'stack'] as const
export type KeepKind = (typeof KEEP_KINDS)[number]
/** A reference: the kind, then the page's id and the unit's id on it (`claim:tax-agents/arithmetic`, `stack:model-migration`). */
const REF = new RegExp(`^(${KEEP_KINDS.join('|')}):[a-z0-9-]{1,120}(/[a-z0-9-]{1,120})?$`)
export const isRef = (ref: string): boolean => REF.test(ref)
export const refKind = (ref: string): KeepKind => ref.slice(0, ref.indexOf(':')) as KeepKind
/** More kept things or calls than a reader makes in years; and the most words one kept thing holds. */
export const MAX_KEPT = 500
export const MAX_KEPT_WORDS = 600

export const ANSWER_VALUES = [5, 4, 3, 1, 0] as const

export const emptyRead = (): ReaderRead => ({ v: 1, ideas: {}, me: { fields: [] } })

const SLUG = /^[a-z0-9-]{1,200}$/
const LINE = /^[A-Z]\d{1,2}$/
/** More changes than one brief's record could hold for years. */
const MAX_SEEN = 100_000

/** What storage holds, as a read: anything that is not one of ours (another version, a hand edit) reads as empty. */
export function parseRead(raw: string | null | undefined): ReaderRead {
  if (!raw) return emptyRead()
  let d: unknown
  try {
    d = JSON.parse(raw)
  } catch {
    return emptyRead()
  }
  if (!d || typeof d !== 'object' || (d as { v?: unknown }).v !== 1) return emptyRead()
  const src = d as { ideas?: unknown; me?: unknown; last?: unknown; nudged?: unknown; asks?: unknown; kept?: unknown; calls?: unknown; stories?: unknown }
  const out = emptyRead()
  if (src.ideas && typeof src.ideas === 'object') {
    for (const [slug, v] of Object.entries(src.ideas as Record<string, unknown>)) {
      if (!SLUG.test(slug) || !v || typeof v !== 'object') continue
      const i = v as { answers?: unknown; shortlist?: unknown; depth?: unknown; signer?: unknown; at?: unknown; seen?: unknown }
      const answers: Record<string, number> = {}
      if (i.answers && typeof i.answers === 'object') for (const [line, n] of Object.entries(i.answers as Record<string, unknown>)) if (LINE.test(line) && (ANSWER_VALUES as readonly unknown[]).includes(n)) answers[line] = n as number
      const idea: ReaderIdea = { answers, at: typeof i.at === 'number' && Number.isFinite(i.at) ? i.at : 0 }
      if (i.shortlist === true) idea.shortlist = true
      if (i.depth === 'hold' || i.depth === 'team' || i.depth === 'notyet') idea.depth = i.depth
      if (i.signer === 'am' || i.signer === 'with' || i.signer === 'neither') idea.signer = i.signer
      if (typeof i.seen === 'number' && Number.isInteger(i.seen) && i.seen > 0 && i.seen <= MAX_SEEN) idea.seen = i.seen
      if (ideaHolds(idea)) out.ideas[slug] = idea
    }
  }
  if (src.me && typeof src.me === 'object') {
    const m = src.me as { fields?: unknown; team?: unknown; done?: unknown; buyers?: unknown; builds?: unknown; from?: unknown }
    if (Array.isArray(m.fields)) out.me.fields = [...new Set(m.fields.filter((f): f is string => typeof f === 'string' && SLUG.test(f)))]
    if (m.team === 'solo' || m.team === 'team') out.me.team = m.team
    const done = haveFields(m.done, out.me.fields)
    if (done.length) out.me.done = done
    const buyers = haveFields(m.buyers, out.me.fields)
    if (buyers.length) out.me.buyers = buyers
    if ((READER_BUILDS as readonly unknown[]).includes(m.builds)) out.me.builds = m.builds as ReaderBuilds
    out.me = tidySaid(out.me, parseSaid(m.from))
    const name = typeof (src.me as { name?: unknown }).name === 'string' ? cleanWho((src.me as { name: string }).name, MAX_NAME) : ''
    const company = typeof (src.me as { company?: unknown }).company === 'string' ? cleanWho((src.me as { company: string }).company, MAX_COMPANY) : ''
    if (name) out.me.name = name
    if (company) out.me.company = company
  }
  if (typeof src.last === 'string' && SLUG.test(src.last)) out.last = src.last
  if (src.nudged === true) out.nudged = true
  if (src.asks && typeof src.asks === 'object' && !Array.isArray(src.asks)) {
    const asks = Object.entries(src.asks as Record<string, unknown>).filter((e): e is [string, number] => ASK_KEY.test(e[0]) && typeof e[1] === 'number' && Number.isFinite(e[1]) && e[1] >= 0).slice(0, MAX_ASKS)
    if (asks.length) out.asks = Object.fromEntries(asks)
  }
  const kept = parseKept(src.kept)
  if (kept) out.kept = kept
  const calls = parseCalls(src.calls)
  if (calls) out.calls = calls
  if (src.stories && typeof src.stories === 'object' && !Array.isArray(src.stories)) {
    const stories: Record<string, ReaderStory> = {}
    for (const [slug, v] of Object.entries(src.stories as Record<string, unknown>).slice(0, MAX_STORIES)) {
      const x = v as { at?: unknown; part?: unknown; done?: unknown } | null
      const at = when(x?.at)
      if (!SLUG.test(slug) || !x || at === null || typeof x.part !== 'string' || !PART.test(x.part)) continue
      const of = typeof (x as { of?: unknown }).of === 'number' && Number.isInteger((x as { of: number }).of) && (x as { of: number }).of >= 1 && (x as { of: number }).of <= MAX_PARTS ? (x as { of: number }).of : undefined
      stories[slug] = { at, part: x.part, done: Array.isArray(x.done) ? [...new Set(x.done.filter((p): p is string => typeof p === 'string' && PART.test(p)))].slice(0, MAX_PARTS) : [], ...(of ? { of } : {}) }
    }
    if (Object.keys(stories).length) out.stories = stories
  }
  return out
}

/** Where facts were said, as stored: only our keys and our pages. Pure. */
export function parseSaid(v: unknown): ReaderSaidOn {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  return Object.fromEntries(Object.entries(v as Record<string, unknown>).filter((e): e is [string, string] => SAID_KEY.test(e[0]) && typeof e[1] === 'string' && SAID_ON.test(e[1])).slice(0, 80))
}

/** The facts the reader holds, by the keys `from` uses. Pure. */
export const saidKeys = (me: ReaderRead['me']): string[] => [...me.fields.map((f) => `field:${f}`), ...(me.team ? ['team'] : []), ...(me.done?.length ? ['done'] : []), ...(me.buyers?.length ? ['buyers'] : []), ...(me.builds ? ['builds'] : [])]

/** What the reader brings, with `from` cut to the facts they still hold; no `from` at all when none is left. Pure. */
function tidySaid(me: ReaderRead['me'], from: ReaderSaidOn = me.from ?? {}): ReaderRead['me'] {
  const { from: _, ...rest } = me
  const keep = Object.fromEntries(saidKeys(rest).filter((k) => from[k]).map((k) => [k, from[k]]))
  return Object.keys(keep).length ? { ...rest, from: keep } : rest
}

/** A fact said on `on` (a brief or a Stack page): where it was said is noted when it is newly held. */
function said(me: ReaderRead['me'], key: string, on?: string): ReaderRead['me'] {
  const held = saidKeys(me).includes(key)
  const from = { ...me.from }
  if (held && on && SAID_ON.test(on)) from[key] = on
  return tidySaid(me, from)
}

const when = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null)

/** Kept things as stored: only references of ours, each with its day and at most MAX_KEPT_WORDS of words. Pure. */
export function parseKept(v: unknown): Record<string, ReaderKept> | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined
  const out: Record<string, ReaderKept> = {}
  for (const [ref, x] of Object.entries(v as Record<string, unknown>).slice(0, MAX_KEPT)) {
    if (!isRef(ref) || !x || typeof x !== 'object') continue
    const at = when((x as { at?: unknown }).at)
    if (at === null) continue
    const words = (x as { words?: unknown }).words
    out[ref] = typeof words === 'string' && words.trim() ? { at, words: words.trim().slice(0, MAX_KEPT_WORDS) } : { at }
  }
  return Object.keys(out).length ? out : undefined
}

/** Calls as stored: only on a claim's reference, only one of the four. Pure. */
export function parseCalls(v: unknown): Record<string, ReaderCalled> | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined
  const out: Record<string, ReaderCalled> = {}
  for (const [ref, x] of Object.entries(v as Record<string, unknown>).slice(0, MAX_KEPT)) {
    if (!isRef(ref) || refKind(ref) !== 'claim' || !x || typeof x !== 'object') continue
    const at = when((x as { at?: unknown }).at)
    const call = (x as { call?: unknown }).call
    if (at === null || !(READER_CALLS as readonly unknown[]).includes(call)) continue
    const was = (x as { was?: unknown }).was
    out[ref] = typeof was === 'string' && WAS.test(was) ? { call: call as ReaderCall, at, was } : { call: call as ReaderCall, at }
  }
  return Object.keys(out).length ? out : undefined
}

/** An ask's key: up to 120 since train D, where a claim on a brief names the brief (`check-<slug>-<claim>`). */
const ASK_KEY = /^[a-z0-9-]{1,120}$/
/** More asks than the site could offer for years. */
const MAX_ASKS = 200

/** More fields than the site could offer for years. */
const MAX_HAVE = 100

/**
 * "Did this work before" or "Know people who buy it" as stored: the fields it was said for. A read kept before
 * 2026-12-06 holds `true`, said on one brief and kept for every brief; it is read as said for the fields the reader
 * called their own, which is the most it can have meant, and for no field where they named none.
 */
export function haveFields(v: unknown, own: string[]): string[] {
  if (v === true) return [...own]
  if (!Array.isArray(v)) return []
  return [...new Set(v.filter((f): f is string => typeof f === 'string' && SLUG.test(f)))].slice(0, MAX_HAVE)
}

const ideaHolds = (i: ReaderIdea): boolean => Object.keys(i.answers).length > 0 || Boolean(i.shortlist) || Boolean(i.depth) || Boolean(i.signer)

/** One brief's entry changed, at `now`; an entry left with nothing in it is dropped. */
function onIdea(r: ReaderRead, slug: string, now: number, change: (i: ReaderIdea) => ReaderIdea): ReaderRead {
  const next = change({ ...(r.ideas[slug] ?? { answers: {}, at: now }), at: now })
  const ideas = { ...r.ideas }
  if (ideaHolds(next)) ideas[slug] = next
  else delete ideas[slug]
  return { ...r, ideas, last: slug }
}

/** The reader's answer on a line of a brief; the answer they already gave, given again, takes it back. */
export function setAnswer(r: ReaderRead, slug: string, line: string, value: number, now = Date.now()): ReaderRead {
  return onIdea(r, slug, now, (i) => {
    const answers = { ...i.answers }
    if (answers[line] === value) delete answers[line]
    else answers[line] = value
    return { ...i, answers }
  })
}

export const toggleShortlist = (r: ReaderRead, slug: string, now = Date.now()): ReaderRead => onIdea(r, slug, now, ({ shortlist, ...i }) => (shortlist ? i : { ...i, shortlist: true }))

export const setDepth = (r: ReaderRead, slug: string, depth: ReaderDepth, now = Date.now()): ReaderRead => onIdea(r, slug, now, ({ depth: was, ...i }) => (was === depth ? i : { ...i, depth }))

/** "Is this you?" on a field of work, said on the brief `slug`. */
export function toggleField(r: ReaderRead, field: string, slug?: string): ReaderRead {
  const fields = r.me.fields.includes(field) ? r.me.fields.filter((f) => f !== field) : [...r.me.fields, field]
  return { ...r, me: said({ ...r.me, fields }, `field:${field}`, slug && `idea:${slug}`), ...(slug ? { last: slug } : {}) }
}

export function setTeam(r: ReaderRead, team: ReaderTeam, slug?: string): ReaderRead {
  const { team: was, ...me } = r.me
  return { ...r, me: said(was === team ? me : { ...me, team }, 'team', slug && `idea:${slug}`), ...(slug ? { last: slug } : {}) }
}

/** What the reader builds with, said on `on` (`idea:<slug>` or `stack:<id>`); the same answer again takes it back. */
/** The most a name and a company name hold, as the forms take them. */
export const MAX_NAME = 100
export const MAX_COMPANY = 150
/** A name or company as typed: one line, trimmed, at most `max` characters. Pure. */
export const cleanWho = (s: string, max: number): string => s.replace(/\s+/g, ' ').trim().slice(0, max)

/** The reader's name and company, given on a form or on the account; an empty value takes it back. Pure. */
export function setWho(r: ReaderRead, who: { name?: string; company?: string }): ReaderRead {
  const me = { ...r.me }
  for (const [k, max] of [['name', MAX_NAME], ['company', MAX_COMPANY]] as const) {
    if (who[k] === undefined) continue
    const v = cleanWho(who[k]!, max)
    if (v) me[k] = v
    else delete me[k]
  }
  return { ...r, me }
}

export function setBuilds(r: ReaderRead, builds: ReaderBuilds, on?: string): ReaderRead {
  const { builds: was, ...me } = r.me
  return { ...r, me: said(was === builds ? me : { ...me, builds }, 'builds', on) }
}

/**
 * Take one fact back, from the account's What we hold about you: a field, how they would run it, what they did or
 * whom they know (for every field it was said for), or what they build with. Pure.
 */
export function dropFact(r: ReaderRead, key: string): ReaderRead {
  if (key === 'name' || key === 'company') {
    const { [key]: _, ...rest } = r.me
    return { ...r, me: rest }
  }
  const { team, done, buyers, builds, ...me } = r.me
  const next: ReaderRead['me'] = key.startsWith('field:')
    ? { ...r.me, fields: r.me.fields.filter((f) => `field:${f}` !== key) }
    : { ...me, ...(team && key !== 'team' ? { team } : {}), ...(done && key !== 'done' ? { done } : {}), ...(buyers && key !== 'buyers' ? { buyers } : {}), ...(builds && key !== 'builds' ? { builds } : {}) }
  return { ...r, me: tidySaid(next) }
}

/** Whether the reader said it for any of these fields (a brief's own). */
export const hasHave = (r: ReaderRead, what: 'done' | 'buyers', fields: string[]): boolean => fields.some((f) => r.me[what]?.includes(f))

/**
 * "Did this work before" or "Know people who buy it", said on a brief. It holds for the brief's fields the reader
 * called their own, or for all of the brief's fields where they named none of them. Said again, it is taken back for
 * every field of the brief.
 */
export function toggleHave(r: ReaderRead, what: 'done' | 'buyers', fields: string[], slug?: string): ReaderRead {
  const { [what]: was = [], ...me } = r.me
  const own = fields.filter((f) => r.me.fields.includes(f))
  const next = hasHave(r, what, fields) ? was.filter((f) => !fields.includes(f)) : [...new Set([...was, ...(own.length ? own : fields)])]
  return { ...r, me: said(next.length ? { ...me, [what]: next } : me, what, slug && `idea:${slug}`), ...(slug ? { last: slug } : {}) }
}

export const setSigner = (r: ReaderRead, slug: string, signer: ReaderSigner, now = Date.now()): ReaderRead => onIdea(r, slug, now, ({ signer: was, ...i }) => (was === signer ? i : { ...i, signer }))

/**
 * The reader opened a brief they hold a read on, and the record of changes held `count` entries for it: what changed
 * since they looked is whatever comes after. When they last did something, and where they last were, stay as they are.
 */
export function markSeen(r: ReaderRead, slug: string, count: number): ReaderRead {
  const i = r.ideas[slug]
  if (!i || !Number.isInteger(count) || count > MAX_SEEN || count <= (i.seen ?? 0)) return r
  return { ...r, ideas: { ...r.ideas, [slug]: { ...i, seen: count } } }
}

export const dismissNudge = (r: ReaderRead): ReaderRead => ({ ...r, nudged: true })

/** The reader asked the lab for something from this browser; the first time they asked is the one kept. */
export const noteAsk = (r: ReaderRead, key: string, now = Date.now()): ReaderRead => (!ASK_KEY.test(key) || r.asks?.[key] !== undefined ? r : { ...r, asks: { ...r.asks, [key]: now } })

/** Keep a thing, or let it go when it is already kept. `words` are the thing's words as they stand today. */
export function toggleKept(r: ReaderRead, ref: string, words?: string, now = Date.now()): ReaderRead {
  if (!isRef(ref)) return r
  const { [ref]: was, ...rest } = r.kept ?? {}
  if (was) {
    const { kept: _, ...without } = r
    return Object.keys(rest).length ? { ...r, kept: rest } : without
  }
  if (Object.keys(rest).length >= MAX_KEPT) return r
  const w = words?.trim().slice(0, MAX_KEPT_WORDS)
  return { ...r, kept: { ...rest, [ref]: w ? { at: now, words: w } : { at: now } } }
}

/** The reader's call on a claim; the call they already made, made again, takes it back. */
export function setCall(r: ReaderRead, ref: string, call: ReaderCall, now = Date.now(), ours?: string): ReaderRead {
  if (!isRef(ref) || refKind(ref) !== 'claim') return r
  const { [ref]: was, ...rest } = r.calls ?? {}
  if (was?.call === call) {
    const { calls: _, ...without } = r
    return Object.keys(rest).length ? { ...r, calls: rest } : without
  }
  if (!was && Object.keys(rest).length >= MAX_KEPT) return r
  return { ...r, calls: { ...rest, [ref]: ours && WAS.test(ours) ? { call, at: now, was: ours } : { call, at: now } } }
}

/**
 * The reader is in `part` of a story, and has read `done` to its end if given. Nothing changes when both are already
 * so, which keeps a scroll from writing the file again and again.
 */
export function markStory(r: ReaderRead, slug: string, part: string, done?: string, now = Date.now(), of?: number): ReaderRead {
  if (!SLUG.test(slug) || !PART.test(part)) return r
  const was = r.stories?.[slug]
  const add = done && PART.test(done) && !was?.done.includes(done) && (was?.done.length ?? 0) < MAX_PARTS ? done : null
  const parts = of && Number.isInteger(of) && of >= 1 && of <= MAX_PARTS ? of : was?.of
  if (was && was.part === part && !add && parts === was.of) return r
  if (!was && Object.keys(r.stories ?? {}).length >= MAX_STORIES) return r
  return { ...r, stories: { ...r.stories, [slug]: { at: now, part, done: add ? [...(was?.done ?? []), add] : (was?.done ?? []), ...(parts ? { of: parts } : {}) } } }
}

/** A story read to its end: every part read through, where the story's parts are known. Pure. */
export const storyFinished = (s: ReaderStory): boolean => Boolean(s.of && s.done.length >= s.of)

/** Two browsers' places in the stories, the newer of the two for each story. Pure. */
export function mergeStories(a?: Record<string, ReaderStory>, b?: Record<string, ReaderStory>): Record<string, ReaderStory> | undefined {
  const out: Record<string, ReaderStory> = { ...a }
  for (const [slug, s] of Object.entries(b ?? {})) {
    const was = out[slug]
    // The newer place wins; the parts read through are every part either browser read.
    const newer = !was || s.at >= was.at ? s : was
    const of = newer.of ?? (newer === s ? was?.of : s.of)
    out[slug] = !was ? s : { ...newer, done: [...new Set([...was.done, ...s.done])].slice(0, MAX_PARTS), ...(of ? { of } : {}) }
  }
  return Object.keys(out).length ? out : undefined
}

/** The stories a reader has been in, the one they were in last first. */
export const readStories = (r: ReaderRead): ({ slug: string } & ReaderStory)[] => Object.entries(r.stories ?? {}).map(([slug, s]) => ({ slug, ...s })).sort((a, b) => b.at - a.at || a.slug.localeCompare(b.slug))

/** What the reader kept, newest first. */
export const readKept = (r: ReaderRead): ({ ref: string } & ReaderKept)[] => Object.entries(r.kept ?? {}).map(([ref, k]) => ({ ref, ...k })).sort((a, b) => b.at - a.at || a.ref.localeCompare(b.ref))

/** The calls the reader made, newest first. */
export const readCalls = (r: ReaderRead): ({ ref: string } & ReaderCalled)[] => Object.entries(r.calls ?? {}).map(([ref, c]) => ({ ref, ...c })).sort((a, b) => b.at - a.at || a.ref.localeCompare(b.ref))

/** The asks made from this browser, oldest first. */
export const readAsks = (r: ReaderRead): { key: string; at: number }[] => Object.entries(r.asks ?? {}).map(([key, at]) => ({ key, at })).sort((a, b) => a.at - b.at || a.key.localeCompare(b.key))

export interface ReaderCounts {
  /** Answers given, "I don't know yet" included: it is an answer. */
  answers: number
  /** Briefs with at least one answer. */
  answered: number
  /** Facts the reader gave about themselves. */
  facts: number
  shortlist: number
  /** Things kept, and calls made on claims. */
  kept: number
  calls: number
}

/** What the reader did, counted. Never pages read: only answers, facts about themselves and the shortlist. */
export function readCounts(r: ReaderRead): ReaderCounts {
  const ideas = Object.values(r.ideas)
  const per = ideas.map((i) => Object.keys(i.answers).length)
  return {
    answers: per.reduce((a, n) => a + n, 0),
    answered: per.filter((n) => n > 0).length,
    facts: r.me.fields.length + (r.me.team ? 1 : 0) + (r.me.done?.length ? 1 : 0) + (r.me.buyers?.length ? 1 : 0) + (r.me.builds ? 1 : 0) + ideas.filter((i) => i.depth).length + ideas.filter((i) => i.signer).length,
    shortlist: ideas.filter((i) => i.shortlist).length,
    kept: Object.keys(r.kept ?? {}).length,
    calls: Object.keys(r.calls ?? {}).length,
  }
}

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`

/** The header's words for a read, or nothing when the reader has done nothing yet. It never says "saved". */
export function readLabel(c: ReaderCounts): string | null {
  if (c.answers) return `${plural(c.answers, 'answer')} on ${plural(c.answered, 'idea')}`
  if (c.facts) return plural(c.facts, 'fact about you', 'facts about you')
  if (c.shortlist) return `${plural(c.shortlist, 'idea')} on your shortlist`
  if (c.calls) return `${plural(c.calls, 'call')} of your own`
  if (c.kept) return `${plural(c.kept, 'thing')} kept`
  return null
}

/** The briefs a reader answered on or shortlisted, the one they touched last first. */
export const readIdeas = (r: ReaderRead): { slug: string; answers: number; shortlist: boolean }[] =>
  Object.entries(r.ideas)
    .sort((a, b) => b[1].at - a[1].at)
    .map(([slug, i]) => ({ slug, answers: Object.keys(i.answers).length, shortlist: Boolean(i.shortlist) }))

/** What the page knows about a brief, for the header's list: lab-kit cannot read the research data. */
export interface ReaderIdeaInfo {
  name: string
  href: string
  /** A small picture for the row (the brief's person). */
  img?: string
  /** How many questions a brief asks. */
  questions: number
}

export interface ReaderSite {
  idea: (slug: string) => ReaderIdeaInfo | undefined
  /** The Ideas page filtered to the reader's own ideas. */
  yours: string
}

let site: ReaderSite | null = null
/** Set by the research data when it loads (@stackassay/tracks), as the menus are. */
export function registerReaderSite(s: ReaderSite): void {
  site = s
}
export const readerSite = (): ReaderSite | null => site

/** A lab story by its slug, for the header's "go on from where you stopped": set by the pages, which know the stories. */
let storyOf: ((slug: string) => { title: string; href: string } | undefined) | null = null
export function registerReaderStory(f: (slug: string) => { title: string; href: string } | undefined): void {
  storyOf = f
}
export const readerStory = (slug: string): { title: string; href: string } | undefined => storyOf?.(slug)

/** The read for the life of this page, used only where the browser's storage is off or full. */
let held: ReaderRead | null = null

/** The read this browser holds now. */
export function loadRead(): ReaderRead {
  if (held) return held
  try {
    return parseRead(localStorage.getItem(READER_KEY))
  } catch {
    return emptyRead()
  }
}
const load = loadRead

/** Write the read and tell this page. Where storage is off or full, the read lasts as long as the page does. */
export function storeRead(next: ReaderRead): void {
  try {
    localStorage.setItem(READER_KEY, JSON.stringify(next))
  } catch {
    held = next
  }
  window.dispatchEvent(new Event(READER_EVENT))
}

/** Remove the read from this browser, and with it the note of which account copy it held. */
export function clearRead(): void {
  try {
    localStorage.removeItem(READER_KEY)
    localStorage.removeItem(READER_REV_KEY)
    localStorage.removeItem(READER_OWNER_KEY)
    localStorage.removeItem(READER_SENT_KEY)
  } catch {
    // Nothing was stored, so there is nothing to remove.
  }
  held = null
  window.dispatchEvent(new Event(READER_EVENT))
}

/**
 * The read in this browser, and a way to change it. Empty on the server and on the first paint, so a built page and
 * its first render agree; it follows changes made here and in other tabs. Clearing removes the key.
 */
export function useReaderRead(): { read: ReaderRead; change: (fn: (r: ReaderRead) => ReaderRead) => void; clear: () => void } {
  const [read, setRead] = useState<ReaderRead>(emptyRead)
  useEffect(() => {
    const sync = () => setRead(load())
    sync()
    window.addEventListener(READER_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(READER_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  const change = useCallback((fn: (r: ReaderRead) => ReaderRead) => {
    // Read again before writing, so a change in another tab is not written over.
    // A change that changes nothing (the same file handed back) writes nothing and wakes no page.
    const was = load()
    const next = fn(was)
    if (next !== was) storeRead(next)
  }, [])
  const clear = useCallback(clearRead, [])
  return { read, change, clear }
}
