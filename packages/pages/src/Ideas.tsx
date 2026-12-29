import { ActionLink, contactEndpoint, useChipsThatFit, ListAsk, NotifyForm, readIdeas, sendInquiry, signupEnabled, track as fire, useKnownWho, useReaderRead, WhoFields, type Inquiry, type Interest, type ReaderRead } from '@stackassay/lab-kit'
import { BridgeTeaser } from './BridgeTeaser'
import { ASK_HERE_COPY, AskHere } from './AskHere'
import { BUILDS_COPY, BuildsWith } from './BuildsWith'
import { BRIEF_BRIDGE_ID, BriefBridgeTile, PartOfferings } from './BriefBridge'
import { OPEN_SOURCE, stackInstall, rolesForIdea, ROLE_OF_FACE, ideaOutcomeLine, ideaOutcomePath, readMeetsBriefs, SIGNAL_ROUTES, MATCH_COPY, matchBrings, matchIdea, matchIdeas, BRIDGE, BRIDGE_PATH, BRIDGE_ROWS, bridgePart, briefBridge, claimKind, CLAIM_KIND_WORD, CLAIM_NAMES, CLAIM_TALLY, IDEA_CHANGES_PATH, IDEA_RESEARCH, claimsSourced, ideaResearchFor, fieldName, IDEA_CAST, IDEA_FIELDS, IDEA_PARTS, IDEA_QUESTIONS, IDEA_QUESTIONS_SHORT, answerWord, lineQuestion, readLevel, readWord, shippingPace, TRACKS, IDEA_RUBRIC, IDEAS, IDEAS_PUBLISHED, IDEAS_TARGET, ideaBySlug, ideaParts, ideaPerson, ideasNear, ideasNeeding, leadPrice, lensScore, priceStands, YOUR_IDEAS, partsMeasured, partsReady, stackOnSale, STACKS, type ClaimKind, type Idea, type IdeaPart, type Lens, type PartStatus } from '@stackassay/tracks'
import { ChevronLeft, ChevronRight, Download, FileText, Pause, Play, UserRound, UserRoundCheck } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import type { StackCommerce } from './commerce'
import { InstallLine, SourceLink } from './GetIt'
import { Claim, ClaimsAtAGlance, Gates, IDEA_READ_COPY, KeepRead, Pips, Questions, WhoCouldBuild, YourReadChip } from './IdeaRead'
import { useSeenBrief } from './idea-changes'
import { hubUrl } from './links'
import { RolesForIdea } from './Roles'

/**
 * Ideas (2026-12-02): a business from what a person already knows. Three surfaces share these parts: the home page
 * (a person says what they do and the business in it appears, a working slice of the browser, who the briefs are
 * for, and how the machine gets built), the Ideas page (every published brief, by field) and a brief's own page.
 * The people are AI-generated models; the Terms page says so (People on this site). The app passes what only it can draw:
 * the map of the tracks and the buy actions.
 */

const TARGET = IDEAS_TARGET.toLocaleString('en-US')
const PUBLISHED = `${IDEAS_PUBLISHED} of ${TARGET}`
const faceUrl = (face: string) => hubUrl(`ideas/faces/${face}.jpg`)
/**
 * The label over a person's line. It names the work, not a speaker: the people are models and we wrote the lines, so
 * the page never says a person "says" them. "A payroll accountant" reads "A week as a payroll accountant".
 */
export const weekAs = (who: string): string => `A week as ${who.charAt(0).toLowerCase()}${who.slice(1)}`
/** The same photo at 1024 by 1280, for the places a face is shown large (the home cast, a brief's portrait). */
const faceLgUrl = (face: string) => hubUrl(`ideas/faces/lg/${face}.jpg`)
/**
 * Where a brief's portrait is cropped, per photo: the heads start at different heights, so each photo gives up only the
 * empty backdrop above its own head. The value is the vertical object position, measured from the large files.
 */
const FACE_CROP: Record<string, string> = { atlas: '66%', clause: '74%', ember: '85%', hop: '95%', orri: '34%', shell: '55%', sprout: '37%', tally: '52%' }
const briefUrl = (i: Idea) => hubUrl(`ideas/${i.slug}/`)

/** Under a brief's price: the brief as an outcome file, the document a Stack starts a run from. */
function OutcomeFileLine({ b }: { b: Idea }) {
  const line = ideaOutcomeLine(b)
  return (
    <span className="mt-1 block text-[15px] text-ink-2" data-outcome-file>
      {line.before}
      {line.link}
      {line.after}
      <span className="mt-2 block">
        <ActionLink href={hubUrl(ideaOutcomePath(b.slug))} download icon={Download} onClick={() => fire('file_download', { file_name: `${b.slug}.outcome.json`, content_type: 'idea' })}>
          Download the outcome file
        </ActionLink>
      </span>
    </span>
  )
}
const FACE = 'object-cover object-[50%_18%]'
const BAND = 'bg-surface shadow-[0_0_0_100vmax_var(--color-surface)] [clip-path:inset(0_-100vmax)]'
const H2 = 'font-display text-[1.9rem] leading-[1.15] font-medium text-ink sm:text-[2.3rem]'
const LEDE = 'mt-3 max-w-3xl text-[17.5px] leading-relaxed text-ink-2'
const PRIMARY = 'inline-flex justify-center rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-surface hover:bg-ink-2'
const SECOND = 'inline-flex justify-center rounded border border-line bg-surface px-4 py-2.5 text-[16px] font-medium text-ink hover:border-ink-3'
const SMALL = 'px-3 py-1.5 text-[15px]'
const CHIP = 'inline-flex items-center gap-2 rounded border px-3 py-1.5 text-[15px] aria-pressed:border-accent aria-pressed:bg-highlight aria-pressed:font-semibold aria-pressed:text-ink aria-selected:border-accent aria-selected:bg-highlight aria-selected:font-semibold aria-selected:text-ink border-line bg-surface text-ink-2 hover:border-ink-3'
/** The Match press beside the listing's title: a rounded toggle in the reader's own colour, as their presses on a brief are. */
const MATCH_PRESS = 'inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-[15.5px] font-medium text-ink hover:border-ink-3 aria-pressed:border-you aria-pressed:bg-you aria-pressed:text-white'
const cast = IDEA_CAST.map((c) => ({ ...c, brief: ideaBySlug(c.idea)! }))
const onSale = () => STACKS.filter(stackOnSale).length

const STATUS: Record<PartStatus, string> = { live: 'text-ai', built: 'text-you', track: 'text-you', candidate: 'text-warn', missing: 'text-warn', yours: 'text-ink-3', outside: 'text-ink-3' }

function Status({ status, word, className = '' }: { status: PartStatus; word: string; className?: string }) {
  return (
    <span className={`shrink-0 font-semibold whitespace-nowrap ${STATUS[status]} ${className}`}>
      <span aria-hidden="true" className="mr-1.5 inline-block size-[9px] bg-current" />
      {word}
    </span>
  )
}

/** An idea's parts, the ready ones first, each with where it stands. `yours` adds the row only the founder can do. */
function Parts({ idea, n, big, yours }: { idea: Idea; n?: number; big?: boolean; yours?: boolean }) {
  return (
    <ul className={`divide-y divide-line border-y border-line ${big ? 'text-[16.5px]' : 'text-[15px]'}`}>
      {ideaParts(idea)
        .slice(0, n)
        .map((p) => (
          <li key={p.id} className={`flex items-baseline justify-between gap-3 ${big ? 'py-2.5' : 'py-1.5'}`}>
            <span>{p.name}</span>
            <Status status={p.status} word={p.word} className={big ? 'text-[15px]' : 'text-[14px]'} />
          </li>
        ))}
      {yours && (
        <li className="flex items-baseline justify-between gap-3 py-1.5">
          <span>The buyers you call first</span>
          <Status status="yours" word="Your call" className="text-[14px]" />
        </li>
      )}
    </ul>
  )
}

const SOURCED_FILL: Record<ClaimKind, string> = { sourced: 'bg-ai', judged: 'bg-ink-3', open: 'bg-line' }
const SOURCED_KINDS: ClaimKind[] = ['sourced', 'judged', 'open']

/**
 * How many of a brief's eight claims rest on a source, as eight squares over the count: the sourced ones first, then
 * the ones our model judged, then the ones with no source yet. The colours are the brief's own (Where this stands).
 */
function SourcedMeter({ idea }: { idea: Idea }) {
  const kinds = SOURCED_KINDS.flatMap((k) => CLAIM_NAMES.filter(([id]) => claimKind(idea.claims![id].status) === k).map(() => k))
  const n = claimsSourced(idea)
  return (
    <span className="inline-flex flex-col items-start gap-1.5 pt-[0.45em] text-[15px] leading-none text-ink" title={SOURCED_KINDS.map((k) => `${kinds.filter((x) => x === k).length} ${CLAIM_KIND_WORD[k]}`).join(', ')}>
      <span aria-hidden="true" className="inline-flex gap-[2px]">
        {kinds.map((k, i) => (
          <span key={i} className={`h-1.5 w-[7px] ${SOURCED_FILL[k]}`} />
        ))}
      </span>
      {n} of {kinds.length}
    </span>
  )
}

/** A question's first read as a word and four steps. The number behind it is never shown: nobody measured it. */
function Read({ n, wide, stack }: { n: number; wide?: boolean; /** The steps over the word, for a table's cell. */ stack?: boolean }) {
  const level = readLevel(n)
  return (
    <span className={`inline-flex text-[15px] text-ink ${stack ? 'flex-col items-start gap-1.5 pt-[0.45em] leading-none' : 'items-center gap-2'}`}>
      <span aria-hidden="true" className="inline-flex gap-[3px]">
        {[1, 2, 3, 4].map((k) => (
          <span key={k} className={`h-1.5 ${wide ? 'w-6' : 'w-3'} ${k <= level ? 'bg-ink-2' : 'bg-surface-2'}`} />
        ))}
      </span>
      {readWord(n)}
    </span>
  )
}

const longDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/**
 * How fast the shared parts ship, from this site's release notes: thirty days of releases as a bar per day, and the
 * count said in a sentence. Numbers stay at reading size; the bars carry the pace.
 */
function Pace({ compact }: { compact?: boolean } = {}) {
  const pace = shippingPace()
  const onSale = STACKS.filter(stackOnSale).length
  const top = Math.max(1, ...pace.days)
  if (!pace.latest) return null
  return (
    <div className={`rounded-md border border-line bg-surface ${compact ? 'px-5 py-5' : 'px-5 py-4.5'}`}>
      <h3 className="text-[17px] font-semibold text-ink">How fast the shared parts are shipping</h3>
      <div role="img" aria-label={`Releases per day over the last 30 days, ${pace.releases} in all`} className="mt-3.5 flex h-14 items-end gap-[3px] border-b border-line">
        {pace.days.map((n, k) => (
          <span key={k} className={`flex-1 ${n ? 'bg-ink-2' : 'bg-transparent'}`} style={{ height: `${(n / top) * 100}%` }} />
        ))}
      </div>
      <p className="mt-1.5 flex justify-between text-[13px] text-ink-3">
        <span>30 days ago</span>
        <span>{longDay(pace.latest)}</span>
      </p>
      <p className={`mt-3 leading-relaxed text-ink-2 ${compact ? 'text-[15px]' : 'text-[16px]'}`}>
        <strong className="font-semibold text-ink">{pace.releases} releases</strong> of the shared parts in the last 30 days, across {onSale} Stacks and Platform. Our lab has measured {TRACKS.length} kinds of AI work, and {PUBLISHED} idea briefs are published.{' '}
        <a href={hubUrl('stacks/#releases')} className="text-accent underline underline-offset-2">
          Every release note
        </a>
      </p>
    </div>
  )
}

