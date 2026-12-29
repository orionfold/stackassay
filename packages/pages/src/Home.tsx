import { ActionLink, TrackMarker } from '@stackassay/lab-kit'
import { releasesFor, stackInstall, SIGNAL_ROUTES, SIGNALS, stackOnSale, STACKS, TRACKS, type Signal, type Stack } from '@stackassay/tracks'
import { BookOpen, ExternalLink, Layers, Lightbulb, Newspaper, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { CommerceProvider, type StackCommerce } from './commerce'
import { hubUrl, experimentsRun } from './links'
import { SHOT_CANVAS, StackShot, stackPage } from './Stacks'

/**
 * The home page after the hero (2026-11-23): the flywheel in alternating bands. Why (trends, as clippings from the
 * sources the stories cite), the tracks those trends feed, five findings from them, the Stacks built from them, Inform
 * my stack (Assay Platform's flagship), and the latest stories. The app passes the content (ADR 0039: pages take
 * content as props) and fills the Stacks' commerce slots.
 */

/** A source the lab stories cite (`content/stories/citations.json`). */
export interface Citation {
  id: string
  who: string
  title: string
  url: string
  date: string
  kind: string
  quote?: string
  values?: Record<string, string>
}

export interface Trend {
  /** The trend in a few words, ours. */
  trend: string
  /** Citation id; the clipping shows its outlet, headline, date and link. */
  cite: string
  /** The outlet's name as set on the clipping, when `who` is a long author list. */
  masthead?: string
  /** A short line from the source: its `quote`, or a sentence built only from its `values` (keys listed in `uses`). */
  pull?: string
  uses?: string[]
  /** Why a team building with AI should care, ours. */
  why: string
  /** The track this trend feeds. */
  track: string
  /** The Signal read of this trend, once the lab has read it; without one the trend is being watched. */
  read?: string
}

/** One story card. */
export interface StoryCard {
  href: string
  img: string
  when: string
  date: string
  title: string
  subtitle: string
}

export interface HomeContent {
  /** The trends, each with its citation resolved. */
  trends: (Trend & { source: Citation })[]
  /** Five findings: track id and the finding's index on the track. */
  findings: { track: string; index: number }[]
  /** Inform's worked examples (the first three are listed). */
  examples: { id: string; label: string; summary: string; tracks: string[] }[]
  /** The stories, newest first (the first three are shown). */
  stories: StoryCard[]
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "5 Nov 2026", "Feb 2026" or "2026", as precise as the source's date. */
export function clipDate(d: string): string {
  const [y, m, day] = d.split('-')
  if (!m) return y
  return `${day ? `${Number(day)} ` : ''}${MONTHS[Number(m) - 1]} ${y}`
}

/** The tracks the trends feed, in the order they first appear. */
export const trendTracks = (trends: Trend[]): string[] => [...new Set(trends.map((t) => t.track))]

const BAND = 'bg-surface shadow-[0_0_0_100vmax_var(--color-surface)] [clip-path:inset(0_-100vmax)]'
const trackOf = (id: string) => TRACKS.find((t) => t.id === id)!
const trackUrl = (id: string) => hubUrl(`tracks/${id}/`)

function Band({ id, title, intro, more, band, children }: { id: string; title: string; intro: ReactNode; more?: ReactNode; band: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-32 py-16 ${band ? BAND : ''}`}>
      <header className="mb-9 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div className="max-w-3xl">
          <h2 id={`${id}-title`} className="font-display text-[1.9rem] leading-[1.15] font-medium text-ink sm:text-[2.3rem]">
            {title}
          </h2>
          <p className="mt-3 text-[17.5px] leading-relaxed text-ink-2">{intro}</p>
        </div>
        {more}
      </header>
      {children}
    </section>
  )
}

/**
 * Lab first (2026-12-28): what the lab found, the Stacks built on it, then `afterStacks` (the public site's Assay
 * Platform band), Inform and the stories; the trends and the tracks they feed close it, as the reason the lab exists.
 */
export function HomeFlywheel({ content, commerce, afterStacks }: { content: HomeContent; commerce: StackCommerce; afterStacks?: ReactNode }) {
  return (
    <CommerceProvider commerce={commerce}>
      <HomeFindings findings={content.findings} />
      <HomeStacks />
      {afterStacks}
      <InformFlagship examples={content.examples} />
      <LatestStories stories={content.stories} />
      <Trends trends={content.trends} />
      <TrendTracks trends={content.trends} />
    </CommerceProvider>
  )
}

/* ---------- Why: the trends, as clippings ---------- */

/** The trends the lab has read claim by claim, newest first, and the ones it is watching (a trend whose read exists is shown as its read). */
export function trendStates<T extends Trend>(trends: T[], reads: Signal[] = SIGNALS): { read: Signal[]; watching: T[] } {
  const ids = new Set(reads.map((s) => s.id))
  return { read: [...reads].sort((a, b) => b.date.localeCompare(a.date)), watching: trends.filter((t) => !t.read || !ids.has(t.read)) }
}

function Trends({ trends }: { trends: HomeContent['trends'] }) {
  const { read, watching } = trendStates(trends)
  return (
    <Band
      id="why"
      band
      title="Why now: what is moving in AI"
      intro="These trends are changing how teams build with AI. The lab has read the first ones claim by claim, and every claim has a call. The rest we are watching, and they decide which stacks we measure next."
    >
      {read.length > 0 && (
        <>
          <h3 className="font-display text-[1.3rem] font-medium text-ink">Read by the lab</h3>
          <ul className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {read.map((s) => (
              <ReadClipping key={s.id} read={s} />
            ))}
          </ul>
          <h3 className="mt-10 font-display text-[1.3rem] font-medium text-ink">Watching</h3>
        </>
      )}
      <ul className={`grid gap-5 md:grid-cols-2 xl:grid-cols-3 ${read.length > 0 ? 'mt-4' : ''}`}>
        {watching.map((t) => (
          <Clipping key={t.cite} trend={t} />
        ))}
      </ul>
      <p className="mt-6 text-[14px] text-ink-3">Headlines and quoted words are the publishers’ own, linked to the original. The figures are theirs, in our words; the lines on why each matters and every call are ours.</p>
    </Band>
  )
}

/**
 * A trend the lab has read, set like a clipping: what the trend is and when, our headline for the read, the finding
 * that leads it, how its claims split across the four calls, and the link to the read.
 */
export function ReadClipping({ read: s }: { read: Signal }) {
  const href = hubUrl(`signal/${s.id}/`)
  return (
    <li className="flex flex-col rounded-[3px] border border-line bg-white px-5 pt-4 pb-5 shadow-[0_1px_2px_rgb(22_24_27/0.06)]">
      <div className="flex items-baseline justify-between gap-3 border-b-[3px] border-double border-ink/70 pb-2">
        <span className="font-display text-[17px] font-semibold tracking-[0.01em] text-ink">{s.title}</span>
        <time dateTime={s.date} className="shrink-0 text-[13px] text-ink-3">
          {clipDate(s.date)}
        </time>
      </div>
      <p className="mt-3 text-[13.5px] font-medium text-ink-3">
        {s.claims.length} claims from {s.posts.length} sources, each with a call
      </p>
      <h3 className="mt-1 font-display text-[1.28rem] leading-snug font-medium text-ink">
        <a href={href} className="hover:underline">
          {s.headline}
        </a>
      </h3>
      <p className="mt-3 pb-4 text-[15.5px] leading-relaxed text-ink-2">{s.lede.at(-1)}</p>
      <dl className="mt-auto grid grid-cols-4 gap-3 border-t border-line pt-3">
        {SIGNAL_ROUTES.map((r) => (
          <div key={r.id}>
            <dt className="text-[13.5px] text-ink-3">{r.label}</dt>
            <dd className="font-mono text-[1.15rem] text-ink">{s.claims.filter((c) => c.route === r.id).length}</dd>
          </div>
        ))}
      </dl>
      <div className="pt-4 text-[14px]">
        <a href={href} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink" aria-label={`Read the calls: ${s.headline}`}>
          Read the calls
        </a>
      </div>
    </li>
  )
}

/**
 * One trend as a newspaper clipping: masthead and date, our few words, the source's headline, its quote or figures, why
 * it matters, then the track it feeds and the source link. `children` sits under the why line: an app adds its own
 * lines there (Assay Platform: why this trend touches you, and what the lab found).
 */
export function Clipping({ trend: t, children }: { trend: HomeContent['trends'][number]; children?: ReactNode }) {
  const c = t.source
  const track = trackOf(t.track)
  // A quote is the source's words, in quotation marks and italic; a number line is ours, built from the source's figures.
  const quote = !t.pull && c.quote ? `“${c.quote}”` : undefined
  return (
    <li className="flex flex-col rounded-[3px] border border-line bg-white px-5 pt-4 pb-5 shadow-[0_1px_2px_rgb(22_24_27/0.06)]">
      <div className="flex items-baseline justify-between gap-3 border-b-[3px] border-double border-ink/70 pb-2">
        <span className="font-display text-[17px] font-semibold tracking-[0.01em] text-ink">{t.masthead ?? c.who}</span>
        <time dateTime={c.date} className="shrink-0 text-[13px] text-ink-3">
          {clipDate(c.date)}
        </time>
      </div>
      <p className="mt-3 text-[13.5px] font-medium text-ink-3">{t.trend}</p>
      <h3 className="mt-1 font-display text-[1.28rem] leading-snug font-medium text-ink">
        <a href={c.url} target="_blank" rel="noopener" className="hover:underline">
          {c.title}
        </a>
      </h3>
      {quote && <p className="mt-3 font-display text-[16px] leading-relaxed text-ink-2 italic">{quote}</p>}
      {t.pull && <p className="mt-3 text-[15.5px] leading-relaxed font-medium text-ink">{t.pull}</p>}
      <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{t.why}</p>
      {children}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-[14px]">
        <a href={trackUrl(track.id)} className="inline-flex items-center gap-2 text-ink-2 hover:text-ink hover:underline">
          <TrackMarker color={track.accent} size={8} />
          {track.title} track
        </a>
        <a href={c.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-ink-3 hover:text-ink" aria-label={`Read the source: ${c.title}`}>
          <ExternalLink aria-hidden="true" size={14} strokeWidth={1.75} />
          Source
        </a>
      </div>
    </li>
  )
}

/* ---------- The tracks those trends feed ---------- */

function TrendTracks({ trends }: { trends: Trend[] }) {
  const ids = trendTracks(trends)
  return (
    <Band
      id="tracks"
      band={false}
      title="From trends to tracks"
      intro={`A track is one area of AI we study end to end. It covers the research, the players, a lab that runs the options on real tasks, and the stack we would build on. These ${ids.length} tracks answer the trends above; ${TRACKS.length} are live so far.`}
      more={
        <ActionLink href={hubUrl('tracks/')} icon={Layers}>
          All {TRACKS.length} tracks
        </ActionLink>
      }
    >
      <ul className="grid gap-6 lg:grid-cols-3">
        {ids.map((id) => {
          const t = trackOf(id)
          const fed = trends.filter((x) => x.track === id)
          return (
            <li key={id} className="flex flex-col">
              <a href={trackUrl(id)} tabIndex={-1} aria-hidden="true" className="block overflow-hidden rounded-md border border-line bg-white hover:opacity-90">
                <img src={hubUrl(`explainers/${id}.png`)} alt="" loading="lazy" decoding="async" className="aspect-[16/10] h-auto w-full object-cover" />
              </a>
              <p className="mt-4 flex items-center gap-2 text-[14px] text-ink-3">
                <TrackMarker color={t.accent} />
                Track {TRACKS.indexOf(t) + 1}, {experimentsRun(t)}
              </p>
              <h3 className="mt-1 font-display text-[1.5rem] leading-tight font-medium text-ink">
                <a href={trackUrl(id)} className="hover:underline">
                  {t.title}
                </a>
              </h3>
              <p className="mt-1 text-[16px] text-ink-3">{t.tagline}</p>
              <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">Answers: {fed.map((x) => x.trend.toLowerCase()).join('; ')}.</p>
              <div className="mt-auto pt-4">
                <ActionLink href={trackUrl(id)} icon={BookOpen}>
                  Read the assay
                </ActionLink>
              </div>
            </li>
          )
        })}
      </ul>
    </Band>
  )
}

/* ---------- Five findings ---------- */

function HomeFindings({ findings }: { findings: HomeContent['findings'] }) {
  return (
    <Band
      id="findings"
      band
      title="What the lab found"
      intro="Five results from those tracks, each from runs we recorded and publish with the traces. Several cut against what the market sells."
      more={
        <ActionLink href={hubUrl('findings/')} icon={Lightbulb}>
          All findings
        </ActionLink>
      }
    >
      <ol className="grid gap-x-10 border-t border-line md:grid-cols-2">
        {findings.map(({ track, index }, i) => {
          const t = trackOf(track)
          const f = t.findings[index]
          return (
            <li key={`${track}-${index}`} className={`grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 border-b border-line py-6 ${i === findings.length - 1 ? 'md:col-span-2' : ''}`}>
              <span className="font-display text-[1.6rem] leading-none text-ink-3">{i + 1}</span>
              <div>
                <h3 className="font-display text-[1.22rem] leading-snug font-medium text-ink">
                  <a href={`${trackUrl(track)}#found`} className="hover:underline">
                    {f.title}
                  </a>
                </h3>
                <p className="mt-2 line-clamp-3 text-[15.5px] leading-relaxed text-ink-2">{f.body}</p>
                <p className="mt-2 flex items-center gap-2 text-[14px] text-ink-3">
                  <TrackMarker color={t.accent} size={8} />
                  {t.title} track
                </p>
              </div>
            </li>
          )
        })}
      </ol>
    </Band>
  )
}

