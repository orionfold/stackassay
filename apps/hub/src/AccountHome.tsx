import { dropFact, MAX_COMPANY, MAX_NAME, saidKeys, setWho, track, useReaderRead, type ReaderRead } from '@stackassay/lab-kit'
import { callChanges, claimOf, hubUrl, keptChanged, keptInfo } from '@stackassay/pages'
import { askStandingWord, fieldName, IDEA_PARTS, ideaBySlug, unseenChanges, type Idea, type IdeaPart, type PartStatus, type ServedChange } from '@stackassay/tracks'
import { useEffect, useMemo, useState } from 'react'
import type { YourAsk } from './AccountAsks'
import { link, primary } from './ui'

/**
 * The account as a home (the reader's file, train C; proposal docs/explorations/reader-journey-and-account.md in the
 * business OS). Three pieces of it live here: Since you were last here, one feed of what changed on what the reader
 * holds; Your machine, the parts their shortlist needs drawn once with where each stands and what covers the ready
 * ones; and What we hold about you, every fact with where it was said, each one removable. Everything is read from
 * the reader's own file and the site's own data. The account never claims to know what is installed on a machine.
 */

/** One place for the words, so a test and the prose check read what ships. */
export const HOME_COPY = {
  since: 'Since you were last here',
  sinceNone: 'Nothing you hold has changed since you were last here.',
  sinceKey: 'A brief on your shortlist, a claim you kept or called, and a part you asked for show here when they change.',
  brief: (shortlist: boolean) => (shortlist ? ' changed. It is on your shortlist.' : ' changed. You hold a read on it.'),
  briefCta: 'See what changed',
  call: ' holds a claim you called.',
  callCta: 'Your calls',
  kept: ' now reads differently from the words you kept.',
  keptCta: 'Kept',
  ask: (part: boolean, out: boolean, word: string) => `, ${part ? 'a part you asked for' : 'something you asked for'}, ${out ? 'is out' : `stands at ${word.toLowerCase()}`}.`,
  askCta: 'Your asks',
  undated: 'Now',

  machine: 'Your machine',
  machineLede: (parts: number, ready: number, briefs: number, shortlist: boolean) =>
    `The ${parts} parts ${shortlist ? (briefs === 1 ? 'your shortlisted idea needs' : `your ${briefs} shortlisted ideas need`) : briefs === 1 ? 'your idea needs' : `your ${briefs} ideas need`}. ${ready === 0 ? 'None is ready today yet.' : ready === 1 ? 'One is ready today.' : `${ready} are ready today.`}`,
  machineNone: 'Shortlist an idea, or answer a question on one, and the parts it needs are drawn here with where each stands.',
  machineNoneCta: 'Browse the ideas',
  needs: (n: number, of: number) => (of > 1 ? `${n} of ${of} ideas` : ''),
  asked: 'Asked',
  want: 'Tell us you want it',
  stackFree: 'Free and open source.',
  stackCta: 'See the Stack',
  free: (name: string) => `${name} is free on the site.`,
  platform: 'Assay Platform covers the tests and the sign-off, and runs every Stack.',
  platformCta: 'See details',

  hold: 'What we hold about you',
  about: {
    title: 'Tell us more about you',
    lede: 'Your name and company, given once. The forms on the site take them from here and do not ask again. Clear one and save to take it back.',
    name: 'Your name',
    company: 'Company',
    save: 'Save',
    saved: 'Saved with your account.',
    cardBody: 'Give your name and company once, and no form on the site asks for them again.',
    cardAction: 'Tell us',
  },
  holdLede: 'Every fact you gave us about yourself, with where you gave it. Remove one and it is gone from your account and this browser.',
  holdNone: 'You have not told us anything about yourself. “Is this you?” on a brief and “What do you build with?” on a brief or a Stack page ask, and what you say shows here.',
  holdAlso: 'Your answers, your shortlist, what you kept, your calls and your asks are in their own views. Download my read and Delete my read are under Your ideas.',
  remove: 'Remove',
  saidOnIdea: (name: string) => `You said it on the brief ${name}`,
  saidOnStack: (name: string) => `You said it on the ${name} Stack page`,
  saidBefore: 'Said before we noted where',
  facts: {
    field: 'Your field',
    team: 'How you would run it',
    done: 'Did this work before',
    buyers: 'Know people who buy it',
    builds: 'What you build with',
    depth: 'The standing the work needs',
    signer: 'Who signs the result',
  },
  team: { solo: 'Alone, with AI agents', team: 'With a small team' },
  builds: { self: 'Builds with Claude Code or Codex', with: 'Works with someone who builds', notyet: 'Does not build yet' },
  depth: { hold: 'Holds it', team: 'Someone on the team holds it', notyet: 'Not yet' },
  signer: { am: 'Can sign it', with: 'Works with someone who can', neither: 'Neither' },
  perBrief: (name: string) => `On the brief ${name}`,
}
const C = HOME_COPY
const h2 = 'font-display text-[1.75rem] font-medium text-ink'

