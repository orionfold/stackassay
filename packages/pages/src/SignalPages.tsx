/**
 * Signal as page bodies (ADR 0039): the desk at /signal/ and a page per read at /signal/<id>/, shared by the site and
 * Assay Platform so the two cannot drift. A read takes a trend the feed is arguing about, breaks it into claims, gives
 * each a verdict from recorded runs (the claims ledger's rule) and gives it one of four calls. The app fills
 * `actions`, the next step under the close: on the site the worked example and the Stacks, in Platform the owner's
 * own runs.
 */
import { Code, ListAsk, Panel, signupEnabled, YouMark, type Verdict } from '@stackassay/lab-kit'
import { RECORD_WORDS, SIGNAL_ROUTES, SIGNALS, SOURCE_KIND_WORDS, TRACKS, TRENDS, recordReading, type Signal, type SignalClaim, type SignalRoute } from '@stackassay/tracks'
import { useEffect, type ReactNode } from 'react'
import { ClaimMap } from './ClaimMap'
import { SelectionBar } from './SelectionBar'
import { VerdictPill } from './ClaimsLedger'
import { Explainers } from './Explainers'
import { IdeasForRead, ideasForRead } from './Ideas'
import { hubUrl } from './links'
import { ASK_HERE_COPY, AskHere } from './AskHere'
import { HERO_P, ProductHero } from './ProductHero'
import { CallIcon, RECORD_ICONS } from './signal-icons'
import { claimAnchor, claimRef, claimStood, KeepButton, LinkButton, YourCall, YourCalls } from './ReaderKeep'
import { CallSorter, SignalExplainer, TrialNoise } from './SignalExtras'

export const SIGNAL_TITLE = 'Signal'
/** The reader's own read: the section and its item in the On this page bar. */
export const SIGNAL_OWN_READ = 'Your own read'
export const SIGNAL_SUB = 'What the feed is arguing about, assayed.'
export const SIGNAL_LEDE =
  'Every few weeks a letter, a benchmark or a launch takes over your feed and tells you to change your plans. Most of it does not touch what you are building. Signal breaks each one into claims you can test, notes who gains if you believe them, and sets each claim beside runs our lab has recorded. In the first read, a team of three agents cost 3.8 times as much as one, on tasks one agent could finish.'
export const SIGNAL_CLOSE =
  'Every claim gets one of four calls. Ignore, watch, test, decide. The tests are ones you can run on your own tasks, and a verdict changes only when a recorded run changes it.'

export const SIGNAL_PLUGIN_TITLE = 'Make the call on the next post yourself'
export const SIGNAL_PLUGIN_LEDE =
  'The next post telling you to change your AI plans will arrive before our read of it does. Paste the link into Claude Code or Codex, and the free Signal plugin gives each claim a call for the repo you are in. Every verdict names a recorded run in our public ledger, so you can check it instead of trusting the thread. No key and no account, and nothing about your repo leaves your machine.'
export const SIGNAL_PLUGIN_CLOSE = 'The plugin reads against our public runs. Assay Platform checks every sheet in code and reads against your own runs too.'
export const SIGNAL_PLUGIN_REPO = 'https://github.com/orionfold/stackassay-plugins'
/** The install lines, tried from a clean setup of each tool on 2026-11-29. */
export const SIGNAL_PLUGIN_INSTALL: { tool: string; lines: string }[] = [
  { tool: 'Claude Code', lines: 'claude plugin marketplace add orionfold/stackassay-plugins\nclaude plugin install stackassay@stackassay' },
  { tool: 'Codex', lines: 'codex plugin marketplace add orionfold/stackassay-plugins\ncodex plugin add stackassay@stackassay' },
]

export const signalPath = (id: string) => `signal/${id}/`

const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
const withCall = (s: Signal, r: SignalRoute) => s.claims.filter((c) => c.route === r)
/** True when every source in the read is a post on X. */
/** A record reading's icon (RECORD_ICONS), inline before its words. */
function RecordIcon({ reading }: { reading: keyof typeof RECORD_ICONS }) {
  const Icon = RECORD_ICONS[reading]
  return <Icon aria-hidden="true" size={16} strokeWidth={1.75} className="mr-1.5 inline-block -translate-y-px text-ink-2" />
}