/**
 * What the briefs rest on today, in the site's words. Every figure beside them is counted from the brief data and the
 * capability rows (`onFile`), never typed here.
 */
export const THOUSAND_COPY = {
  open: 'In the open means each claim on a brief says what it rests on. Where we read a source, the page is listed for you to open. Where no source is found yet, the brief says so.',
  parts: (n: number) => `The briefs so far are built from ${n} shared parts. Each part we finish makes dozens of ideas easier to start, and you can begin before the last one ships.`,
  onFile: 'What is on file today',
}

/** The counts behind the thousand: briefs, claims and pages from the brief data, citations from the capability rows, parts from the parts lists. */
export const onFile = () => {
  const used = Object.keys(IDEA_PARTS).filter((p) => IDEAS.some((i) => i.parts.includes(p)))
  return {
    briefs: PUBLISHED,
    sourced: IDEA_RESEARCH.sourced,
    claims: IDEA_RESEARCH.claims,
    pages: IDEA_RESEARCH.pages,
    cites: BRIDGE.totals.cites,
    sources: BRIDGE.totals.sources,
    rows: BRIDGE_ROWS.length,
    partsUsed: used.length,
    partsLive: used.filter((p) => IDEA_PARTS[p].status === 'live').length,
    /** The most briefs any one part other than the one on nearly every brief sits in. */
    partReach: used.map((p) => IDEAS.filter((i) => i.parts.includes(p)).length).sort((a, b) => b - a)[1] ?? 0,
  }
}