/* ---------- Since you were last here ---------- */

export interface SinceItem {
  key: string
  /** The day it happened, YYYY-MM-DD; null where the site does not date it. */
  day: string | null
  bold: string
  words: string
  href: string
  action: string
}

/** What this browser saw on the account's last visit: when, and each ask's standing word then. */
export interface AccountSeen {
  at: number
  asks: Record<string, string>
}
const SEEN_KEY = 'stackassay:account:seen'
/** A visit: loads within this time of the last one are the same visit, so a reload does not empty the feed. */
const VISIT_MS = 6 * 3_600_000
/** With no visit on file, dated things this recent are shown. */
const FIRST_DAYS = 30

const isoDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10)

/**
 * The feed, newest first: briefs with changes the reader has not opened, called claims whose ours moved since the
 * last visit, kept things whose words changed, and asks whose standing moved since the last visit. Pure.
 */
export function sinceItems(o: {
  read: ReaderRead
  record: ServedChange[] | null
  asks: YourAsk[] | null
  seen: AccountSeen | null
  now: number
}): SinceItem[] {
  const after = o.seen ? isoDay(o.seen.at) : isoDay(o.now - FIRST_DAYS * 86_400_000)
  const out: SinceItem[] = []
  if (o.record)
    for (const [slug, i] of Object.entries(o.read.ideas)) {
      const b = ideaBySlug(slug)
      const unseen = b ? unseenChanges(o.record, slug, { at: i.at, seen: i.seen }) : []
      if (b && unseen.length) out.push({ key: `idea:${slug}`, day: unseen.map((c) => c.date).sort().at(-1) ?? null, bold: b.name, words: C.brief(Boolean(i.shortlist)), href: '#ideas', action: C.briefCta })
    }
  for (const [ref, c] of Object.entries(o.read.calls ?? {})) {
    const at = claimOf(ref)
    const lines = at ? callChanges(c, at.signal, at.claim) : []
    if (at && lines.length && at.signal.updated > after) out.push({ key: `call:${ref}`, day: at.signal.updated, bold: at.signal.title, words: `${C.call} ${lines.join(' ')}`, href: '#calls', action: C.callCta })
  }
  for (const [ref, k] of Object.entries(o.read.kept ?? {})) {
    const info = keptInfo(ref)
    if (info && keptChanged(k, info)) out.push({ key: `kept:${ref}`, day: null, bold: info.page, words: C.kept, href: '#kept', action: C.keptCta })
  }
  for (const a of o.asks ?? []) {
    const word = askStandingWord(a.ask)
    const was = o.seen?.asks[a.ask.key]
    // A move since the last visit; with no visit on file, any ask the lab has taken up or answered.
    if (a.ask.standing !== 'open' && (was === undefined ? !o.seen : was !== word)) out.push({ key: `ask:${a.ask.key}`, day: null, bold: a.ask.onBriefs ?? a.ask.name, words: C.ask(a.ask.kind === 'part', a.ask.standing === 'out', word), href: '#asks', action: C.askCta })
  }
  return out.sort((a, b) => (b.day ?? '9999').localeCompare(a.day ?? '9999') || a.key.localeCompare(b.key))
}