/* ---------- The latest stories ---------- */

function LatestStories({ stories }: { stories: StoryCard[] }) {
  const cards = stories.slice(0, 3)
  return (
    <Band
      id="stories"
      band={false}
      title="The latest stories"
      intro="Each story follows one trend from the outside evidence to what our lab measured, and to the Stack we built from it. Every one is also a PDF and a Markdown file."
      more={
        <ActionLink href={hubUrl('stories/')} icon={Newspaper}>
          All stories
        </ActionLink>
      }
    >
      <ul className="grid gap-6 lg:grid-cols-3">
        {cards.map((s) => (
          <li key={s.href} className="flex flex-col">
            <a href={s.href} tabIndex={-1} aria-hidden="true" className="block overflow-hidden rounded-md border border-line bg-white hover:opacity-90">
              <img src={s.img} alt="" loading="lazy" decoding="async" className="aspect-[16/10] h-auto w-full object-cover" />
            </a>
            <p className="mt-4 text-[14px] text-ink-3">{s.when}</p>
            <h3 className="mt-1 font-display text-[1.32rem] leading-snug font-medium text-ink">
              <a href={s.href} className="hover:underline">
                {s.title}
              </a>
            </h3>
            <p className="mt-2 line-clamp-4 text-[15.5px] leading-relaxed text-ink-2">{s.subtitle}</p>
          </li>
        ))}
      </ul>
    </Band>
  )
}