function OnFile() {
  const f = onFile()
  const n = (x: number) => x.toLocaleString('en-US')
  const rows: [string, string, string?][] = [
    [`${f.briefs}`, 'idea briefs published', hubUrl('ideas/')],
    [`${n(f.sourced)} of ${n(f.claims)}`, 'claims on them rest on a source we read'],
    [n(f.pages), 'pages listed for you to open'],
    [n(f.cites), `citations from ${f.sources} sources on the ${f.rows} things a model does by itself`, hubUrl(BRIDGE_PATH)],
    [`${f.partsLive} of ${f.partsUsed}`, 'shared parts are ready to use today'],
  ]
  return (
    <div className="rounded-md border border-line bg-surface px-5 py-4.5">
      <h3 className="text-[17px] font-semibold text-ink">{THOUSAND_COPY.onFile}</h3>
      <dl className="mt-3 divide-y divide-line">
        {rows.map(([value, label, to]) => (
          <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-x-4 py-2">
            <dd className="order-first font-mono text-[17px] font-semibold tabular-nums text-ink">{value}</dd>
            <dt className="text-[15.5px] leading-snug text-ink-2">{to ? <a href={to} className="underline decoration-line underline-offset-4 hover:decoration-ink">{label}</a> : label}</dt>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Facts({ rows, tight }: { rows: [string, ReactNode][]; tight?: boolean }) {
  return (
    <dl className={`grid ${tight ? 'grid-cols-[5.4rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[15px]' : 'grid-cols-1 gap-x-5 gap-y-1 text-[17px] sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-y-3'}`}>
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className={`text-ink-3 ${tight ? 'text-[14px]' : 'mt-2 text-[15px] sm:mt-0'}`}>{k}</dt>
          <dd className="text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

const NOTE = 'You join our list. At most one email a week, with briefs from your field first.'

/* ---------- The two ways in, on the home page and each product page ---------- */

type WaysPage = 'home'
const OUTCOME = 'You know a field and want a business in it.'
const STACK = 'Your company uses AI in its own business and your team builds on Claude Code or Codex.'

/** What each way in says on a page: the same two readers everywhere, with the next step that page can offer them. */
export const WAYS_IN: Record<WaysPage, { face: string; title: string; line: string; cta: string; href: string }[]> = {
  home: [
    { face: 'tally', title: 'Start from an outcome', line: `${OUTCOME} Begin with an idea brief and work back to the parts.`, cta: 'Browse the ideas', href: hubUrl('ideas/') },
    { face: 'shell', title: 'Start from the stack', line: `${STACK} Begin with what the lab measured and the Stacks that carry it.`, cta: 'See the Stacks', href: hubUrl('stacks/') },
  ],
}

export function WaysIn({ page, className = '' }: { page: WaysPage; className?: string }) {
  return (
    <div className={`grid max-w-6xl gap-4.5 md:grid-cols-2 ${className}`}>
      {WAYS_IN[page].map((d) => (
        <a key={d.title} href={d.href} onClick={() => fire('select_content', { content_type: 'way_in', item_id: d.face === 'tally' ? 'outcome' : 'stack', from: page })} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4.5 rounded-md border border-line bg-surface p-5 hover:border-ink-3">
          <img src={faceUrl(d.face)} alt="" loading="lazy" className={`size-[4.5rem] rounded-md ${FACE}`} />
          <span>
            <span className="block text-[18px] font-semibold text-ink">{d.title}</span>
            <span className="mt-1.5 block text-[16px] text-ink-2">{d.line}</span>
            <span className="mt-2.5 block text-[16px] text-accent underline underline-offset-2">{d.cta}</span>
          </span>
        </a>
      ))}
    </div>
  )
}

/* ---------- Home: the hero ---------- */

const KEY: { status: PartStatus; word: string }[] = [
  { status: 'live', word: 'Ready today' },
  { status: 'track', word: 'Measured in the lab' },
  { status: 'candidate', word: 'Planned or not started' },
  { status: 'yours', word: 'Yours' },
]
const Square = ({ status }: { status: PartStatus }) => <span aria-hidden="true" className={`mt-[0.4em] inline-block size-[9px] shrink-0 bg-current ${STATUS[status]}`} />

/** The hero's short parts list: five parts and the founder's own row (or three and that row), in two columns. */
function StageParts({ idea }: { idea: Idea }) {
  const rows = [...ideaParts(idea).slice(0, idea.parts.length >= 5 ? 5 : 3), { id: 'yours', name: 'The buyers you call first', status: 'yours' as PartStatus, word: 'Your call' }]
  const used = new Set(rows.map((r) => STATUS[r.status]))
  return (
    <div className="mt-3 flex flex-1 flex-col">
      <ul className="grid grid-cols-2 gap-x-5 border-t border-line text-[15px]">
        {rows.map((x) => (
          <li key={x.id} className="flex items-start gap-2 border-b border-line py-1.5 leading-snug">
            <Square status={x.status} />
            <span>
              {x.name}
              <span className="sr-only">, {x.word}</span>
            </span>
          </li>
        ))}
      </ul>
      <p aria-hidden="true" className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2.5 text-[13.5px] text-ink-3">
        {KEY.filter((k) => used.has(STATUS[k.status])).map((k) => (
          <span key={k.word} className="inline-flex items-start gap-1.5">
            <Square status={k.status} />
            {k.word}
          </span>
        ))}
      </p>
      {/* The button's row: the same space above it as the card leaves below it. Any spare height sits above the key. */}
      <div className="flex justify-end pt-4">
        <a href={briefUrl(idea)} className={`${SECOND} ${SMALL} items-center gap-2`}>
          <FileText className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Open the brief
        </a>
      </div>
    </div>
  )
}

/**
 * A person says what they do, and the business in it appears as a brief: who pays, what they pay, why now, the parts
 * and where each stands. The first person is set whole, so the page reads before the script runs; the next ones are
 * typed while their brief waits dimmed, then it comes into focus. Plays on its own unless the visitor asks for less motion; any control stops it.
 */
export function Stage() {
  const [at, setAt] = useState(0)
  /** How much of the line is typed so far; null when it is set whole and the brief is showing. */
  const [typed, setTyped] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [still, setStill] = useState(true)
  const c = cast[at]
  useEffect(() => {
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setStill(quiet)
    setPlaying(!quiet)
  }, [])
  const go = (n: number, animate: boolean) => {
    setAt((n + cast.length) % cast.length)
    setTyped(animate && !still ? 0 : null)
  }
  useEffect(() => {
    if (typed !== null) {
      const more = typed < c.said.length
      const t = setTimeout(() => setTyped(more ? typed + 1 : null), more ? (typed === 0 ? 250 : 18) : 300)
      return () => clearTimeout(t)
    }
    if (!playing) return
    const t = setTimeout(() => go(at + 1, true), 7000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, playing, at])
  const pick = (n: number) => {
    setPlaying(false)
    go(n, false)
  }
  const CTL = 'grid size-8 place-items-center rounded border border-line bg-surface text-ink hover:border-ink-3'
  return (
    <div aria-label="A person, what they know, and the business in it" className="flex flex-col rounded-lg border border-line bg-surface p-5 shadow-[0_10px_30px_rgb(22_24_27/0.07)]">
      {/* Every person is laid in the same cell and only the current one shows, so the block is as tall as the tallest of them at any width and never moves the page. */}
      <div className="grid flex-1">
        {cast.map((p, k) => {
          const on = k === at
          const n = on && typed !== null ? typed : p.said.length
          return (
            <div key={p.face} aria-hidden={!on} className={`col-start-1 row-start-1 flex flex-col ${on ? '' : 'invisible'}`}>
              <div className="grid grid-cols-[4rem_minmax(0,1fr)] items-start gap-3.5">
                <img src={faceUrl(p.face)} alt="" width={64} height={64} className={`size-16 rounded-md ${FACE}`} />
                <div>
                  <p className="text-[14px] text-ink-3">{weekAs(p.who)}</p>
                  {/* The untyped rest keeps its place unseen, so the line takes its full room from the first letter. */}
                  <p className="mt-0.5 font-display text-[19px] leading-[1.4] font-medium text-ink">
                    <span className={n < p.said.length ? 'shadow-[2px_0_0_var(--color-ink)]' : ''}>{p.said.slice(0, n)}</span>
                    {n < p.said.length && <span className="invisible">{p.said.slice(n)}</span>}
                  </p>
                </div>
              </div>
              <div className={`mt-3.5 flex flex-1 flex-col rounded-md border border-line bg-bg px-4.5 py-4 transition-opacity duration-500 motion-reduce:transition-none ${on && typed !== null ? 'opacity-30' : ''}`}>
                <p className="text-[14px] text-ink-3">The business in that</p>
                <h2 className="mt-0.5 mb-3 font-display text-[20px] leading-[1.3] font-semibold text-ink">{p.brief.name}</h2>
                <Facts tight rows={[['Who pays', p.brief.buyer], ['They pay', p.brief.price], ['Why now', p.brief.trigger]]} />
                {/* The parts in two even columns, one line each: the square's colour is where the part stands, with the key underneath. */}
                <StageParts idea={p.brief} />
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-3.5 flex items-center gap-1.5">
        <button type="button" aria-label="Previous person" onClick={() => pick(at - 1)} className={CTL}>
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <button type="button" aria-label={playing ? 'Pause' : 'Play'} aria-pressed={playing} onClick={() => setPlaying(!playing)} className={CTL}>
          {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
        </button>
        <button type="button" aria-label="Next person" onClick={() => pick(at + 1)} className={CTL}>
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
        <div role="group" aria-label="Pick a person" className="ml-auto flex flex-wrap justify-end gap-1.5">
          {cast.map((p, k) => (
            <button key={p.face} type="button" aria-label={p.who} aria-current={k === at} onClick={() => pick(k)} className="size-9 overflow-hidden rounded border-2 border-transparent aria-[current=true]:border-ink">
              <img src={faceUrl(p.face)} alt="" loading="lazy" className={`size-full ${FACE}`} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export const IDEAS_HOME_TITLE = 'Turn what you know into a business that runs on AI.'

export function IdeasHero() {
  const stacks = onSale()
  return (
    <section aria-labelledby="hero-title" className="lk-blueprint-band grid items-center gap-10 py-10 lg:grid-cols-[minmax(0,1.14fr)_minmax(0,1fr)]">
      <div>
        {/* Four lines on wide screens: the size follows the viewport so each sentence sets in two. */}
        <h1 id="hero-title" className="font-display text-[2.3rem] leading-[1.1] font-medium text-ink sm:text-[2.75rem] lg:text-[clamp(2rem,3.05vw,2.75rem)]">
          {IDEAS_HOME_TITLE}
          <span className="mt-1.5 block text-ink-3">AI can do the tasks. You know which ones a customer pays for.</span>
        </h1>
        <p className="mt-5 max-w-xl text-[19px] leading-relaxed text-ink-2">
          Pick an idea that fits your field and test it small before you commit. Each brief shows the business in what you know and the machine it takes, part by part, with the parts our lab has already measured.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a href="#browse" className={PRIMARY}>
            Find an idea in your field
          </a>
          <a href="#how" className={SECOND}>
            See how it gets built
          </a>
        </div>
        <p className="mt-3 text-[14px] text-ink-3">
          Free to read. {PUBLISHED} idea briefs published, {stacks} Stacks, free and open source.
        </p>
      </div>
      <Stage />
    </section>
  )
}

/* ---------- The idea browser: a working slice on Home, the whole on Ideas ---------- */

/**
 * The briefs by field: a field picks the list, a row opens beside it. `slice` is the home page's cut (the eight
 * fields with a person, six rows, in a window frame); without it, every field and twelve rows, with the person and
 * what they say in the open brief. `picked` and `onPick` let the page show the same brief elsewhere (how it is ranked).
 */
function Browser({ slice, field, onField, picked, onPick, from, read, bySourced = false, onSort, byMatch = false }: { slice?: boolean; field: string; onField: (f: string) => void; picked: Idea; onPick: (i: Idea) => void; from: string; read: ReaderRead; /** The most sourced briefs first, in place of the rank. */ bySourced?: boolean; onSort?: (on: boolean) => void; /** Match: the briefs for the reader's field first, each with its reason. */ byMatch?: boolean }) {
  // Match is offered once the reader has named a field, and it stays theirs: the press reads only their own answers.
  const canMatch = !slice && read.me.fields.length > 0
  const matched = canMatch && byMatch
  const rows = browserRows(field, slice ? 6 : 12, read, bySourced, matched)
  const brings = matched ? matchBrings(read) : null
  const yours = readIdeas(read).length
  // On the full listing the fields stay on one line: as many people as fit, the rest under More fields.
  const { row, fit } = useChipsThatFit(!slice, cast.length, yours > 0 || field === YOUR_IDEAS)
  const people = slice ? cast : cast.slice(0, fit)
  const others = IDEA_FIELDS.filter((f) => !people.some((c) => c.field === f))
  const person = ideaPerson(picked)
  const TH = 'border-b border-line py-2 pr-3 text-left align-bottom text-[14px] font-semibold text-ink-3'
  const N = 'hidden text-left whitespace-nowrap md:table-cell'
  return (
    <>
      <div ref={row} role="group" aria-label="Your field" className={`my-5 flex items-center gap-2 ${slice ? 'flex-wrap' : 'flex-nowrap overflow-hidden'}`}>
        {!slice && (
          <button type="button" data-fixed aria-pressed={field === 'all'} onClick={() => onField('all')} className={`${CHIP} shrink-0 whitespace-nowrap`}>
            All fields
          </button>
        )}
        {/* The reader's own ideas, once they have answered on one or shortlisted it (kept in this browser). */}
        {!slice && (yours > 0 || field === YOUR_IDEAS) && (
          <button type="button" data-fixed aria-pressed={field === YOUR_IDEAS} onClick={() => onField(YOUR_IDEAS)} className={`${CHIP} shrink-0 whitespace-nowrap`}>
            <UserRound aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0 text-you" />
            {IDEA_READ_COPY.yourIdeas}
            <span className="text-[14px] text-ink-3">{yours}</span>
          </button>
        )}
        {people.map((c) => (
          <button key={c.field} type="button" data-fits aria-pressed={c.field === field} onClick={() => onField(c.field)} className={`${CHIP} py-1 pl-1 ${slice ? '' : 'shrink-0 whitespace-nowrap'}`}>
            <img src={faceUrl(c.face)} alt="" loading="lazy" className={`size-[26px] rounded-[3px] ${FACE}`} />
            {fieldName(c.field)}
          </button>
        ))}
        {!slice && (
          <select data-fixed aria-label="More fields" value={others.includes(field) ? field : ''} onChange={(e) => e.target.value && onField(e.target.value)} className={`${fit > 0 ? 'shrink-0' : 'min-w-0 shrink'} rounded border border-line bg-surface px-2.5 py-1.5 text-[15px] text-ink-2`}>
            <option value="">More fields</option>
            {others.map((o) => (
              <option key={o} value={o}>
                {fieldName(o)}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div>
          <table className="w-full border-collapse text-[16px]">
            <thead>
              <tr>
                <th scope="col" aria-sort={matched ? 'other' : undefined} className={`${TH} pl-2.5`}>
                  Idea
                </th>
                <th scope="col" className={`${TH} ${N}`}>
                  {IDEA_QUESTIONS_SHORT.D}
                </th>
                <th scope="col" className={`${TH} ${N}`}>
                  {IDEA_QUESTIONS_SHORT.V}
                </th>
                <th scope="col" className={`${TH} ${N}`}>
                  {IDEA_QUESTIONS_SHORT.F}
                </th>
                {!slice && (
                  <th scope="col" aria-sort={bySourced ? 'descending' : 'none'} className={`${TH} ${N}`}>
                    <button type="button" aria-pressed={bySourced} title={SOURCED_COPY.sortTitle} onClick={() => onSort?.(!bySourced)} className="font-semibold underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink-3 aria-pressed:text-ink aria-pressed:decoration-accent">
                      Sourced
                    </button>
                  </th>
                )}
                {!slice && (
                  <th scope="col" className={`${TH} ${N}`}>
                    Ready now
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => {
                const on = x.slug === picked.slug
                const TD = `border-b border-line py-3 pr-3 align-top ${on ? 'bg-highlight' : 'group-hover:bg-bg'}`
                return (
                  <tr key={x.slug} onClick={() => onPick(x)} className="group cursor-pointer">
                    <td className={`${TD} pl-2.5`}>
                      <button type="button" aria-pressed={on} className="text-left font-semibold text-ink">
                        {x.name}
                      </button>
                      {!slice && <div className="text-[14px] text-ink-3">{brings ? matchIdea(x, brings).reason : x.buyer}</div>}
                      <YourReadChip slug={x.slug} read={read} />
                    </td>
                    <td className={`${TD} ${N}`}>
                      <Read n={x.d} stack />
                    </td>
                    <td className={`${TD} ${N}`}>
                      <Read n={x.v} stack />
                    </td>
                    <td className={`${TD} ${N}`}>
                      <Read n={x.f} stack />
                    </td>
                    {!slice && (
                      <td className={`${TD} ${N}`}>{x.claims && <SourcedMeter idea={x} />}</td>
                    )}
                    {!slice && (
                      <td className={`${TD} ${N} text-[15px] whitespace-nowrap`}>
                        {partsReady(x)} {partsReady(x) === 1 ? 'part' : 'parts'}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
          {field === YOUR_IDEAS && !rows.length && <p className="mt-3 text-[15.5px] text-ink-2">{IDEA_READ_COPY.yourIdeasNone}</p>}
          {!slice && (
            <p className="mt-3 text-[14px] text-ink-3">
              Showing {rows.length} of the {IDEAS_PUBLISHED} briefs published. A price is an estimate until we have read published prices for it, and each brief says where its price stands. {SOURCED_COPY.column}
              {canMatch ? ` ${MATCH_COPY.note}` : ''}
            </p>
          )}
        </div>
        <aside aria-live="polite" className={`rounded-md border border-line p-4.5 ${slice ? 'bg-bg' : 'bg-surface lg:sticky lg:top-28'}`}>
          <div className="mb-3.5 grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-3.5 border-b border-line pb-3.5">
            <img src={faceUrl(person.face)} alt="" loading="lazy" className={`h-[5.25rem] w-[4.5rem] rounded-md ${FACE}`} />
            <div>
              <p className="text-[14px] text-ink-3">
                {person.said ? weekAs(person.who) : `${person.who} could build this`}
              </p>
              {person.said && <p className="mt-0.5 font-display text-[16.5px] leading-[1.4] font-medium text-ink">{person.said}</p>}
            </div>
          </div>
          <h3 className="font-display text-[20px] leading-[1.3] font-semibold text-ink">{picked.name}</h3>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {/* One way on: the brief from its top, so the reader meets the idea before its fourteen-day test (founder, 2026-12-05). */}
            <a
              href={briefUrl(picked)}
              onClick={() => fire('select_content', { content_type: 'would_build', item_id: picked.slug, from, ...(field === 'all' ? {} : { field }) })}
              className={`${PRIMARY} ${SMALL}`}
            >
              Get started now
            </a>
          </div>
          <div className="mt-3.5 border-t border-line pt-3">
            <Facts
              tight
              rows={[
                ['Outcome', picked.outcome],
                ['Who pays', picked.buyer],
                ['They pay', picked.price],
                ['Why now', picked.trigger],
                ['The risk', cap(picked.risk)],
                ...(picked.claims && !slice ? ([['Sourced', IDEA_READ_COPY.sourced(claimsSourced(picked), CLAIM_NAMES.length, ideaResearchFor(picked.slug).pages)]] as [string, ReactNode][]) : []),
              ]}
            />
          </div>
          <div className="mt-3">
            <Parts idea={picked} />
          </div>
        </aside>
      </div>
    </>
  )
}

/** A field's briefs by rank; for the reader's own ideas, every one they answered on or shortlisted, the last touched first. */
export const browserRows = (field: string, n: number, read: ReaderRead, bySourced = false, byMatch = false): Idea[] => {
  if (field === YOUR_IDEAS) return readIdeas(read).flatMap((r) => IDEAS.filter((i) => i.slug === r.slug))
  const rows = IDEAS.filter((i) => field === 'all' || i.fields.includes(field))
  // Match keeps the rank inside each of its four groups.
  if (byMatch && read.me.fields.length) return matchIdeas(rows, matchBrings(read)).map((r) => r.idea).slice(0, n)
  // The sort is stable, so briefs with the same count keep their rank order.
  return (bySourced ? [...rows].sort((a, b) => claimsSourced(b) - claimsSourced(a)) : rows).slice(0, n)
}

/** The field Match opens on: the reader's own where they named one, every field where they named more. */
export const matchField = (fields: string[]): string => (fields.length === 1 && IDEA_FIELDS.includes(fields[0]) ? fields[0] : 'all')

/** A browser's state: the field, and the open brief (the first row of a field until one is picked). */
function useBrowser(first: string, n: number, from: string) {
  const [field, setField] = useState(first)
  const [slug, setSlug] = useState<string | null>(null)
  const [bySourced, setBySourced] = useState(false)
  const [byMatch, setByMatch] = useState(false)
  const { read } = useReaderRead()
  const rows = browserRows(field, n, read, bySourced, byMatch)
  const picked = rows.find((i) => i.slug === slug) ?? rows[0] ?? IDEAS[0]
  // One order at a time: pressing either sort lets go of the other.
  // A field picked and Match pressed are steps of the funnel, so each says so once, as the reader does it.
  const onMatch = (on: boolean) => {
    fire('select_content', { content_type: 'match', item_id: on ? 'on' : 'off', from })
    setByMatch(on)
    setBySourced(false)
    setSlug(null)
    if (on) setField(matchField(read.me.fields))
  }
  // `pressed` is false for a field that came with the address: arriving is not a press.
  const onField = (f: string, pressed = true) => {
    if (pressed && f !== field) fire('select_content', { content_type: 'idea_field', item_id: f, from })
    setField(f)
    setSlug(null)
  }
  return { field, picked, read, bySourced, byMatch, onMatch, onSort: (on: boolean) => (setBySourced(on), setByMatch(false), setSlug(null)), onField, onPick: (i: Idea) => setSlug(i.slug) }
}

/* ---------- Home: the sections after the hero ---------- */

/**
 * The home page's ideas half: the statement, a working slice of the browser, who the briefs are for, how the machine
 * gets built (`map` is the tracks drawn as blocks, `actions` the Stacks and findings buttons), the thousand with the list
 * ask, and the two ways in.
 */
export function HomeIdeas({ map, actions }: { map: ReactNode; actions: ReactNode }) {
  const b = useBrowser(cast[0].field, 6, 'home-browse')
  return (
    <>
      <section className={`py-14 ${BAND}`}>
        <div className="max-w-3xl font-display text-[1.45rem] leading-[1.35] font-medium sm:text-[1.7rem]">
          <p className="text-ink">Years inside a field teach you where the deadline bites, which form gets sent back, and what a wrong answer costs.</p>
          <p className="mt-3.5 text-ink-3">That knowledge is most of a business. The rest is a machine, and one person can now build it.</p>
        </div>
      </section>

      <section id="browse" aria-labelledby="browse-title" className="scroll-mt-32 py-14">
        <h2 id="browse-title" className={H2}>
          Browse the ideas by what you know
        </h2>
        <p className={LEDE}>Every idea names a buyer, a price and a reason to buy now. Pick your field and open one.</p>
        <div className="mt-6 overflow-hidden rounded-lg border border-line bg-surface shadow-[0_10px_30px_rgb(22_24_27/0.07)]">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2 px-4 py-2">
            <span className="font-mono text-[14px] text-ink-2">stackassay.com/ideas/</span>
            <a href={hubUrl('ideas/')} className="text-[14px] text-ink-3 underline underline-offset-2 hover:text-ink">
              All {IDEAS_PUBLISHED} briefs
            </a>
          </div>
          <div className="px-5 pb-5">
            <Browser slice {...b} from="home-browse" />
          </div>
        </div>
        <p className="mt-3 text-[14px] text-ink-3">The three reads beside each idea are our lab’s first read against {IDEA_RUBRIC.length} plain questions, to help you choose where to look. No idea is researched in depth yet, and prices are estimates. A researched brief will carry its sources.</p>
      </section>

      <section aria-labelledby="who-title" className={`py-14 ${BAND}`}>
        <h2 id="who-title" className={H2}>
          Who these are for
        </h2>
        <p className={LEDE}>Each brief starts from a job someone already does well.</p>
        <ul className="mt-7 grid grid-cols-2 gap-x-4.5 gap-y-6 lg:grid-cols-4">
          {cast.map((c) => (
            <li key={c.face}>
              <a href={briefUrl(c.brief)} className="group block">
                <img src={faceLgUrl(c.face)} alt="" loading="lazy" className="aspect-[4/4.4] w-full rounded-md border border-line object-cover object-[50%_15%]" />
                <span className="mt-2.5 block text-[17px] font-semibold text-ink group-hover:underline">{c.who}</span>
                <span className="block text-[14px] text-ink-3">{c.brief.name}</span>
                <span className="mt-1.5 block font-display text-[16px] leading-[1.35] text-ink-2">
                  {c.brief.buyer} would pay {leadPrice(c.brief)}.
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <BridgeTeaser headingClass={H2} ledeClass={LEDE} chipClass={CHIP} />

      <How map={map} actions={actions} />

      <section id="thousand" aria-labelledby="thousand-title" className="scroll-mt-32 py-14">
        <div className="grid items-start gap-x-11 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <h2 id="thousand-title" className={H2}>
              A thousand idea briefs, published in the open
            </h2>
            <p className={LEDE}>
              We are researching and publishing {TARGET} ideas for businesses that run on AI, each with the machine it takes. New briefs come out every week.
            </p>
            <p className="mt-3 max-w-3xl text-[17.5px] leading-relaxed text-ink-2">{THOUSAND_COPY.open}</p>
            <p className="mt-3 max-w-3xl text-[17.5px] leading-relaxed text-ink-2">{THOUSAND_COPY.parts(onFile().partsUsed)}</p>
            <div id="list" className="mt-6 scroll-mt-32">
              <BriefsByEmail place="home-ideas" idPrefix="home-ideas" />
            </div>
          </div>
          <div className="grid gap-5">
            <OnFile />
            <Pace />
          </div>
        </div>
      </section>

      <section aria-labelledby="ways-title" className={`py-14 ${BAND}`}>
        <h2 id="ways-title" className={H2}>
          Two ways in
        </h2>
        <WaysIn page="home" className="mt-6" />
      </section>
    </>
  )
}

/** Reading documents is the one part the lab has not started; its sibling product does it on a Mac. */
function FlowNote({ idea }: { idea: Idea }) {
  if (!idea.parts.includes('document-intake')) return null
  return (
    <>
      {' '}
      Reading documents is not started here. On a Mac,{' '}
      <a href="https://orionfold.com/flow/" className="text-accent underline underline-offset-2">
        Orionfold Flow
      </a>{' '}
      does it today.
    </>
  )
}

/** How it gets built: three briefs' parts with where each stands, beside the tracks drawn as blocks. */
function How({ map, actions }: { map: ReactNode; actions: ReactNode }) {
  const people = [cast[7], cast[1], cast[6]]
  const [at, setAt] = useState(0)
  const i = people[at].brief
  return (
    <section id="how" aria-labelledby="how-title" className={`scroll-mt-32 py-14 ${BAND}`}>
      <div className="grid items-center gap-11 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <h2 id="how-title" className={H2}>
            Every idea is a machine. We measure the parts first.
          </h2>
          <p className={LEDE}>The lab runs each part on real tasks and publishes what won. A Stack is the winning part as code you own, with the tests that prove it still works.</p>
          <div role="tablist" aria-label="Pick an idea" className="mt-5 flex flex-wrap gap-2">
            {people.map((p, k) => (
              <button key={p.face} type="button" role="tab" aria-selected={k === at} onClick={() => setAt(k)} className={`${CHIP} py-1 pl-1`}>
                <img src={faceUrl(p.face)} alt="" loading="lazy" className={`size-[26px] rounded-[3px] ${FACE}`} />
                {cap(p.who.replace(/^An? /, ''))}
              </button>
            ))}
          </div>
          <div className="mt-4">
            <Parts idea={i} big />
          </div>
          <p className="mt-3.5 text-[15px] text-ink-2">
            <a href={briefUrl(i)} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
              {i.name}
            </a>
            . Start with the {partsReady(i)} parts that are ready today. The lab has measured {partsMeasured(i)} more, and each one we finish serves every idea that needs it.
            <FlowNote idea={i} />
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-[16px]">{actions}</div>
        </div>
        <div>{map}</div>
      </div>
    </section>
  )
}

/** The list ask on the ideas pages: the same weekly email, said for a reader who came for briefs. */
function BriefsByEmail({ place, idPrefix, title = 'Get new idea briefs by email', interest, wide }: { place: string; idPrefix: string; title?: string; interest?: Interest; wide?: boolean }) {
  return <ListAsk place={place} idPrefix={idPrefix} title={title} interest={interest} wide={wide} note="At most one email a week, with idea briefs from your field beside the lab’s reads and stories. No vendor money, and no tracking pixels in the emails." />
}

/* ---------- The Ideas page ---------- */

/**
 * How much of the briefs is sourced, in the site's words. Every figure beside these words is counted from the brief
 * data (IDEA_RESEARCH, CLAIM_TALLY), never typed here.
 */
export const SOURCED_COPY = {
  title: 'How much of a brief is sourced, and what is left for you to check',
  lede: 'A brief makes eight claims, from who buys to what licence the work needs. Beside each one it says whether we read a source for it, our model judged it, or no source is found yet. Count them before you put time into an idea.',
  close: 'Rank and sourcing answer different questions. Rank says how well an idea reads on the twelve questions, and the count says how much of that we have checked. Each brief lists what is left to find out, and its fourteen-day test is how you find it.',
  column: 'Sourced counts the eight claims on a brief that rest on a source we read. Press it to put the most sourced briefs first.',
  sortTitle: 'Put the most sourced briefs first',
  bars: 'A short bar is a claim that leans on our model or has no source yet on most briefs. Check those first on the brief you pick.',
}
const KIND_FILL = SOURCED_FILL
const KINDS = SOURCED_KINDS

/** What is left on the Ideas page of "What these ideas ask of the machine": one line and a link to where it is counted. */
/**
 * What sets the order of the briefs, with the reasons, under How we read an idea. The rule is the lab's ranking rule:
 * answers a source can settle are scored from read pages by a scorer that did not write the brief, an answer with no
 * page read is limited, and a source is due a re-check at a set age. Scored before it was built.
 */
export const ORDER_COPY = {
  title: 'What sets the order',
  paras: [
    'The briefs are listed by their answers to the twelve questions, strongest first, so the top of the list is where to start reading. A brief cannot rank itself. Whether people already pay for the work, and whether the field is open, are scored from the pages we read by a model that did not write the brief. So is the price against the labour, wherever the published price differs from our first estimate.',
    'An answer with no page read behind it scores at most 2 of 5, so a brief with thin evidence sits lower, however good it sounds. We do not rank by how many sources a brief has. That would rank the briefs by where we looked. A brief low in the list may be short of evidence and still fit what you know. Each answer on a brief says whether a source stands behind it.',
    'A source ages too. A price or a list of rivals is due a re-check after 90 days, proof that people pay or complain after 180, a statute or rule after a year. Until it is read again, its answer goes back under the same limit. None is that old yet. When an answer moves, the record of changes says so.',
  ],
  link: 'The record of every change',
}

export const ASKED_COPY = {
  label: 'What these ideas ask of the machine',
  line: 'Count the parts across the ideas and you see what to build next. We count them by part and by field, beside what a model does by itself.',
  link: 'See the parts and the fields',
}

/** The briefs' sourcing in sum: three figures, then each claim across the briefs as one bar by kind. */
function Sourced() {
  const R = IDEA_RESEARCH
  const figures: [string, string][] = [
    [`${R.sourced} of ${R.claims}`, `claims on the ${R.briefs} briefs rest on a source we read`],
    [R.pages.toLocaleString('en-US'), 'different pages are listed on the briefs, each one a link you can open'],
    [String(R.pricesReplaced), 'briefs where what we read replaced our first price'],
  ]
  return (
    <section id="sourced" aria-labelledby="sourced-title" className={`scroll-mt-32 py-14 ${BAND}`}>
      <div className="grid items-start gap-11 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <h2 id="sourced-title" className={H2}>
            {SOURCED_COPY.title}
          </h2>
          <p className={LEDE}>{SOURCED_COPY.lede}</p>
          <dl className="mt-6 grid gap-5 border-y border-line py-5 sm:grid-cols-3">
            {figures.map(([n, what]) => (
              <div key={what} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-[15px] leading-snug text-ink-2">{what}</dt>
                <dd className="font-mono text-[1.5rem] font-medium text-ink tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 max-w-3xl text-[16.5px] leading-relaxed text-ink-2">{SOURCED_COPY.close}</p>
          <p className="mt-3 text-[14px] text-ink-3">
            Since the briefs first went out, {R.changed.briefs} have changed, and an answer moved on {R.changed.answers} of them.{' '}
            <a href={hubUrl(IDEA_CHANGES_PATH)} className="text-accent underline underline-offset-2">
              The record of every change
            </a>
          </p>
        </div>
        <div>
          <h3 className="text-[17px] font-semibold text-ink">Each claim, across the {R.briefs} briefs</h3>
          <ul className="mt-3 divide-y divide-line border-y border-line text-[15.5px]">
            {CLAIM_TALLY.map((t) => (
              <li key={t.id} className="grid grid-cols-[6.5rem_minmax(0,1fr)_5.5rem] items-center gap-3 py-2">
                <span>{t.name}</span>
                <span role="img" aria-label={KINDS.filter((k) => t[k]).map((k) => `${t[k]} ${CLAIM_KIND_WORD[k]}`).join('; ')} className="flex h-2.5 overflow-hidden rounded-sm bg-surface-2">
                  {KINDS.filter((k) => t[k]).map((k) => (
                    <span key={k} className={KIND_FILL[k]} style={{ width: `${(t[k] / R.briefs) * 100}%` }} />
                  ))}
                </span>
                <span className="text-right font-mono text-[14px] whitespace-nowrap tabular-nums">
                  {t.sourced} of {R.briefs}
                </span>
              </li>
            ))}
          </ul>
          <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-ink-2">
            {KINDS.map((k) => (
              <li key={k} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`inline-block size-[9px] ${KIND_FILL[k]}`} />
                {CLAIM_KIND_WORD[k]}
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-[14px] text-ink-3">{SOURCED_COPY.bars}</p>
        </div>
      </div>
    </section>
  )
}

export const IDEAS_TITLE =
 'A business that fits what you already know.'

export function IdeasIndexBody() {
  const b = useBrowser('all', 12, 'ideas-browse')
  // A field in the address (?field=legal-paralegal), from the menu or a brief: read once the page is up.
  useEffect(() => {
    const f = new URLSearchParams(window.location.search).get('field')
    if (f && (IDEA_FIELDS.includes(f) || f === YOUR_IDEAS)) b.onField(f, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const toField = (f: string) => {
    b.onField(f)
    document.getElementById('browse')?.scrollIntoView()
  }
  const i = b.picked
  return (
    <>
      <section aria-labelledby="ideas-title" className="lk-blueprint-band grid items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
        <div>
          <h1 id="ideas-title" className="font-display text-[2.3rem] leading-[1.1] font-medium text-ink sm:text-[2.75rem]">
            {IDEAS_TITLE}
            <span className="mt-1.5 block text-ink-3">A thousand ideas, ranked in the open.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[19px] leading-relaxed text-ink-2">Most lists of AI business ideas stop at the idea. Each brief here names who pays, what they pay and why they buy now, then shows the machine it takes and which parts are ready today.</p>
          <p className="mt-3.5 max-w-xl text-[14px] text-ink-3">
            Briefs published so far: <strong className="font-mono font-semibold text-ink-2">{PUBLISHED}</strong>. New ones come out every week, and a brief that turns out wrong is marked, not removed.
          </p>
        </div>
        <div>
          <p className="mb-2.5 text-[15px] text-ink-2">I have worked in</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {cast.map((c) => (
              <button key={c.field} type="button" onClick={() => toField(c.field)} className="overflow-hidden rounded-md border border-line bg-surface text-left hover:border-ink-3">
                <img src={faceUrl(c.face)} alt="" className={`aspect-square w-full ${FACE}`} />
                <span className="block px-2.5 pt-1.5 pb-2 text-[15px] font-semibold text-ink">{fieldName(c.field)}</span>
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-[14px] text-ink-3">
            Not here?{' '}
            <a href="#browse" onClick={() => b.onField('all')} className="text-accent underline underline-offset-2">
              See every field
            </a>
            .
          </p>
        </div>
      </section>

      <section id="browse" aria-labelledby="browse-title" className={`scroll-mt-32 py-14 ${BAND}`}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id="browse-title" className={H2}>
            {b.field === 'all' ? 'The top ideas, across every field' : b.field === YOUR_IDEAS ? IDEA_READ_COPY.yourIdeasTitle : `Ideas for someone who has worked in ${fieldName(b.field).toLowerCase()}`}
          </h2>
          {/* Match: offered once the reader has named a field. It opens their field and puts what fits first. */}
          {b.read.me.fields.length > 0 && (
            <button type="button" aria-pressed={b.byMatch} title={MATCH_COPY.pressTitle} onClick={() => b.onMatch(!b.byMatch)} className={MATCH_PRESS}>
              <UserRoundCheck aria-hidden="true" size={18} strokeWidth={1.75} className="shrink-0" />
              {MATCH_COPY.press}
            </button>
          )}
        </div>
        <Browser {...b} from="ideas-browse" />
        {/* A field with few briefs so far: one press asks for more in it (train D). */}
        {IDEA_FIELDS.includes(b.field) && <AskHere askKey={`field-${b.field}`} label={ASK_HERE_COPY.field(fieldName(b.field).toLowerCase())} from="ideas-browse" className="mt-5" />}
      </section>

      <section id="ranked" aria-labelledby="ranked-title" className="scroll-mt-32 py-14">
        <h2 id="ranked-title" className={H2}>
          How we read an idea
        </h2>
        <p className={LEDE}>
          Three questions a first-time founder asks, each answered with a few plain ones, {IDEA_RUBRIC.length} in all. The answers below are for the idea you picked above.
        </p>
        <p className="mt-3.5 text-[15px] font-semibold text-ink">{i.name}</p>
        <div className="mt-4 grid gap-4.5 md:grid-cols-3">
          {(Object.keys(IDEA_QUESTIONS) as Lens[]).map((l) => (
            <div key={l} className="rounded-md border border-line bg-surface px-5 py-4.5">
              <h3 className="text-[18px] font-semibold text-ink">{IDEA_QUESTIONS[l]}</h3>
              <p className="mt-2">
                <Read n={lensScore(i, l)} wide />
              </p>
              <Lines idea={i} lens={l} />
            </div>
          ))}
        </div>
        <p className="mt-3.5 text-[14px] text-ink-3">This is a first read by our lab’s model, to help you choose where to look. It is a starting point, and the fourteen-day test in each brief is how you check it. Where we read a source for an answer, the brief links it.</p>
        <div id="order" className="mt-9 max-w-3xl scroll-mt-32">
          <h3 className="text-[18px] font-semibold text-ink">{ORDER_COPY.title}</h3>
          {ORDER_COPY.paras.map((p) => (
            <p key={p} className="mt-3 text-[16.5px] leading-relaxed text-ink-2">
              {p}
            </p>
          ))}
          <p className="mt-3 text-[15px]">
            <a href={hubUrl(IDEA_CHANGES_PATH)} className="text-accent underline underline-offset-2">
              {ORDER_COPY.link}
            </a>
          </p>
        </div>
      </section>

      <Sourced />

      {/* The parts and the demand by field moved to What AI can do (2026-12-05). One line stays, between the two bands, and the address holds for old links. */}
      <section id="asked" aria-label={ASKED_COPY.label} className="scroll-mt-32 py-3">
        <p className="max-w-3xl text-[17.5px] leading-relaxed text-ink-2">
          <strong className="font-semibold text-ink">{ASKED_COPY.label}.</strong> {ASKED_COPY.line}{' '}
          <a href={hubUrl(`${BRIDGE_PATH}#around`)} className="text-accent underline underline-offset-2">
            {ASKED_COPY.link}
          </a>
        </p>
      </section>


      <section aria-labelledby="steps-title" className={`py-14 ${BAND}`}>
        <h2 id="steps-title" className={H2}>
          From a brief to a paying stranger
        </h2>
        <ol className="mt-6 grid gap-7 md:grid-cols-3">
          {[
            ['Bring what you know', 'Your field, the work you have done and what draws you. You choose what counts.'],
            ['Pick a brief', 'Read who pays and why now, then get started with the parts that are ready.'],
            ['Test it small', 'Build a working version, put it in front of buyers with a stop date, and keep the one a stranger pays for.'],
          ].map(([t, d], k) => (
            <li key={t}>
              <h3 className="text-[18px] font-semibold text-ink">
                <span className="font-mono font-medium text-ink-3">{k + 1}. </span>
                {t}
              </h3>
              <p className="mt-1.5 text-[16.5px] text-ink-2">{d}</p>
            </li>
          ))}
        </ol>
        <div id="list" className="mt-10 scroll-mt-32">
          <BriefsByEmail wide place="ideas-list" idPrefix="ideas-list" title={IDEA_FIELDS.includes(b.field) ? `Get ${fieldName(b.field).toLowerCase()} briefs by email` : undefined} interest={IDEA_FIELDS.includes(b.field) ? { field: b.field } : undefined} />
        </div>
      </section>
    </>
  )
}

/** One question's rubric lines for an idea, each as five squares; the build question ends with the parts ready. */
function Lines({ idea, lens }: { idea: Idea; lens: Lens }) {
  return (
    <ul className="mt-2.5 divide-y divide-line border-y border-line text-[15.5px]">
      {IDEA_RUBRIC.filter((r) => r.lens === lens && idea.scores[r.id]).map((r) => (
        <li key={r.id} className="flex items-center justify-between gap-3 py-1.5">
          <span>{lineQuestion(r)}</span>
          <span className="inline-flex shrink-0 items-center gap-2.5 text-[14.5px] text-ink-2">
            {answerWord(idea.scores[r.id])}
            <Pips n={idea.scores[r.id]} />
          </span>
        </li>
      ))}
      {lens === 'F' && (
        <li className="flex items-center justify-between gap-3 py-1.5">
          <span>Parts you can start with today</span>
          <span className="text-[14.5px] text-ink-2">{partsReady(idea)}</span>
        </li>
      )}
    </ul>
  )
}

/* ---------- A brief ---------- */

export const ideaTitle = (i: Idea) => i.name

/** The word beside a ready Stack and Platform on a brief ("free"); absent in an app that already has them (an instance). */
export interface PartPrices {
  stack: string
  platform: string
}

/** The word beside a part that is ready today: its Stack's, Platform's, or free for the open research. */
export const partPrice = (p: Pick<IdeaPart, 'status' | 'path'>, prices?: PartPrices): string | undefined =>
  !prices || p.status !== 'live' || !p.path ? undefined : /^stacks\/[a-z-]+\/$/.test(p.path) ? prices.stack : p.path === 'platform/' ? prices.platform : p.path === 'signal/' ? 'free' : undefined

/**
 * A part the lab has not packaged, on a brief: the link to the one ask form with this part picked. Only where the
 * list is on (the form takes an address) and never on a part the reader brings or that software does not do.
 */
export const WANT_LINK = { ask: 'Tell us you want it', asked: 'You asked for this' }
export const wantHref = (part: string): string => `${BRIDGE_PATH}?want=part-${part}#want`
/**
 * Whether a reader can ask the lab for a part: it is the lab's to make and nothing is published or shipped for it yet.
 * Read from the light slice every page carries; a test holds it to the list of asks (`@stackassay/tracks/asks`).
 */
export const partAskable = (p: Pick<IdeaPart, 'status'> & { id: string }): boolean => p.status !== 'live' && p.status !== 'yours' && p.status !== 'outside' && !bridgePart(p.id).publish.length && !bridgePart(p.id).ship.length

function PartRow({ p, prices, asked }: { p: IdeaPart & { id: string }; prices?: PartPrices; /** The reader asked for this part from this browser. */ asked?: boolean }) {
  const price = partPrice(p, prices)
  const askable = signupEnabled() && partAskable(p)
  // On a phone each part is a stacked block (name, where it comes from, standing): three columns leave a word per line.
  const TD = 'border-b border-line py-3 pr-3 align-top max-sm:block max-sm:border-0 max-sm:py-0.5 max-sm:pr-0'
  return (
    <tr className="max-sm:block max-sm:border-b max-sm:border-line max-sm:py-3">
      <td className={TD}>
        <strong className="font-semibold text-ink">{p.name}</strong>
        <div className="text-[14px] text-ink-3">{p.what}</div>
      </td>
      <td className={`${TD} text-[15px] text-ink-2`}>
        {p.path ? (
          <a href={hubUrl(p.path)} onClick={price ? () => fire('select_content', { content_type: 'idea_part', item_id: p.id, from: 'brief-parts' }) : undefined} className="text-accent underline underline-offset-2">
            {p.from}
          </a>
        ) : (
          p.from
        )}
        {price && <span className="block text-[14px] text-ink-3">{price}</span>}
        {p.status !== 'yours' && p.status !== 'outside' && <PartOfferings part={p.id} />}
      </td>
      <td className={`${TD} text-[15px]`}>
        <Status status={p.status} word={p.word} />
        {askable && (
          <a href={hubUrl(wantHref(p.id))} onClick={() => fire('select_content', { content_type: 'ask', item_id: `part-${p.id}`, from: 'brief-parts' })} className="mt-1 block text-[14.5px] font-medium text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink-3">
            {asked ? WANT_LINK.asked : WANT_LINK.ask}
          </a>
        )}
      </td>
    </tr>
  )
}

/** The released Stacks behind a brief's ready parts, each with the part it plays in that business. Pure. */
export const stacksFor = (i: Idea): { stack: (typeof STACKS)[number]; part: string }[] =>
  ideaParts(i).flatMap((p) => {
    const id = p.status === 'live' ? /^stacks\/([a-z-]+)\/$/.exec(p.path ?? '')?.[1] : undefined
    const stack = STACKS.find((x) => x.id === id)
    return stack && stackOnSale(stack) ? [{ stack, part: p.name }] : []
  })

/** What the help ask says. No promise of a match or a date: we publish software, and the building is another firm's work. */
export const HELP_COPY = {
  ask: 'Do you need help building this?',
  body: 'We are identifying builders and agency partners who work with these parts. Leave your name and address, and we will be in touch when we have one to introduce for this business. We cannot promise a match or a date, and the work would be between you and them.',
  sent: 'Thank you. We will be in touch when we have someone to introduce.',
  note: 'This does not add you to our list.',
}

/**
 * The help form as the inquiry it sends: topic `build`, so the team's inbox files it as a help request from a brief
 * (it went out with no topic until 2026-12-07 and was filed as an enterprise inquiry). The brief is named in the
 * message, with its path. Pure.
 */
export const helpInquiry = (idea: Pick<Idea, 'name' | 'slug'>, f: { name: string; email: string; said: string; website: string }): Inquiry => ({
  name: f.name,
  email: f.email,
  company: '',
  message: `Help building an idea brief: ${idea.name} (ideas/${idea.slug}/).${f.said ? ` ${f.said}` : ''}`,
  website: f.website,
  topic: 'build',
})

/**
 * Under the buy panel, one of two forms at a time: the address that gets each part as it ships (shown first), or, on
 * "Do you need help building this?", a name, an address and an optional note for a builder or an agency.
 */
function StartOrHelp({ idea, help }: { idea: Idea; /** The reader said they do not build yet: the help form comes first. */ help?: boolean }) {
  const endpoint = contactEndpoint()
  const [mode, setMode] = useState<'start' | 'help'>(help ? 'help' : 'start')
  useEffect(() => {
    if (help) setMode('help')
  }, [help])
  const [state, setState] = useState<{ s: 'idle' | 'sending' | 'sent' } | { s: 'error'; error: string }>({ s: 'idle' })
  const known = useKnownWho()
  const FIELD = 'mt-1 w-full rounded border border-line bg-surface px-3 py-2 text-[16px] text-ink'
  const LABEL = 'block text-[15px] font-medium text-ink'
  const SWAP = 'text-left text-[15.5px] font-medium text-accent underline underline-offset-2'
  const H = 'text-[17px] font-semibold text-ink'
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const said = String(f.get('message') ?? '').trim()
    setState({ s: 'sending' })
    const r = await sendInquiry(endpoint!, helpInquiry(idea, { name: String(f.get('name') ?? ''), email: String(f.get('email') ?? ''), said, website: String(f.get('website') ?? '') }))
    if (r.ok) known.remember({ name: String(f.get('name') ?? '') })
    if (r.ok) fire('generate_lead', { method: 'build_help', item: `idea-${idea.slug}`, from: 'brief-start' })
    setState(r.ok ? { s: 'sent' } : { s: 'error', error: r.error })
  }
  if (mode === 'start' || !endpoint)
    return (
      <div className="rounded-md border border-line bg-surface px-5 py-5">
        <h3 className={H}>Start, and get each part as it ships</h3>
        <p className="mt-1 mb-2.5 text-[15px] text-ink-2">Leave an address and we will write when a part this business needs is ready.</p>
        <NotifyForm item={`idea-${idea.slug}`} label="Start" idPrefix="brief-start" place="brief-start" interest={{ idea: idea.slug, build: true }} note={NOTE} />
        {endpoint && (
          <p className="mt-3.5 border-t border-line pt-3.5">
            <button
              type="button"
              onClick={() => {
                fire('select_content', { content_type: 'build_help', item_id: idea.slug, from: 'brief-start' })
                setMode('help')
              }}
              className={SWAP}
            >
              {HELP_COPY.ask}
            </button>
          </p>
        )}
      </div>
    )
  return (
    <div className="rounded-md border border-line bg-surface px-5 py-5">
      <h3 className={H}>{HELP_COPY.ask}</h3>
      <p className="mt-1 text-[15px] text-ink-2">{HELP_COPY.body}</p>
      {state.s === 'sent' ? (
        <p role="status" className="mt-2.5 text-[15px] text-ai">
          {HELP_COPY.sent}
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-3 space-y-2.5">
          <WhoFields id="build-help" ask={[{ key: 'name', label: 'Name', required: true }, { key: 'email', label: 'Email', required: true }]} field={FIELD} label={LABEL} />
          <div>
            <label htmlFor="build-help-message" className={LABEL}>
              What you need (optional)
            </label>
            <textarea id="build-help-message" name="message" maxLength={3000} rows={3} className={FIELD} />
          </div>
          {/* Honeypot: hidden from people and assistive tech. */}
          <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <button type="submit" disabled={state.s === 'sending'} className={PRIMARY}>
            {state.s === 'sending' ? 'Sending' : 'Ask for help'}
          </button>
          {state.s === 'error' && (
            <p role="alert" className="text-[15px] text-warn">
              {state.error}
            </p>
          )}
          <p className="text-[14px] text-ink-3">
            {HELP_COPY.note}{' '}
            <a href={hubUrl('privacy/')} className="text-accent underline">
              How we keep your address
            </a>
          </p>
        </form>
      )}
      <p className="mt-3.5 border-t border-line pt-3.5">
        <button type="button" onClick={() => setMode('start')} className={SWAP}>
          Get each part as it ships instead
        </button>
      </p>
    </div>
  )
}

/**
 * Beside the fourteen-day test: what is ready today for this business. A Stack per ready part with its install line,
 * then Platform, and a plain line on who a Stack suits. Nothing in an app that already has every Stack.
 */
function ReadyToUse({ idea, commerce }: { idea: Idea; commerce: StackCommerce }) {
  const stacks = stacksFor(idea)
  const ROW = 'border-t border-line py-3.5'
  return (
    <aside aria-labelledby="ready-title" className="h-full rounded-md border border-line bg-surface px-5 py-5">
      <h3 id="ready-title" className="text-[18px] font-semibold text-ink">
        Ready to use today
      </h3>
      <p className="mt-1.5 pb-3.5 text-[15px] text-ink-2">
        {stacks.length ? 'Step 3 uses the parts that are ready. Each one is free, open-source software you run with your own model keys.' : 'No Stack is behind this business yet. Platform holds the tests and the review step it needs.'}
      </p>
      {stacks.map(({ stack, part }) => (
        <div key={stack.id} className={ROW}>
          <a href={hubUrl(`stacks/${stack.id}/`)} className="text-[16px] font-semibold text-ink underline underline-offset-2">
            {stack.name} Stack
          </a>
          <p className="mt-0.5 text-[15px] text-ink-2">{part}</p>
          <InstallLine command={stackInstall(stack.id)} className="mt-2.5" />
        </div>
      ))}
      <div className={ROW}>
        <a href={hubUrl('platform/')} className="text-[16px] font-semibold text-ink underline underline-offset-2">
          {commerce.platform.name}
        </a>
        <p className="mt-0.5 text-[15px] text-ink-2">Every Stack, the tests and the review step, run on your own projects from one place.</p>
        <InstallLine command={`npm i -g ${OPEN_SOURCE.platformPackage}`} className="mt-2.5" />
      </div>
      <div className={ROW}>
        <p className="text-[15px] text-ink-2">A Stack is a command-line tool. It suits you if you build with Claude Code or Codex, or work with someone who does. {OPEN_SOURCE.line}</p>
        <SourceLink className="mt-2" />
        <BuildsWith on={`idea:${idea.slug}`} from={`brief-${idea.slug}`} className="mt-3.5" />
      </div>
    </aside>
  )
}

export function IdeaBriefBody({ idea: b, commerce }: { idea: Idea; commerce?: StackCommerce }) {
  // A reader who already has every Stack (an instance) is shown no install lines.
  const sells = commerce && !commerce.included ? commerce : undefined
  const prices: PartPrices | undefined = sells && { stack: 'free', platform: 'free' }
  const person = ideaPerson(b)
  const { read, change, clear } = useReaderRead()
  useSeenBrief(b.slug, read, change)
  const notYet = read.me.builds === 'notyet'
  const ready = partsReady(b)
  const lab = partsMeasured(b)
  const near = ideasNear(b)
  const steps: [string, string, string][] = [
    ['Write the hypothesis', `${b.buyer} will pay for this outcome at about ${leadPrice(b)}.`, 'You'],
    ['Put up one page with a price', 'One narrow slice of the buyer, one price.', 'The machine'],
    ['Do the work for the first three buyers', 'Put it together with the parts that are ready, and do the rest by hand.', 'The machine, then you'],
    ['Hold the spend cap and the stop date', 'A fixed amount for model calls, and fourteen days from the day the page goes up.', 'The machine'],
    ['Read the verdict', 'A stranger pays. Visits and kind words do not count.', 'Your call'],
  ]
  const TILE = 'rounded-md border border-line bg-surface px-5 py-5 sm:px-6'
  const T2 = 'font-display text-[1.55rem] leading-tight font-medium text-ink'
  const H3 = 'text-[18px] font-semibold text-ink'
  const TH = 'border-b border-line py-2 pr-3 text-left text-[14px] font-semibold text-ink-3'
  return (
    <>
      <section aria-labelledby="brief-title" className="lk-blueprint-band grid items-stretch gap-8 pt-8 pb-6 max-lg:mb-0! lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-12 lg:py-10">
        <div className="flex flex-col">
          <h1 id="brief-title" className="font-display text-[2.1rem] leading-[1.12] font-medium text-ink sm:text-[2.5rem]">
            {b.name}
          </h1>
          <p className="mt-4 max-w-2xl text-[19px] leading-relaxed text-ink-2">{b.outcome}</p>
          {/* The brief at a glance, so the words stand level with the person beside them. */}
          <dl className="mt-7 grid gap-x-7 gap-y-4 border-y border-line py-5 sm:grid-cols-3">
            {(
              [
                ['Who pays', b.buyer],
                ['What they pay', `${cap(leadPrice(b))}, ${priceStands(b)}`],
                ['Start now', ready ? `${ready} ${ready === 1 ? 'part is' : 'parts are'} ready today, and the rest are on the way` : 'With a fourteen-day test, while the parts are on the way'],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt className="text-[15px] text-ink-3">{k}</dt>
                <dd className="mt-1 text-[18px] leading-snug text-ink">{v}</dd>
              </div>
            ))}
            <div className="border-t border-line pt-4 sm:col-span-3">
              <dt className="text-[15px] text-ink-3">Why they buy now</dt>
              <dd className="mt-1 text-[18px] leading-snug text-ink">{b.trigger}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap items-center gap-3 pt-7">
            <a href="#experiment" onClick={() => fire('select_content', { content_type: 'cta', item_id: `idea-start-${b.slug}`, from: 'brief-hero' })} className={PRIMARY}>
              Get started now
            </a>
            <a href="#parts" className={SECOND}>
              See the machine it takes
            </a>
          </div>
          <p className="mt-2.5 text-[14px] text-ink-3">Start with a fourteen-day test. We keep building the shared parts for all {TARGET} ideas, so your system gets stronger with each release.</p>
        </div>
        <figure className="w-full self-start overflow-hidden rounded-lg border border-line bg-surface shadow-[0_10px_30px_rgb(22_24_27/0.07)] lg:max-w-[26rem] lg:justify-self-end">
          <img src={faceLgUrl(person.face)} alt="" width={1024} height={1280} className="aspect-[4/4.45] w-full object-cover" style={{ objectPosition: `50% ${FACE_CROP[person.face] ?? '50%'}` }} />
          <figcaption className="px-4.5 pt-3.5 pb-4.5">
            <p className="text-[14px] text-ink-3">
              {person.said ? weekAs(person.who) : `${person.who} could build this`}
            </p>
            {person.said && <p className="mt-0.5 font-display text-[19px] leading-[1.4] font-medium text-ink">{person.said}</p>}
            {ROLE_OF_FACE[person.face] && (
              <p className="mt-2 text-[14px] text-ink-3">
                <a href={hubUrl(`roles/${ROLE_OF_FACE[person.face]}/`)} className="underline decoration-line underline-offset-2 hover:text-ink">
                  How this role is changing
                </a>
              </p>
            )}
          </figcaption>
        </figure>
      </section>

      {/* The brief as tiles across the full width: each section is one tile, and what was a side column sits beside the section it belongs to. */}
      <div className="grid items-stretch gap-4.5 pt-4 lg:grid-cols-12 lg:py-12">
        <section id="who-pays" aria-labelledby="who-pays-title" className={`${TILE} scroll-mt-32 lg:col-span-7`}>
          <h2 id="who-pays-title" className={T2}>
            Who pays, and why now
          </h2>
          <div className="mt-4">
            <Facts
              rows={[
                [
                  'The buyer',
                  <>
                    {b.buyer}
                    <Claim slug={b.slug} id="buyer" c={b.claims?.buyer} />
                  </>,
                ],
                [
                  'Why they buy now',
                  <>
                    {b.trigger}
                    <Claim slug={b.slug} id="trigger" c={b.claims?.trigger} />
                  </>,
                ],
                [
                  'What they pay',
                  <>
                    {cap(b.price)} ({b.claims ? priceStands(b) : 'an estimate, to be sourced'})
                    {b.priceWas && (
                      <span className="mt-1 block text-[15px] text-ink-2">
                        Our first estimate was {b.priceWas}. {b.priceGap} The answers to the three questions below still rest on that first estimate.
                      </span>
                    )}
                    <Claim slug={b.slug} id="price" c={b.claims?.price} />
                    {b.claims && <OutcomeFileLine b={b} />}
                  </>,
                ],
                [
                  'For someone from',
                  b.fields.map((f, k) => (
                    <span key={f}>
                      {k > 0 && ' or '}
                      <a href={hubUrl(`ideas/?field=${f}`)} className="text-accent underline underline-offset-2">
                        {fieldName(f).toLowerCase()}
                      </a>
                    </span>
                  )),
                ],
              ]}
            />
          </div>
        </section>
        <div className="grid gap-4.5 lg:col-span-5">
          <div id="build" className={`${TILE} scroll-mt-32`}>
            <h2 className={H3}>Who could build this</h2>
            <WhoCouldBuild idea={b} read={read} change={change} face={faceUrl} faceClass={FACE} />
          </div>
          {rolesForIdea(b.slug).length > 0 && (
            <div id="roles" className={`${TILE} scroll-mt-32`}>
              <h2 className={H3}>Roles whose jobs answer this</h2>
              <RolesForIdea slug={b.slug} />
            </div>
          )}
          <div className={TILE}>
            <h2 className={H3}>What could sink it</h2>
          <p className="mt-2 text-[15px] text-ink-2">{cap(b.risk).replace(/\.?$/, '.')}</p>
          <Gates slug={b.slug} gates={b.gates} />
          <Claim slug={b.slug} id="rivals" c={b.claims?.rivals} className="mt-2.5" />
          </div>
        </div>

        <div className="grid content-start gap-4.5 lg:col-span-8">
          <section id="questions" aria-labelledby="questions-title" className={`${TILE} scroll-mt-32`}>
            <h2 id="questions-title" className={T2}>
              Three questions to ask first
            </h2>
            <Questions idea={b} read={read} change={change} />
          </section>
          <KeepRead idea={b} read={read} change={change} clear={clear} className={TILE} titleClass={H3} />
        </div>
        <div className="grid content-start gap-4.5 lg:col-span-4">
          <div className={TILE}>
            <h2 className={H3}>Where this stands</h2>
          <p className="mt-2 text-[15px] text-ink-2">
            You can start today. {ready ? `${ready} ${ready === 1 ? 'part is' : 'parts are'} ready` : 'The fourteen-day test needs no parts'}
            {lab ? `, our lab has measured ${lab} more` : ''}, and we are building the rest once, for every idea that needs them.
          </p>
          <ClaimsAtAGlance idea={b} read={read} floorHref={briefBridge(b.slug).rows.length ? `#${BRIEF_BRIDGE_ID}` : undefined} />
          <div className="mt-3.5">
            <a href="#experiment" className={`${PRIMARY} ${SMALL}`}>
              Get started now
            </a>
          </div>
          </div>
          {near.length > 0 && (
            <div className={TILE}>
              <h2 className={H3}>Ideas that need the same parts</h2>
              <ul className="mt-2.5 space-y-2.5">
                {near.map((x) => (
                  <li key={x.slug}>
                    <a href={briefUrl(x)} className="group grid grid-cols-[2.125rem_minmax(0,1fr)] items-center gap-2.5 text-[15px] text-ink">
                      <img src={faceUrl(ideaPerson(x).face)} alt="" loading="lazy" className={`size-[2.125rem] rounded ${FACE}`} />
                      <span className="group-hover:underline">{x.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <BriefBridgeTile slug={b.slug} className={`${TILE} scroll-mt-32 lg:col-span-12`} titleClass={T2} linkClass={`${SECOND} ${SMALL}`} />

        <section id="parts" aria-labelledby="parts-title" className={`${TILE} scroll-mt-32 lg:col-span-12`}>
          <h2 id="parts-title" className={T2}>
            The machine, part by part
          </h2>
          <p className="mt-2 text-[15px] text-ink-2">
            {ready ? `Start with the ${ready} ${ready === 1 ? 'part that is' : 'parts that are'} ready today.` : 'Start with the fourteen-day test while the parts are built.'} {lab ? `Our lab has measured ${lab} more. ` : ''}The rest are shared parts we are building once, for every idea that needs them, and a few are yours to bring. This brief will say when each one ships.
            <FlowNote idea={b} />
          </p>
          <table className="mt-3.5 w-full border-collapse text-[16px]">
            <thead className="max-sm:sr-only">
              <tr>
                <th scope="col" className={TH}>
                  Part
                </th>
                <th scope="col" className={TH}>
                  From Stack Assay
                </th>
                <th scope="col" className={TH}>
                  Standing
                </th>
              </tr>
            </thead>
            <tbody>
              {ideaParts(b).map((p) => (
                <PartRow key={p.id} p={p} prices={prices} asked={read.asks?.[`part-${p.id}`] !== undefined} />
              ))}
            </tbody>
          </table>
        </section>

        <section id="experiment" aria-labelledby="experiment-title" className="scroll-mt-32 pt-6 lg:col-span-12">
          <h2 id="experiment-title" className={H2}>
            Get started now
          </h2>
          <p className="mt-2 max-w-3xl text-[17px] leading-relaxed text-ink-2">
            You do not need the whole machine to learn whether a stranger will pay. Run this fourteen-day test with the parts that are ready, and do the rest by hand. While you test, we keep building the shared parts, once, for every one of the {TARGET} ideas.
          </p>
        </section>
        <div className={`${TILE} ${sells ? 'lg:col-span-5' : 'lg:col-span-7'}`}>
          <p className="font-mono text-[14px] text-ink-3">{fieldName(b.fields[0]).toLowerCase()} / first experiment</p>
          <ol className="mt-2.5 divide-y divide-line border-y border-line">
            {steps.map(([t, d, w], k) => (
              <li key={t} className="grid grid-cols-[1.6rem_minmax(0,1fr)] items-start gap-x-2.5 gap-y-1 py-2.5 sm:grid-cols-[1.6rem_minmax(0,1fr)_auto]">
                <span aria-hidden="true" className="pt-0.5 font-mono text-[14px] text-ink-3">
                  {k + 1}
                </span>
                <div>
                  <b className="font-semibold text-ink">{t}</b>
                  <p className="text-[15.5px] text-ink-2">{d}</p>
                </div>
                <span className={`col-start-2 justify-self-start text-[14px] whitespace-nowrap sm:col-start-3 ${w === 'Your call' ? 'rounded-[3px] bg-highlight px-2 py-0.5 font-semibold text-ink' : 'pt-0.5 text-ink-3'}`}>{w}</span>
              </li>
            ))}
          </ol>
        </div>
        {/* A reader who said they do not build yet meets the help form first, beside the steps, and the Stacks after it. */}
        {sells && (
          <div className={notYet ? 'order-2 lg:col-span-3' : 'lg:col-span-4'}>
            <ReadyToUse idea={b} commerce={sells} />
          </div>
        )}
        <div className={`grid content-start gap-4.5 ${sells ? (notYet ? 'order-1 lg:col-span-4' : 'lg:col-span-3') : 'lg:col-span-5'}`}>
          {notYet && sells && <p className="text-[15px] text-ink-2">{BUILDS_COPY.briefNotYet}</p>}
          <StartOrHelp idea={b} help={notYet} />
          <Pace compact />
        </div>
      </div>

    </>
  )
}

/**
 * On a Stack's or a track's page: the businesses that need the part this page is about, three briefs and the count,
 * so a reader who came for the part can see what it is a part of. Nothing when no published brief needs it.
 */
export function IdeasNeeding({ path, what }: { path: string; what: string }) {
  const all = ideasNeeding(path)
  if (!all.length) return null
  return (
    <BriefsThatNeed
      all={all}
      from={path}
      title={`Businesses that need ${what}`}
      lede={`${all.length === 1 ? 'One published idea brief names' : `${all.length} of the ${IDEAS_PUBLISHED} published idea briefs name`} this as a part of the machine. Each says who pays and what the rest takes.`}
    />
  )
}

/** The parts a Signal read's claims were checked against: the parts that list the read as published work on them. */
export const partsOfRead = (signalId: string): string[] => Object.keys(BRIDGE.parts).filter((id) => IDEA_PARTS[id] && BRIDGE.parts[id].publish.some((o) => o.path === `/signal/${signalId}/`))
/** The published briefs that need one of those parts, in the order of the list. */
export const ideasForRead = (signalId: string): Idea[] => {
  const parts = partsOfRead(signalId)
  return IDEAS.filter((i) => i.parts.some((p) => parts.includes(p)))
}
const lower = (x: string) => x.charAt(0).toLowerCase() + x.slice(1)

/** The Businesses section on a Signal read. Every sentence is a function of what the claims and the briefs say. */
export const READ_MEETS_COPY = {
  title: 'Where this read meets a business',
  lede: (claims: number) =>
    `${claims === 1 ? 'One claim in this read is' : `${claims} claims in this read are`} about work in a field we have idea briefs for. Each field is listed with its claims and its briefs. Where a brief names a task of the kind a claim is about, the task is quoted in the brief’s own words. The link comes from what the claim and the brief say. It does not predict what the trend does to a business.`,
  // A field's name mid-sentence: "software", and "IT and security" as it is.
  field: (field: string, claims: number) => `${claims === 1 ? 'One claim' : `${claims} claims`} about ${/^[A-Z][a-z]/.test(fieldName(field)) ? lower(fieldName(field)) : fieldName(field)}`,
  call: 'Our call is',
  about: (row: string) => `It is about ${lower(row)}.`,
  task: (claims: number, row: string, words: string) => `${claims === 1 ? 'A claim here is' : `${claims} claims here are`} about ${lower(row)}, and this brief’s task is “${words}”.`,
  partsTitle: 'Businesses that need what this read checked',
}

/**
 * On a Signal read: where the read meets a business. First by what the claims say (a claim about a field beside
 * the briefs in that field, with a brief's own task quoted where it is of the kind the claim is about), then the
 * briefs that need a part the read's claims were checked against. Nothing when neither lists a brief.
 */
export function IdeasForRead({ signalId }: { signalId: string }) {
  const meets = readMeetsBriefs(signalId)
  const all = ideasForRead(signalId)
  const names = partsOfRead(signalId).filter((p) => all.some((i) => i.parts.includes(p))).map((p) => lower(IDEA_PARTS[p].name))
  const from = `signal/${signalId}/`
  const parts = all.length ? (
    <BriefsThatNeed
      all={all}
      from={from}
      id={meets.length ? 'ideas-parts' : 'ideas'}
      title={READ_MEETS_COPY.partsTitle}
      lede={`${all.length === 1 ? 'One published idea brief needs' : `${all.length} of the ${IDEAS_PUBLISHED} published idea briefs need`} a part this read’s claims were checked against: ${names.join(', ')}. The shared part is the only link between the read and ${meets.length ? 'these briefs' : 'a brief'}. Each brief says who pays and what the rest takes.`}
    />
  ) : null
  if (!meets.length) return parts
  const claims = new Set(meets.flatMap((m) => m.claims.map((c) => c.id))).size
  return (
    <>
      <section id="ideas" aria-labelledby="read-meets-title" className="mt-12 scroll-mt-32">
        <h2 id="read-meets-title" className="font-display text-[1.75rem] font-medium text-ink sm:text-[2.1rem]">
          {READ_MEETS_COPY.title}
        </h2>
        <p className={LEDE}>{READ_MEETS_COPY.lede(claims)}</p>
        {meets.map((m) => (
          <div key={m.field} className="mt-8">
            <h3 className="font-serif text-[1.3rem] leading-snug text-ink">{READ_MEETS_COPY.field(m.field, m.claims.length)}</h3>
            <ul className="mt-2 max-w-3xl divide-y divide-line border-y border-line">
              {m.claims.map((c) => {
                const route = SIGNAL_ROUTES.find((r) => r.id === c.route)!
                const rows = BRIDGE_ROWS.filter((r) => c.bears?.rows.includes(r.id))
                return (
                  <li key={c.id} className="py-2.5 text-[16px] leading-relaxed text-ink">
                    {c.text}{' '}
                    <span className="text-ink-2">
                      {READ_MEETS_COPY.call}{' '}
                      <a href={`#${route.id}`} className="text-accent underline underline-offset-2">
                        {route.label}
                      </a>
                      .{rows.map((r) => ` ${READ_MEETS_COPY.about(r.name)}`)}
                    </span>
                  </li>
                )
              })}
            </ul>
            <ul className="mt-4 grid gap-3 lg:grid-cols-3">
              {m.briefs.map(({ idea: i, tasks }) => (
                <li key={i.slug}>
                  <a href={hubUrl(`ideas/${i.slug}/`)} onClick={() => fire('select_content', { content_type: 'idea', item_id: i.slug, from })} className="grid h-full grid-cols-[3.25rem_minmax(0,1fr)] items-start gap-3.5 rounded-md border border-line bg-surface p-4 hover:border-ink-3">
                    <img src={faceUrl(ideaPerson(i).face)} alt="" loading="lazy" className={`size-[3.25rem] rounded ${FACE}`} />
                    <span>
                      <span className="block text-[17px] leading-snug font-semibold text-ink">{i.name}</span>
                      <span className="mt-1 block text-[15px] leading-snug text-ink-2">
                        {i.buyer} would pay {leadPrice(i)}.
                      </span>
                      {tasks.map((t) => (
                        <span key={t.row} className="mt-2 block text-[14.5px] leading-snug text-ink-2">
                          {READ_MEETS_COPY.task(t.claims.length, t.rowName, t.words)}
                        </span>
                      ))}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      {parts}
    </>
  )
}

function BriefsThatNeed({ all, from, title, lede, id = 'ideas' }: { all: Idea[]; from: string; title: string; lede: string; id?: string }) {
  return (
    <section id={id} aria-labelledby="ideas-needing-title" className="mt-12 scroll-mt-32">
      <h2 id="ideas-needing-title" className="font-display text-[1.75rem] font-medium text-ink sm:text-[2.1rem]">
        {title}
      </h2>
      <p className={LEDE}>{lede}</p>
      <ul className="mt-5 grid gap-3 lg:grid-cols-3">
        {all.slice(0, 3).map((i) => (
          <li key={i.slug}>
            <a href={hubUrl(`ideas/${i.slug}/`)} onClick={() => fire('select_content', { content_type: 'idea', item_id: i.slug, from })} className="grid h-full grid-cols-[3.25rem_minmax(0,1fr)] items-start gap-3.5 rounded-md border border-line bg-surface p-4 hover:border-ink-3">
              <img src={faceUrl(ideaPerson(i).face)} alt="" loading="lazy" className={`size-[3.25rem] rounded ${FACE}`} />
              <span>
                <span className="block text-[17px] leading-snug font-semibold text-ink">{i.name}</span>
                <span className="mt-1 block text-[15px] leading-snug text-ink-2">
                  {i.buyer} would pay {leadPrice(i)}.
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[16px]">
      <span className="flex flex-wrap gap-x-6 gap-y-1.5">
        <a href={hubUrl('ideas/')} className="text-accent underline underline-offset-2">
          Browse every idea brief
        </a>
        <a href={hubUrl(`${BRIDGE_PATH}#around`)} className="text-accent underline underline-offset-2">
          See what a model does alone, and what gets built around it
        </a>
      </span>
      </p>
    </section>
  )
}