const onX = (s: Signal) => s.posts.every((p) => !p.where)
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** The local contents list of a read: what happened, then each call that holds a claim, then the posts. */
export function signalNav(s: Signal): { id: string; label: string }[] {
  return [
    { id: 'happened', label: 'What happened' },
    ...SIGNAL_ROUTES.filter((r) => withCall(s, r.id).length).map((r) => ({ id: r.id, label: `${r.label} (${withCall(s, r.id).length})` })),
    ...(s.explain?.noise ? [{ id: 'noise', label: 'One point, or noise?' }] : []),
    ...(s.explain?.track ? [{ id: 'explainers', label: 'Step by step' }] : []),
    { id: 'posts', label: onX(s) ? 'The posts' : 'The sources' },
    ...(ideasForRead(s.id).length ? [{ id: 'ideas', label: 'Businesses' }] : []),
    { id: 'next', label: SIGNAL_OWN_READ },
  ]
}

function ClaimRow({ claim, signal }: { claim: SignalClaim; signal: Signal }) {
  const posts = claim.saidBy.map((id) => signal.posts.find((p) => p.id === id)!).filter(Boolean)
  const reading = recordReading(signal, claim)
  const ref = claimRef(signal.id, claim.id)
  const from = `signal-${signal.id}`
  return (
    <li id={claimAnchor(claim.id)} className="scroll-mt-32 grid gap-x-8 gap-y-3 py-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div>
        <h3 className="font-serif text-[1.3rem] leading-snug text-ink">{claim.text}</h3>
        <p className="mt-2 text-[14.5px] text-ink-2">
          {onX(signal) ? 'Posted by' : 'Stated by'}{' '}
          {posts.map((p, i) => (
            <span key={p.id}>
              {i > 0 && (i === posts.length - 1 ? ' and ' : ', ')}
              <a href={p.url} className="underline decoration-line underline-offset-4 hover:decoration-ink">
                {p.author}
              </a>
            </span>
          ))}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <VerdictPill verdict={claim.verdict as Verdict} />
          <KeepButton refId={ref} words={claim.text} what="claim" from={from} />
          <LinkButton anchor={claimAnchor(claim.id)} what="claim" item={`claim-${signal.id}-${claim.id}`} from={from} />
        </div>
      </div>
      <div className="text-[16.5px] leading-relaxed text-ink-2">
        <p>{claim.ourEvidence}</p>
        {claim.experiment && <p className="mt-1.5 text-[14px] text-ink-3">Recorded in {claim.experiment}</p>}
        {/* The lab has run nothing on it: one press asks it to (train D). */}
        {claim.verdict === 'untested' && <AskHere askKey={`run-${signal.id}-${claim.id}`} label={ASK_HERE_COPY.run} from={from} className="mt-2" />}
        {claim.record && reading && (
          <div className="mt-3">
            <p>
              <RecordIcon reading={reading} />
              <span className="font-semibold text-ink">The public record, {RECORD_WORDS[reading].label.toLowerCase()}.</span> {claim.record.says}
            </p>
            {(['for', 'against'] as const).map(
              (side) =>
                claim.record![side].length > 0 && (
                  <p key={side} className="mt-1.5 text-[14px] text-ink-3">
                    {side === 'for' ? 'For' : 'Against'}:{' '}
                    {claim.record![side].map((id, i) => {
                      const p = signal.posts.find((x) => x.id === id)!
                      return (
                        <span key={id}>
                          {i > 0 && ', '}
                          <a href={p.url} className="underline decoration-line underline-offset-4 hover:decoration-ink">
                            {p.author}
                          </a>{' '}
                          ({SOURCE_KIND_WORDS[p.kind!]})
                        </span>
                      )
                    })}
                  </p>
                ),
            )}
          </div>
        )}
        <p className="mt-3 text-ink">{claim.why}</p>
        {claim.next && (
          <p className="mt-3">
            <a href={hubUrl(claim.next.path)} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
              {claim.next.label}
            </a>
          </p>
        )}
        <YourCall refId={ref} ours={claim.route} stood={claimStood(signal, claim)} from={from} />
      </div>
    </li>
  )
}