/* ---------- The Stacks ---------- */

const latestRelease = (s: Stack) => releasesFor(s.id)?.releases[0]?.date ?? s.asOf

function HomeStacks() {
  const stacks = [...STACKS].sort((a, b) => latestRelease(b).localeCompare(latestRelease(a))).slice(0, 3)
  return (
    <Band
      id="stacks"
      band={false}
      title="Stacks: build on what won, and keep up"
      intro="When a track’s results hold, we ship the stack that won as a Stack. That is code you own, run in your own CI with your own model key. Each one is free and open source, ran as an arm in its own lab before it was released, carries the recorder and grader so you can measure it on your tasks, and moves when the lab measures something better, so you pull an update instead of starting over."
      more={
        <ActionLink href={hubUrl('stacks/')} icon={Layers}>
          All Stacks
        </ActionLink>
      }
    >
      <ul className="grid gap-6 lg:grid-cols-3">
        {stacks.map((s) => {
          const t = trackOf(s.track)
          return (
            <li key={s.id} className="flex flex-col rounded-md border border-line bg-surface p-5">
              <a href={stackPage(s.id)} tabIndex={-1} aria-hidden="true" className={`${SHOT_CANVAS} hover:opacity-90`}>
                <StackShot stack={s} />
              </a>
              <p className="mt-4 flex items-center gap-2 text-[14px] text-ink-3">
                <TrackMarker color={t.accent} size={8} />
                From the {t.title.toLowerCase()} track
              </p>
              <h3 className="mt-1 font-display text-[1.5rem] leading-tight font-medium text-ink">
                <a href={stackPage(s.id)} className="hover:underline">
                  {s.name} Stack
                </a>
              </h3>
              {s.pitch && <p className="mt-2 text-[16.5px] leading-snug font-medium text-ink">{s.pitch.headline}</p>}
              <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{s.summary}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-ink">{s.keyResult}</p>
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                <a href={stackPage(s.id)} className="rounded border border-line bg-surface px-4 py-2.5 text-[16px] font-medium text-ink hover:border-ink-3">
                  See details
                </a>
                {stackOnSale(s) && <code className="rounded bg-surface-2 px-2 py-1 font-mono text-[13.5px] break-all text-ink">{stackInstall(s.id)}</code>}
              </div>
            </li>
          )
        })}
      </ul>
    </Band>
  )
}