/** The visit to measure from, and the snapshot this visit leaves for the next. A reload within a visit keeps the same reference. Pure. */
export function nextSeen(stored: (AccountSeen & { ref?: AccountSeen | null }) | null, asks: Record<string, string>, now: number): { ref: AccountSeen | null; store: AccountSeen & { ref: AccountSeen | null } } {
  const sameVisit = stored && now - stored.at < VISIT_MS
  const ref = sameVisit ? (stored.ref ?? null) : stored ? { at: stored.at, asks: stored.asks } : null
  return { ref, store: { at: now, asks, ref } }
}

function readSeen(): (AccountSeen & { ref?: AccountSeen | null }) | null {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? 'null')
    return v && typeof v.at === 'number' && v.asks && typeof v.asks === 'object' ? v : null
  } catch {
    return null
  }
}

/** The last visit, read once; this visit's snapshot is written once the asks have loaded. It stays in this browser. */
function useLastVisit(asks: YourAsk[] | null): AccountSeen | null | undefined {
  const [ref, setRef] = useState<AccountSeen | null | undefined>(undefined)
  useEffect(() => {
    if (asks === null || ref !== undefined) return
    const now = Date.now()
    const next = nextSeen(readSeen(), Object.fromEntries(asks.map((a) => [a.ask.key, askStandingWord(a.ask)])), now)
    setRef(next.ref)
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(next.store))
    } catch {
      /* A browser that keeps nothing shows the first-visit feed each time. */
    }
  }, [asks, ref])
  return ref
}

const longDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })

/** Whether the reader holds anything the feed watches. Pure. */
export const watchesAnything = (read: ReaderRead, asks: number): boolean =>
  Object.keys(read.ideas).length + Object.keys(read.kept ?? {}).length + Object.keys(read.calls ?? {}).length + asks > 0