/** One read. `actions` sits under the close; `aside`, a picture beside it, makes the close a small hero on the blueprint. */
export function SignalBody({ signal, actions, aside }: { signal: Signal; actions?: ReactNode; aside?: ReactNode }) {
  // A claim's address arrives before the page is drawn, so the browser's own jump finds nothing: go there once it is.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (id.startsWith('claim-')) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView())
  }, [signal.id])
  return (
    <article id={`read-${signal.id}`} className="pb-10">
      <SelectionBar page={signal.id} root={`#read-${signal.id}`} title={signal.title} from={`signal-${signal.id}`} />
      <header className="max-w-3xl">
        <h1 className="font-display text-[2.3rem] leading-[1.1] font-medium text-ink sm:text-[3rem]">{signal.headline}</h1>
        <p className="mt-3 text-[14.5px] text-ink-3">
          {signal.title}. Read on {longDate(signal.updated)}, from {plural(signal.posts.length, onX(signal) ? 'public post' : 'public source')}.
        </p>
        {signal.lede.map((p) => (
          <p key={p} className="mt-4 text-[19px] leading-relaxed text-ink-2">
            {p}
          </p>
        ))}
      </header>

      <section id="happened" aria-labelledby="happened-h" className="mt-12 scroll-mt-32">
        <h2 id="happened-h" className="font-display text-[1.75rem] leading-tight font-medium text-ink">
          What happened
        </h2>
        <div className="mt-3 grid gap-8 md:grid-cols-2">
          <p className="text-[17px] leading-relaxed text-ink-2">{signal.happened}</p>
          <div>
            <h3 className="text-[15px] font-semibold text-ink">Who gains if you believe it</h3>
            <p className="mt-1 text-[17px] leading-relaxed text-ink-2">{signal.stake}</p>
          </div>
        </div>
        <div className="mt-8">
          <ClaimMap signal={signal} />
        </div>
      </section>

      {SIGNAL_ROUTES.filter((r) => withCall(signal, r.id).length).map((r) => (
        <section key={r.id} id={r.id} aria-labelledby={`${r.id}-h`} className="mt-12 scroll-mt-32">
          <h2 id={`${r.id}-h`} className="flex items-center gap-2.5 font-display text-[1.75rem] leading-tight font-medium text-ink">
            <CallIcon call={r.id} size={24} />
            {r.label}
          </h2>
          <p className="mt-1 max-w-3xl text-[16px] text-ink-2">{r.means}</p>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {withCall(signal, r.id).map((c) => (
              <ClaimRow key={c.id} claim={c} signal={signal} />
            ))}
          </ul>
        </section>
      ))}

      {/* The list ask, once the reader has every claim and its call; nothing in an app without the list. */}
      {signupEnabled() && (
        <div className="mt-12">
          <ListAsk place="signal-read" title="Get the next read by email" idPrefix={`list-ask-${signal.id}`} wide />
        </div>
      )}

      {signal.explain?.noise && <TrialNoise />}
      {signal.explain?.track && (
        <div className="mt-12">
          <Explainers trackId={signal.explain.track} />
        </div>
      )}

      <section id="posts" aria-labelledby="posts-h" className="mt-12 scroll-mt-32">
        <h2 id="posts-h" className="font-display text-[1.75rem] leading-tight font-medium text-ink">
          The {onX(signal) ? 'posts' : 'sources'} this read cites
        </h2>
        <ul className="mt-3 max-w-4xl divide-y divide-line border-y border-line">
          {signal.posts.map((p) => (
            <li key={p.id} className="py-4">
              <a href={p.url} className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                {p.author}{p.where ? `, ${p.where}` : ' on X'}
              </a>
              <span className="ml-2 font-mono text-[13px] text-ink-3">{p.date}</span>
              <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{p.says}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 max-w-3xl text-[14.5px] text-ink-3">
          Each {onX(signal) ? 'post' : 'source'} is summarised in our words. A verdict comes only from a run this lab has recorded, listed in the{' '}
          <a href={hubUrl('findings/#claims')} className="underline underline-offset-4">
            claims ledger
          </a>
          . The public record beside a verdict is what these sources say for and against. Agency data, studies and first-hand reports count toward a side. A company’s own claim and an opinion are listed and not counted.
        </p>
      </section>

      <IdeasForRead signalId={signal.id} />

      {/* The reader's own read, its own section, named as the On this page bar names it (the founder, 2026-12-08). */}
      <section id="next" aria-labelledby="next-h" className="mt-12 scroll-mt-32">
        <h2 id="next-h" className="flex items-center gap-2.5 font-display text-[1.75rem] leading-tight font-medium text-ink">
          <YouMark size={26} />
          {SIGNAL_OWN_READ}
        </h2>
        <YourCalls signal={signal} />
      </section>

      {/* The close, under the reader's own read: a small hero on the blueprint, with the site's picture beside it. */}
      <ProductHero id="close-h" title={signal.close.at(-1)} actions={actions} aside={aside} className="mt-14">
        {signal.close.slice(0, -1).map((p) => (
          <p key={p} className={HERO_P}>
            {p}
          </p>
        ))}
      </ProductHero>
    </article>
  )
}

/** The desk: every read, newest first. `heading` false when the app's shell already shows the page title; `demo` sits under the opening (the public site's recorded reads). */
/** The free Signal plugin for Claude Code and Codex: what it does, the install lines for each, and where Platform goes further. Site only. */
export function SignalPlugin() {
  return (
    <section id="plugin" aria-labelledby="plugin-h" className="mt-12 scroll-mt-32">
      <h2 id="plugin-h" className="font-display text-[1.75rem] leading-tight font-medium text-ink">
        {SIGNAL_PLUGIN_TITLE}
      </h2>
      <p className="mt-2 max-w-3xl text-[17px] leading-relaxed text-ink-2">{SIGNAL_PLUGIN_LEDE}</p>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
        {SIGNAL_PLUGIN_INSTALL.map((t) => (
          <div key={t.tool}>
            <h3 className="text-[15px] font-semibold text-ink">{t.tool}</h3>
            <Code className="mt-2">{t.lines}</Code>
          </div>
        ))}
      </div>
      <p className="mt-4 max-w-3xl text-[16px] leading-relaxed text-ink-2">
        Then paste a link or the post’s text and ask whether it matters. The plugin is open source under Apache-2.0, and{' '}
        <a href={SIGNAL_PLUGIN_REPO} className="underline decoration-line underline-offset-4 hover:decoration-ink">
          its code is on GitHub
        </a>
        .
      </p>
      <p className="mt-3 max-w-3xl text-[16px] leading-relaxed text-ink-2">
        {SIGNAL_PLUGIN_CLOSE}{' '}
        <a href={hubUrl('platform/')} className="underline decoration-line underline-offset-4 hover:decoration-ink">
          See Assay Platform
        </a>
        .
      </p>
      {signupEnabled() && (
        <p className="mt-3 max-w-3xl text-[16px] leading-relaxed text-ink-2">
          Installing needs no email. If you want the lab’s stories and findings as they come out,{' '}
          <a href="#signup" className="underline decoration-line underline-offset-4 hover:decoration-ink">
            join the list at the foot of this page
          </a>
          .
        </p>
      )}
    </section>
  )
}

/**
 * The trends the lab follows and has not read yet (trends.ts, the home page's clippings): the queue Signal reads from.
 * A trend leaves this list when its read is published.
 */
export function SignalWatching() {
  const read = new Set(SIGNALS.map((s) => s.id))
  const watching = TRENDS.filter((t) => !t.read || !read.has(t.read))
  if (!watching.length) return null
  return (
    <section id="watching" aria-labelledby="watching-h" className="mt-12 scroll-mt-32">
      <h2 id="watching-h" className="font-display text-[1.75rem] leading-tight font-medium text-ink">
        Watching
      </h2>
      <p className="mt-2 max-w-3xl text-[17px] leading-relaxed text-ink-2">
        Trends we follow and have not read claim by claim yet. Each one is a candidate for the next read, and each already feeds a track the lab measures.
      </p>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {watching.map((t) => {
          const track = TRACKS.find((x) => x.id === t.track)
          return (
            <li key={t.cite} className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-1 py-4 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <div>
                <p className="font-serif text-[1.2rem] leading-snug text-ink">{t.trend}</p>
                <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{t.why}</p>
                <AskHere askKey={`read-${t.cite}`} label={ASK_HERE_COPY.read} from="signal-watching" className="mt-2" />
              </div>
              <div className="text-[14.5px] leading-relaxed text-ink-3">
                <p>
                  <a href={t.source.url} target="_blank" rel="noopener" className="text-ink-2 underline decoration-line underline-offset-4 hover:decoration-ink">
                    {t.source.title}
                  </a>
                </p>
                <p className="mt-1">
                  {t.masthead ?? t.source.who}, {t.source.date.length > 4 ? longDate(t.source.date) : t.source.date}
                </p>
                {track && (
                  <p className="mt-1">
                    Feeds the{' '}
                    <a href={hubUrl(`tracks/${track.id}/`)} className="underline decoration-line underline-offset-4 hover:decoration-ink">
                      {track.title}
                    </a>{' '}
                    track
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function SignalIndexBody({ heading = true, demo, plugin = false }: { heading?: boolean; demo?: ReactNode; plugin?: boolean }) {
  const reads = [...SIGNALS].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <div className="pb-10">
      <header className="max-w-3xl">
        {heading && <h1 className="font-display text-[2.3rem] leading-[1.1] font-medium text-ink sm:text-[3rem]">{SIGNAL_TITLE}</h1>}
        <p className={`${heading ? 'mt-3' : ''} font-serif text-[1.4rem] leading-snug text-ink`}>{SIGNAL_SUB}</p>
        <p className="mt-4 text-[19px] leading-relaxed text-ink-2">{SIGNAL_LEDE}</p>
      </header>

      {demo}

      <SignalExplainer />

      <section aria-labelledby="reads-h" className="mt-12">
        <h2 id="reads-h" className="font-display text-[1.75rem] leading-tight font-medium text-ink">
          The reads
        </h2>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {reads.map((s) => (
            <li key={s.id} className="grid gap-x-8 gap-y-2 py-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <div>
                <a href={hubUrl(signalPath(s.id))} className="font-serif text-[1.5rem] leading-snug text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                  {s.headline}
                </a>
                <p className="mt-1 text-[14.5px] text-ink-3">
                  {s.title}, {longDate(s.date)}
                </p>
                <p className="mt-2 text-[16.5px] leading-relaxed text-ink-2">{s.lede.at(-1)}</p>
              </div>
              <dl className="grid grid-cols-4 gap-3 self-start">
                {SIGNAL_ROUTES.map((r) => (
                  <div key={r.id}>
                    <dt className="flex items-center gap-1.5 text-[14px] text-ink-2">
                      <CallIcon call={r.id} size={15} />
                      {r.label}
                    </dt>
                    <dd className="font-mono text-[1.4rem] text-ink">{withCall(s, r.id).length}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </section>

      <SignalWatching />

      <section aria-labelledby="calls-h" className="mt-12">
        <h2 id="calls-h" className="font-display text-[1.75rem] leading-tight font-medium text-ink">
          The four calls
        </h2>
        <p className="mt-2 max-w-3xl text-[17px] leading-relaxed text-ink-2">{SIGNAL_CLOSE}</p>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SIGNAL_ROUTES.map((r) => (
            <Panel key={r.id} className="p-4">
              <dt className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                <CallIcon call={r.id} size={17} />
                {r.label}
              </dt>
              <dd className="mt-1.5 text-[14.5px] leading-snug text-ink-2">{r.means}</dd>
            </Panel>
          ))}
        </dl>
        <CallSorter />
      </section>

      {plugin && <SignalPlugin />}
    </div>
  )
}