/* ---------- Inform, Assay Platform's flagship ---------- */

const INFORM_STEPS = [
  { title: 'Describe the business', body: 'What it sells, to whom, the stage it is at and what comes next. Point it at the project if there is one.' },
  { title: 'It reads what you run', body: 'A scan of the code finds the tech in use now, and each stage of the business is matched to what it will need.' },
  { title: 'A stack where every pick cites a result', body: 'Each recommendation points at a finding the lab measured, and code checks every pick before you see it.' },
]

function InformFlagship({ examples: all }: { examples: HomeContent['examples'] }) {
  const examples = all.slice(0, 3)
  return (
    <Band
      id="inform"
      band
      title="Inform: the lab, applied to your project"
      intro="Part of Assay Platform. It turns everything above into a recommendation for one business: your project in, a stack out, with the evidence behind each pick."
    >
      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <ol className="space-y-6">
          {INFORM_STEPS.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3">
              <span className="font-display text-[1.6rem] leading-none text-ink-3">{i + 1}</span>
              <div>
                <h3 className="font-display text-[1.25rem] leading-snug font-medium text-ink">{s.title}</h3>
                <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{s.body}</p>
              </div>
            </li>
          ))}
          <li className="flex flex-wrap items-center gap-3 pl-[2.25rem] sm:pl-[3rem]">
            <a href={hubUrl('inform-my-stack/')} className="inline-flex items-center gap-2 rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-bg hover:opacity-85">
              <Sparkles aria-hidden="true" size={16} strokeWidth={1.75} />
              See worked examples
            </a>
            <a href={hubUrl('platform/')} className="rounded border border-line bg-surface px-4 py-2.5 text-[16px] font-medium text-ink hover:border-ink-3">
              About Assay Platform
            </a>
          </li>
        </ol>
        <div className="rounded-md border border-line bg-bg p-5">
          <h3 className="font-semibold text-ink">Recorded runs on {all.length} worked examples</h3>
          <p className="mt-1 text-[15px] text-ink-3">Made-up businesses across every track, each run through the real engine.</p>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {examples.map((p) => (
              <li key={p.id} className="flex items-start gap-3 py-3">
                <span className="mt-1.5 flex shrink-0 gap-1">
                  {p.tracks.map((id) => (
                    <TrackMarker key={id} color={trackOf(id).accent} size={8} />
                  ))}
                </span>
                <div>
                  <p className="text-[15.5px] font-medium text-ink">{p.label}</p>
                  <p className="mt-0.5 line-clamp-2 text-[14.5px] leading-relaxed text-ink-2">{p.summary}</p>
                </div>
              </li>
            ))}
          </ul>
          <a href={hubUrl('inform-my-stack/')} className="mt-3 inline-block text-[15px] text-ink-2 hover:text-ink hover:underline">
            And {all.length - examples.length} more on the Inform page
          </a>
        </div>
      </div>
    </Band>
  )
}