export function SinceCard({ record, asks }: { record: ServedChange[] | null; asks: YourAsk[] | null }) {
  const { read } = useReaderRead()
  const seen = useLastVisit(asks)
  const items = useMemo(() => (seen === undefined ? null : sinceItems({ read, record, asks, seen, now: Date.now() })), [read, record, asks, seen])
  return (
    <section aria-labelledby="since-title" className="rounded-md border border-line bg-surface px-5 py-5 lg:col-span-6">
      <h3 id="since-title" className="text-[18px] font-semibold text-ink">
        {C.since}
      </h3>
      {items === null ? null : items.length ? (
        <ul className="mt-3 divide-y divide-line border-t border-line">
          {items.map((it) => (
            <li key={it.key} className="grid gap-x-5 gap-y-1 py-2.5 text-[15.5px] sm:grid-cols-[7.5rem_minmax(0,1fr)_auto] sm:items-baseline">
              <span className="text-[14px] text-ink-3">{it.day ? longDay(it.day) : C.undated}</span>
              <span className="text-ink-2">
                <span className="font-medium text-ink">{it.bold}</span>
                {it.words}
              </span>
              <a className={`${link} text-[15px] whitespace-nowrap`} href={it.href} onClick={() => track('select_content', { content_type: 'account_since', item_id: it.key.split(':')[0], from: 'account' })}>
                {it.action}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[16px] text-ink-2">{C.sinceNone}</p>
      )}
      <p className="mt-3 text-[14.5px] text-ink-3">{C.sinceKey}</p>
    </section>
  )
}

/* ---------- Your machine ---------- */

export interface MachinePart extends IdeaPart {
  id: string
  /** How many of the reader's ideas need it. */
  need: number
  asked: boolean
}

const RANK: Record<PartStatus, number> = { live: 0, built: 1, track: 2, candidate: 3, missing: 4, yours: 5, outside: 6 }

/** The ideas Your machine is drawn for: the shortlist, or every idea the reader holds a read on when none is shortlisted. Pure. */
export function machineIdeas(read: ReaderRead): { ideas: Idea[]; shortlist: boolean } {
  const all = Object.entries(read.ideas).flatMap(([slug, i]) => {
    const b = ideaBySlug(slug)
    return b ? [{ b, short: Boolean(i.shortlist) }] : []
  })
  const short = all.filter((x) => x.short)
  return short.length ? { ideas: short.map((x) => x.b), shortlist: true } : { ideas: all.map((x) => x.b), shortlist: false }
}

/** The parts the ideas need, each once, ready first and the most needed first within a standing. Pure. */
export function yourMachine(ideas: Idea[], asked: Set<string>): MachinePart[] {
  const need = new Map<string, number>()
  for (const b of ideas) for (const p of b.parts) need.set(p, (need.get(p) ?? 0) + 1)
  return [...need.entries()]
    .flatMap(([id, n]) => (IDEA_PARTS[id] ? [{ id, ...IDEA_PARTS[id], need: n, asked: asked.has(`part-${id}`) }] : []))
    .sort((a, b) => RANK[a.status] - RANK[b.status] || b.need - a.need || a.name.localeCompare(b.name))
}

/** What covers the ready parts: a Stack each, Platform for the tests and the sign-off, and what is on the site. Pure. */
export function machineCovers(parts: MachinePart[]): { stacks: { id: string; name: string; parts: string[] }[]; platform: boolean; free: string[] } {
  const stacks = new Map<string, { id: string; name: string; parts: string[] }>()
  let platform = false
  const free: string[] = []
  for (const p of parts) {
    if (p.status !== 'live') continue
    const stack = p.path?.match(/^stacks\/([a-z0-9-]+)\/$/)?.[1]
    if (stack) {
      const s = stacks.get(stack) ?? { id: stack, name: p.from, parts: [] }
      s.parts.push(p.name.charAt(0).toLowerCase() + p.name.slice(1))
      stacks.set(stack, s)
    } else if (p.path === 'signal/') free.push(p.from)
    else platform = true
  }
  return { stacks: [...stacks.values()], platform, free }
}

const TONE: Record<PartStatus, string> = { live: 'border-ai/40 bg-ai/5', built: 'border-you/40 bg-you/5', track: 'border-you/40 bg-you/5', candidate: 'border-warn/40 bg-warn/5', missing: 'border-line bg-surface', yours: 'border-line bg-surface', outside: 'border-line bg-surface' }
const WORD_TONE: Record<PartStatus, string> = { live: 'text-ai', built: 'text-you', track: 'text-you', candidate: 'text-warn', missing: 'text-ink-3', yours: 'text-ink-3', outside: 'text-ink-3' }

const and = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

export function MachineCard({ asked }: { asked: Set<string> }) {
  const { read } = useReaderRead()
  const { ideas, shortlist } = machineIdeas(read)
  const parts = yourMachine(ideas, asked)
  const covers = machineCovers(parts)
  const ready = parts.filter((p) => p.status === 'live').length
  // Only the parts a reader could act on: what is theirs to bring or outside software is said on the brief.
  const shown = parts.filter((p) => p.status !== 'yours' && p.status !== 'outside')
  return (
    <section aria-labelledby="machine-title" className="rounded-md border border-line bg-surface px-5 py-5 lg:col-span-6">
      <h3 id="machine-title" className="text-[18px] font-semibold text-ink">
        {C.machine}
      </h3>
      {ideas.length ? (
        <>
          <p className="mt-1 text-[15.5px] text-ink-2">{C.machineLede(shown.length, ready, ideas.length, shortlist)}</p>
          <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {shown.map((p) => (
              <li key={p.id} className={`rounded-md border px-3 py-2.5 ${TONE[p.status]}`}>
                <p className="text-[15px] leading-snug font-semibold text-ink">{p.name}</p>
                <p className={`mt-1 text-[14px] font-semibold ${WORD_TONE[p.status]}`}>{p.word}</p>
                <p className="text-[14px] text-ink-2">
                  {p.path ? (
                    <a className={link} href={hubUrl(p.path)}>
                      {p.from}
                    </a>
                  ) : (
                    C.needs(p.need, ideas.length) || p.from
                  )}
                </p>
                {(p.asked || p.status === 'candidate' || p.status === 'missing') && (
                  <p className="mt-1.5 text-[14px]">
                    {p.asked ? (
                      <span className="rounded-full bg-you px-2 py-0.5 font-medium text-white">{C.asked}</span>
                    ) : (
                      <a className={link} href={hubUrl(`ideas/${ideas.find((b) => b.parts.includes(p.id))!.slug}/#parts`)} onClick={() => track('select_content', { content_type: 'account_machine_want', item_id: p.id, from: 'account' })}>
                        {C.want}
                      </a>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
          {ready > 0 && (
            <ul className="mt-4 divide-y divide-line border-t border-line text-[15.5px]">
              {covers.stacks.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
                  <span className="text-ink-2">
                    <span className="font-medium text-ink">{s.name}</span> covers {and(s.parts)}. {C.stackFree}
                  </span>
                  <a className={link} href={hubUrl(`stacks/${s.id}/`)}>
                    {C.stackCta}
                  </a>
                </li>
              ))}
              {covers.platform && (
                <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
                  <span className="text-ink-2">{C.platform}</span>
                  <a className={link} href={hubUrl('platform/')}>
                    {C.platformCta}
                  </a>
                </li>
              )}
              {covers.free.map((f) => (
                <li key={f} className="py-2.5 text-ink-2">
                  {C.free(f)}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <p className="mt-1 text-[15.5px] text-ink-2">
          {C.machineNone}{' '}
          <a className={link} href={hubUrl('ideas/')}>
            {C.machineNoneCta}
          </a>
        </p>
      )}
    </section>
  )
}

/* ---------- What we hold about you ---------- */

export interface HeldFact {
  /** The fact's key for `dropFact`, or `idea:<slug>/depth` for one said per brief. */
  key: string
  what: string
  value: string
  from: string
}

const saidOn = (on: string | undefined): string => {
  if (!on) return C.saidBefore
  const [kind, id] = on.split(':')
  if (kind === 'idea') return C.saidOnIdea(ideaBySlug(id)?.name ?? id)
  return C.saidOnStack(id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()).toLowerCase())
}

/** Every fact the reader gave about themselves, with where they gave it: the five that hold on every brief, then those said on one brief. Pure. */
export function heldFacts(read: ReaderRead): HeldFact[] {
  const me = read.me
  const from = me.from ?? {}
  const fields = (fs: string[]) => fs.map(fieldName).join(' and ')
  const out: HeldFact[] = []
  for (const k of saidKeys(me)) {
    if (k.startsWith('field:')) out.push({ key: k, what: C.facts.field, value: fieldName(k.slice(6)), from: saidOn(from[k]) })
    else if (k === 'team') out.push({ key: k, what: C.facts.team, value: C.team[me.team!], from: saidOn(from[k]) })
    else if (k === 'done') out.push({ key: k, what: C.facts.done, value: fields(me.done!), from: saidOn(from[k]) })
    else if (k === 'buyers') out.push({ key: k, what: C.facts.buyers, value: fields(me.buyers!), from: saidOn(from[k]) })
    else if (k === 'builds') out.push({ key: k, what: C.facts.builds, value: C.builds[me.builds!], from: saidOn(from[k]) })
  }
  for (const [slug, i] of Object.entries(read.ideas)) {
    const name = ideaBySlug(slug)?.name ?? slug
    if (i.depth) out.push({ key: `idea:${slug}/depth`, what: C.facts.depth, value: C.depth[i.depth], from: C.perBrief(name) })
    if (i.signer) out.push({ key: `idea:${slug}/signer`, what: C.facts.signer, value: C.signer[i.signer], from: C.perBrief(name) })
  }
  return out
}

/** Take one fact back: a fact that holds on every brief, or one said on a single brief. Pure. */
export function removeFact(read: ReaderRead, key: string): ReaderRead {
  const m = key.match(/^idea:([a-z0-9-]+)\/(depth|signer)$/)
  if (!m) return dropFact(read, key)
  const i = read.ideas[m[1]]
  if (!i) return read
  const rest = { ...i }
  delete rest[m[2] as 'depth' | 'signer']
  const ideas = { ...read.ideas }
  if (Object.keys(rest.answers).length || rest.shortlist || rest.depth || rest.signer) ideas[m[1]] = rest
  else delete ideas[m[1]]
  return { ...read, ideas }
}

/** Tell us more about you (founder, 2026-12-08): name and company, kept with the saved read, asked once. */
export function AboutYou() {
  const { read, change } = useReaderRead()
  const [name, setName] = useState(read.me.name ?? '')
  const [company, setCompany] = useState(read.me.company ?? '')
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    setName(read.me.name ?? '')
    setCompany(read.me.company ?? '')
  }, [read.me.name, read.me.company])
  const field = 'mt-1 w-full rounded border border-line bg-bg px-3 py-2 text-[16px] text-ink'
  const label = 'block text-[15px] font-medium text-ink'
  return (
    <section aria-labelledby="about-title" id="about" className="scroll-mt-28">
      <h2 id="about-title" className={h2}>
        {C.about.title}
      </h2>
      <p className="mt-3 max-w-3xl text-[16px] text-ink-2">{C.about.lede}</p>
      <form
        className="mt-5 grid max-w-3xl gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          change((r) => setWho(r, { name, company }))
          setSaved(true)
          track('select_content', { content_type: 'account_about_saved', item_id: [name.trim() && 'name', company.trim() && 'company'].filter(Boolean).join('+') || 'none', from: 'account' })
        }}
      >
        <div>
          <label htmlFor="about-name" className={label}>
            {C.about.name}
          </label>
          <input id="about-name" autoComplete="name" maxLength={MAX_NAME} className={field} value={name} onChange={(e) => (setName(e.target.value), setSaved(false))} />
        </div>
        <div>
          <label htmlFor="about-company" className={label}>
            {C.about.company}
          </label>
          <input id="about-company" autoComplete="organization" maxLength={MAX_COMPANY} className={field} value={company} onChange={(e) => (setCompany(e.target.value), setSaved(false))} />
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" className={primary}>
            {C.about.save}
          </button>
          {saved && (
            <p role="status" className="text-[15px] text-ai">
              {C.about.saved}
            </p>
          )}
        </div>
      </form>
    </section>
  )
}

export function WhatWeHold() {
  const { read, change } = useReaderRead()
  const facts = heldFacts(read)
  return (
    <section aria-labelledby="hold-title">
      <h2 id="hold-title" className={h2}>
        {C.hold}
      </h2>
      <p className="mt-3 max-w-3xl text-[16px] text-ink-2">{facts.length ? C.holdLede : C.holdNone}</p>
      {facts.length > 0 && (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {facts.map((f) => (
            <li key={f.key} className="grid gap-x-6 gap-y-1 py-3 text-[16px] sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] sm:items-baseline">
              <span className="text-ink-2">{f.what}</span>
              <span>
                <span className="font-medium text-ink">{f.value}</span>
                <span className="block text-[14.5px] text-ink-3">{f.from}</span>
              </span>
              <button
                type="button"
                className={`${link} justify-self-start text-[15px]`}
                onClick={() => {
                  change((r) => removeFact(r, f.key))
                  track('select_content', { content_type: 'account_fact_removed', item_id: f.key.startsWith('idea:') ? f.key.split('/')[1] : f.key.split(':')[0], from: 'account' })
                }}
              >
                {C.remove}
                <span className="sr-only">
                  {' '}
                  {f.what}, {f.value}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-5 max-w-3xl text-[15px] text-ink-2">
        {C.holdAlso}{' '}
        <a className={link} href="#ideas">
          Your ideas
        </a>
      </p>
    </section>
  )
}
