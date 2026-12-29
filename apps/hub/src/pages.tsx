import { PlatformShot } from './PlatformShot'
import { AppShell, BookForm, loadRead, markStory, registerReaderAccount, track as fire, useReaderRead, type Track } from '@stackassay/lab-kit'
import { labCounts } from './lab-counts'
import './site-menu-art'
import { RoleBody, RoleOpening, RolesIndexBody, roleNav, KeepButton, SelectionBar, StoryNumbers, storyMap, storyPartNote, storyUnits, type StoryPart, type StoryUnit, BRIDGE_CRUMB, BRIDGE_NAV, BRIDGE_TITLE, BridgeLede, CompareAcrossTracks, HeroMap, HomeIdeas, Stage, IdeasNeeding, IdeaBriefBody, IdeasIndexBody, FINDINGS_NAV, FindingsBody, SIGNAL_TITLE, SignalBody, SignalIndexBody, signalNav, HomeFlywheel, hubUrl, STACK_PAGE_NAV, StackBody, GetIt, StacksBody, StacksIntroActions, StoryBody, StoryRail, storyOutline, TrackBody, TrackList, trackNav } from '@stackassay/pages'
import { EXPLAINERS, fieldName, ideaBySlug, OPEN_SOURCE, roleBySlug, roleDoc, signalById, stackInstall, stackOnSale, STACKS, TRACKS } from '@stackassay/tracks'
import { stationCopy } from '@stackassay/station/copy'
import { RECORDED_STATIONS } from '@stackassay/station/recordings'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { About } from './About'
import { BookPage, BooksIndex, bookHeadline } from './Books'
import { BOOKS_GEN, titleCase } from '@stackassay/pages/books'
import { AgentLinks } from './AgentLinks'
import { LEGAL, Legal, type LegalId } from './Legal'
import { OPEN_PAGE, OpenSourceBody } from './Pricing'
import { PLATFORM_PAGE_NAV, PlatformProduct } from './PlatformPage'
import { accountWorkerUrl } from './account-worker'
import { PlatformBand } from './PlatformBand'
import { SITE_COMMERCE } from './commerce'
import { useStoryTracking } from './story-tracking'
import { homeContent } from './home-data'

// The recorded runs load with the demo page only.
const SignalDemo = lazy(() => import('./signal/Demo').then((m) => ({ default: m.SignalDemo })))
// A Stack's station loads its recorded sample with its own page only. Every station the package registers has a page.
const STATION_BODY: Record<string, React.ComponentType> = Object.fromEntries(Object.entries(RECORDED_STATIONS).map(([stack, load]) => [stack, lazy(() => load().then((Station) => ({ default: Station })))]))
// The page's body carries every citation, so only this page loads it.
const BridgeBody = lazy(() => import('@stackassay/pages/bridge').then((m) => ({ default: m.BridgeBody })))
/**
 * The two pages that read the visitor's link, whose code loads with their own page only. Never `lazy`: the link can
 * carry a sign-in token or an email proof, which the page takes out of the address as it mounts, before the shell's
 * analytics starts (a child's effects run ahead of its parent's). Behind Suspense the shell would mount first and
 * analytics would read the token. So main.tsx waits for `loadLinkPage`, then draws the whole page at once.
 */
const LINK_PAGES: Partial<Record<PageId, () => Promise<React.ComponentType>>> = {
  account: () => import('./AccountPage').then((m) => m.Account),
  email: () => import('./EmailPrefs').then((m) => m.EmailPage),
}
const linkPages: Partial<Record<PageId, React.ComponentType>> = {}
export const isLinkPage = (id: PageId) => id in LINK_PAGES
export async function loadLinkPage(id: PageId): Promise<void> {
  linkPages[id] = await LINK_PAGES[id]?.()
}
function LinkPage({ id }: { id: PageId }) {
  const Body = linkPages[id]
  return Body ? <Body /> : null
}
const InformDemo = lazy(() => import('./inform/Demo').then((m) => ({ default: m.InformDemo })))

// A reader's saved read lives with the account, behind its Worker (ADR 0042; account-worker.ts): where a build has
// none, the read stays in the browser.
registerReaderAccount({ base: accountWorkerUrl() })

const HOME = { label: 'Stack Assay', href: hubUrl('') }
const LAB = labCounts()
/** The home page's opening (founder, 2026-12-28): the lab first. */
export const HOME_TITLE = 'Test AI on real work before you trust it'
export const HOME_LEDE = 'Stack Assay runs AI models and agents on real tasks and publishes what failed. The research, the Stacks and Assay Platform are free and open source.'

/** One page per route (DESIGN.md, Information architecture; ADR 0021). `main.tsx` picks it from the HTML entry. */
export type PageId = 'home' | 'ideas' | 'idea' | 'roles' | 'role' | 'tracks' | 'track' | 'stack' | 'station' | 'platform' | 'findings' | 'bridge' | 'stories' | 'story' | 'books' | 'book' | 'signals' | 'signal' | 'email' | 'inform' | 'stacks' | 'pricing' | 'about' | 'privacy' | 'account' | 'notfound'

export function Page({ id, slug, prerendered }: { id: PageId; slug?: string; prerendered?: string }) {
  switch (id) {
    case 'ideas':
      return (
        <AppShell brand="Ideas" current="ideas" crumbs={[HOME, { label: 'Ideas' }]} signup={false}>
          <IdeasIndexBody />
        </AppShell>
      )
    case 'idea': {
      const idea = ideaBySlug(slug ?? '')
      return idea ? (
        <AppShell brand={idea.name} current="ideas" crumbs={[HOME, { label: 'Ideas', href: hubUrl('ideas/') }, { label: fieldName(idea.fields[0]), href: hubUrl(`ideas/?field=${idea.fields[0]}`) }, { label: idea.name }]} nav={IDEA_NAV} signup={false}>
          <IdeaBriefBody idea={idea} commerce={SITE_COMMERCE} />
        </AppShell>
      ) : (
        <HomePage />
      )
    }
    case 'roles':
      return (
        <AppShell brand="Roles" current="ideas" crumbs={[HOME, { label: 'Roles' }]} signup={false}>
          <RolesIndexBody />
        </AppShell>
      )
    case 'role': {
      const role = roleBySlug(slug ?? '')
      return role ? (
        <AppShell brand={role.title} current="ideas" crumbs={[HOME, { label: 'Roles', href: hubUrl('roles/') }, { label: role.title }]} nav={roleNav(roleDoc(role.role))} signup={false}>
          {roleDoc(role.role) ? <RoleBody role={roleDoc(role.role)!} /> : <RoleOpening role={role} />}
        </AppShell>
      ) : (
        <HomePage />
      )
    }
    case 'stories':
      return <StoriesPage html={prerendered ?? ''} />
    case 'story':
      return <StoryPage html={prerendered ?? ''} />
    case 'email':
      return (
        <AppShell brand="Your email" current="stories" crumbs={[HOME, { label: 'Your email' }]} signup={typeof window !== 'undefined' && /[?&]link=/.test(window.location.search)}>
          <LinkPage id="email" />
        </AppShell>
      )
    case 'books':
      return (
        <AppShell brand="Lab books" current="stories" crumbs={[HOME, { label: 'Stories', href: hubUrl('stories/') }, { label: 'Books' }]}>
          <BooksIndex />
        </AppShell>
      )
    case 'book': {
      const book = BOOKS_GEN.find((b) => b.slug === slug)
      return book ? (
        <AppShell brand={bookHeadline(book)} current="stories" crumbs={[HOME, { label: 'Stories', href: hubUrl('stories/') }, { label: 'Books', href: hubUrl('books/') }, { label: titleCase(book.title) }]} signup={false}>
          <BookPage book={book} />
        </AppShell>
      ) : (
        <BooksIndex />
      )
    }
    case 'signals':
      return (
        <AppShell brand={SIGNAL_TITLE} current="signal" crumbs={[HOME, { label: SIGNAL_TITLE }]}>
          <SignalIndexBody
            plugin
            demo={
              <Suspense fallback={null}>
                <SignalDemo />
              </Suspense>
            }
          />
          <AgentLinks md="/signal.md" className="mt-2" />
        </AppShell>
      )
    case 'signal': {
      const signal = signalById(slug ?? '')
      return signal ? (
        <AppShell brand={signal.headline} current="signal" crumbs={[HOME, { label: SIGNAL_TITLE, href: hubUrl('signal/') }, { label: signal.title }]} nav={signalNav(signal)}>
          <SignalBody
            signal={signal}
            actions={
              <>
                <a href={hubUrl('platform/#tour-signal-read')} className="inline-flex justify-center rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-surface hover:bg-ink-2">
                  See Signal in Assay Platform
                </a>
                <a href={hubUrl('stacks/')} className="inline-flex justify-center rounded border border-line bg-surface px-4 py-2.5 text-[16px] font-medium text-ink hover:border-ink-3">
                  See the Stacks
                </a>
                <p className="basis-full text-[15.5px] text-ink-2">Paste any post and get the same four calls, made against your own runs.</p>
              </>
            }
            aside={<PlatformShot id="signal-read" caption="Signal in Assay Platform, on a demo instance with sample runs." />}
          />
          <AgentLinks md={`/signal/${signal.id}.md`} className="mt-2" />
        </AppShell>
      ) : (
        <FindingsPage />
      )
    }
    case 'tracks':
      return <TracksPage />
    case 'track': {
      const track = TRACKS.find((t) => t.id === slug)
      return track ? <TrackPage track={track} /> : <HomePage />
    }
    case 'findings':
      return <FindingsPage />
    case 'bridge':
      return <BridgePage />
    case 'inform':
      // Inform (ADR 0029): the recorded demo. Assay Platform runs it live, in your own instance.
      return <InformDemoPage />
    case 'stacks':
      return <StacksPage />
    case 'stack': {
      const stack = STACKS.find((s) => s.id === slug)
      return stack ? (
        <AppShell brand={`${stack.name} Stack`} current="stacks" crumbs={[HOME, { label: 'Stacks', href: hubUrl('stacks/') }, { label: stack.name }]} nav={STACK_PAGE_NAV}>
          <StackBody stack={stack} commerce={SITE_COMMERCE} />
          <IdeasNeeding path={`stacks/${stack.id}/`} what="this Stack" />
          <AgentLinks md={`/stacks/${stack.id}.md`} className="mt-4" />
        </AppShell>
      ) : (
        <StacksPage />
      )
    }
    case 'station': {
      const stack = STACKS.find((s) => s.id === slug)
      const copy = stationCopy(slug ?? '')
      const Body = STATION_BODY[slug ?? '']
      return stack && copy && Body ? (
        <AppShell brand={`${stack.name} station`} current="stacks" crumbs={[HOME, { label: 'Stacks', href: hubUrl('stacks/') }, { label: stack.name, href: hubUrl(`stacks/${stack.id}/`) }, { label: 'Station' }]}>
          <div className="space-y-8">
            <header className="max-w-3xl">
              <h1 className="font-display text-[2.1rem] leading-[1.1] font-medium text-ink sm:text-[2.6rem]">{copy.headline}</h1>
              <p className="mt-4 text-[19px] leading-snug font-medium text-ink">{copy.hook}</p>
              {copy.lede.map((p) => (
                <p key={p} className="mt-3 text-[18px] leading-relaxed text-ink-2">
                  {p}
                </p>
              ))}
            </header>
            <Suspense fallback={null}>
              <Body />
            </Suspense>
          </div>
        </AppShell>
      ) : (
        <StacksPage />
      )
    }
    case 'platform':
      return (
        <AppShell brand="Assay Platform" current="platform" crumbs={[HOME, { label: 'Stacks', href: hubUrl('stacks/') }, { label: 'Assay Platform' }]} nav={PLATFORM_PAGE_NAV}>
          <PlatformProduct />
        </AppShell>
      )
    case 'pricing':
      return <PricingPage />
    case 'about':
      return <AboutPage />
    case 'account':
      return (
        <AppShell brand="Account" current="account" crumbs={[HOME, { label: 'Account' }]} signup={false}>
          <PageTitle title="Account" />
          <LinkPage id="account" />
        </AppShell>
      )
    case 'privacy':
      return <LegalPage id={id} />
    case 'notfound':
      return <NotFoundPage />
    default:
      return <HomePage />
  }
}

function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="max-w-3xl">
      <h1 className="font-display text-[2.3rem] leading-[1.1] font-medium text-ink sm:text-[3rem]">{title}</h1>
      {children && <div className="mt-4 text-[19px] leading-relaxed text-ink-2">{children}</div>}
    </header>
  )
}

const IDEA_NAV = [
  { id: 'who-pays', label: 'Who pays' },
  { id: 'questions', label: 'Three questions' },
  { id: 'can-ai', label: 'Can AI do it' },
  { id: 'parts', label: 'The machine' },
  { id: 'experiment', label: 'Get started' },
]

/**
 * Home (2026-12-28): lab first. The opening says what the lab does and that all of it is free and open source, with
 * the lab's own counts; then what it found, the Stacks, Assay Platform, Inform and the stories (the flywheel). The
 * ideas follow for a reader who starts from a business: the browser slice, who the briefs are for and the map.
 */
// three.js loads only when the home hero mounts its 3D view, after the first paint.
const Scene3D = lazy(() => import('@stackassay/scenes/3d').then((m) => ({ default: m.Scene3D })))
const HERO_SCENE = EXPLAINERS['model-migration']?.scene
/** The step the hero opens on: the flat pass rate with eight calls lost under it. */
const HERO_STEP = 1

/**
 * The home hero's picture: the model migration explainer as a 3D model that turns, opened on its second step, with
 * the steps to walk through under it. The prerendered page and a browser without WebGL show the same step as the
 * isometric figure from the story, so the first paint has a picture and nothing depends on the 3D view loading.
 */
function HeroScene() {
  const [live, setLive] = useState(false)
  useEffect(() => {
    try {
      const c = document.createElement('canvas')
      if (HERO_SCENE && (c.getContext('webgl2') || c.getContext('webgl'))) setLive(true)
    } catch {
      // No WebGL: the figure stays.
    }
  }, [])
  const figure = (
    <img src={hubUrl('stories/figures/model-migration-iso-2.png')} alt="A model switch in the lab. The named successor answers the same 100 calls as the model being retired: 8 calls are lost and 7 are fixed, so the typed checks report the same average to the go or no-go report." width={900} height={562} decoding="async" className="block h-auto w-full" />
  )
  return (
    <figure>
      <div className="overflow-hidden rounded-md border border-line bg-white">
        {live && HERO_SCENE ? (
          <Suspense fallback={figure}>
            <Scene3D scene={HERO_SCENE} height={330} bleed compact start={HERO_STEP} />
          </Suspense>
        ) : (
          figure
        )}
      </div>
    </figure>
  )
}

function HomePage() {
  return (
    <AppShell brand="Stack Assay" current={null} crumbs={[{ label: 'Home' }]}>
      <section aria-labelledby="hero-title" className="lk-blueprint-band grid items-center gap-10 py-10 lg:grid-cols-[minmax(0,1.14fr)_minmax(0,1fr)]">
        <div>
          <h1 id="hero-title" className="font-display text-[2.3rem] leading-[1.1] font-medium text-ink sm:text-[2.75rem]">
            {HOME_TITLE}
          </h1>
          <p className="mt-5 max-w-xl text-[19px] leading-relaxed text-ink-2">{HOME_LEDE}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a href={hubUrl('findings/')} className="inline-flex justify-center rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-surface hover:bg-ink-2" onClick={() => fire('select_content', { content_type: 'cta', item_id: 'home-findings' })}>
              Read what the lab found
            </a>
            <a href={hubUrl('stacks/')} className="inline-flex justify-center rounded border border-line bg-surface px-4 py-2.5 text-[16px] font-medium text-ink hover:border-ink-3" onClick={() => fire('select_content', { content_type: 'cta', item_id: 'home-stacks' })}>
              See the Stacks
            </a>
          </div>
          {/* A sentence, not a row of big numbers (DESIGN.md, T13). */}
          <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-ink-3">
            So far: {LAB.tracks} tracks studied end to end, {LAB.experiments} experiments built and run, {LAB.claims} claims checked against a run and {LAB.sources} sources cited.
          </p>
        </div>
        <Stage />
      </section>
      <section aria-labelledby="result-title" className="grid items-start gap-10 py-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <h2 id="result-title" className="font-display text-[1.9rem] leading-[1.15] font-medium text-ink">One result, step by step</h2>
          <p className="mt-4 max-w-md text-[18px] leading-relaxed text-ink-2">
            A newer model kept the same pass rate while 8 calls that had always passed failed on every trial. Turn the model and step through how the lab caught it.
          </p>
          <p className="mt-4 text-[16px]">
            <a href={hubUrl('stories/model-migration-to-stack/#figure-3')} className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink-3" onClick={() => fire('select_content', { content_type: 'cta', item_id: 'home-hero-figure' })}>
              Read the story
            </a>
          </p>
        </div>
        <HeroScene />
      </section>
      <HomeFlywheel content={homeContent()} commerce={SITE_COMMERCE} afterStacks={<PlatformBand />} />
      <HomeIdeas
        map={<HeroMap />}
        actions={
          <>
            <a href={hubUrl('stacks/')} className="rounded bg-ink px-4 py-2.5 font-medium text-bg hover:opacity-85" onClick={() => fire('select_content', { content_type: 'cta', item_id: 'home-how' })}>
              See the Stacks
            </a>
            <a href={hubUrl('findings/')} className="rounded border border-line bg-surface px-4 py-2.5 font-medium text-ink hover:border-ink-3">
              Read the findings
            </a>
            <span className="text-[15px] text-ink-3">{OPEN_SOURCE.short}.</span>
          </>
        }
      />
    </AppShell>
  )
}

/** The tracks' landing (2026-11-23): an opening like the stories list's, then every track in alternating bands. */
function TracksPage() {
  const experiments = LAB.experiments
  return (
    <AppShell brand="Tracks" current="tracks" crumbs={[HOME, { label: 'Tracks' }]}>
      <PageTitle title="Tracks">
        A track is one area of AI we study end to end. It covers why it matters now, who the players are, a lab that runs the options on real tasks, and the stack we
        would build on. {TRACKS.length} tracks and {experiments} experiments so far, each with its traces. The tracks and our trend reads cite {LAB.sources} primary sources, as of {LAB.asOf}.
      </PageTitle>
      <TrackList />
    </AppShell>
  )
}

/** The page an email links to: one track's assay. */
function TrackPage({ track }: { track: Track }) {
  // A track whose Stack is released shows how to get it; one whose Stack has a page but is held back (or a prototype) links to that page; the rest compare across tracks.
  const mine = STACKS.find((s) => s.track === track.id) ?? null
  const stack = mine && stackOnSale(mine) ? mine : null
  return (
    <AppShell brand={track.title} current="tracks" crumbs={[HOME, { label: 'Tracks', href: hubUrl('tracks/') }, { label: track.title }]} nav={trackNav(track)}>
      <TrackBody
        track={track}
        actions={
          stack ? (
            <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
              <a href={hubUrl(`stacks/${stack.id}/`)} onClick={() => fire('select_content', { content_type: 'cta', item_id: `track-${track.id}-stack` })} className="rounded bg-ink px-4 py-2.5 font-medium text-bg hover:opacity-85">
                See the {stack.name.toLowerCase()} Stack
              </a>
              <GetIt command={stackInstall(stack.id)} />
            </div>
          ) : mine ? (
            <a href={hubUrl(`stacks/${mine.id}/`)} onClick={() => fire('select_content', { content_type: 'cta', item_id: `track-${track.id}-stack` })} className="rounded border border-line bg-surface px-4 py-2.5 font-medium text-ink hover:border-ink-3">
              See the {mine.name.toLowerCase()} Stack
            </a>
          ) : (
            <CompareAcrossTracks />
          )
        }
        aside={<AgentLinks md={`/tracks/${track.id}.md`} className="mt-5" />}
        after={<IdeasNeeding path={`tracks/${track.id}/`} what="what this track measures" />}
      />
    </AppShell>
  )
}

/** The stories' list, pre-rendered by gen:pages (ADR 0034). */
function StoriesPage({ html }: { html: string }) {
  return (
    <AppShell brand="Lab stories" current="stories" crumbs={[HOME, { label: 'Stories' }]}>
      <StoryBody html={html} />
    </AppShell>
  )
}

/** One lab story, pre-rendered by gen:pages, with its sections as the local contents list (ADR 0034). */
function StoryPage({ html }: { html: string }) {
  const { title, nav: parts, downloads } = useMemo(() => storyOutline(html), [html])
  const slug = typeof window === 'undefined' ? '' : (window.location.pathname.split('/').filter(Boolean).at(-1) ?? '')
  useStoryTracking(slug)
  const { nav, onSection, stopped } = useStoryProgress(slug, parts, html)
  return (
    <AppShell brand={title} current="stories" crumbs={[HOME, { label: 'Stories', href: hubUrl('stories/') }, { label: title }]} nav={nav} onSection={onSection} rail={<StoryRail downloads={downloads} />}>
      {stopped && (
        <p className="mb-6 max-w-3xl rounded border border-line bg-surface px-4 py-2.5 text-[15.5px] text-ink-2">
          {STORY_PROGRESS_COPY.stopped(stopped.label)}{' '}
          <a href={`#${stopped.id}`} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink" onClick={() => fire('select_content', { content_type: 'story_resume', item_id: slug, from: 'story' })}>
            {STORY_PROGRESS_COPY.goOn}
          </a>
        </p>
      )}
      <StoryBody html={html} />
      <StoryBookForm html={html} />
      <StoryKeep html={html} />
      {slug && <StoryNumbers root=".story-root" story={slug} />}
      {slug && <SelectionBar page={slug} root="article.story" title={title} from={`story-${slug}`} />}
    </AppShell>
  )
}

export const STORY_PROGRESS_COPY = {
  stopped: (part: string) => `You stopped in ${part}.`,
  goOn: 'Go on from where you stopped',
}

/**
 * Where a reader is in a story, and the story's map (the reader's file, train B2). The contents list marks the
 * parts read to their end and says what each part holds and how many kept things sit in it. The part in view is
 * noted in the browser as the reader scrolls, so the next visit can offer to go on from it. A part counts as read
 * when the reader comes to the next one by reading on, and the last part when they reach the article's end.
 */
function useStoryProgress(slug: string, parts: { id: string; label: string }[], html: string) {
  const { read, change } = useReaderRead()
  // Where the reader was when this visit began: the offer to go on stays for the visit, whatever they do next.
  const [start] = useState(() => (typeof window === 'undefined' || window.location.hash ? undefined : loadRead().stories?.[slug]?.part))
  const stopped = parts.find((p, i) => i > 0 && p.id === start)
  const keptHere = Object.keys(read.kept ?? {}).filter((r) => r.slice(r.indexOf(':') + 1).startsWith(`${slug}/`)).sort().join(' ')
  const [map, setMap] = useState<Record<string, StoryPart>>({})
  useEffect(() => {
    const root = document.querySelector('.story-root')
    if (root && slug) setMap(storyMap(root, slug, parts.map((p) => p.id), keptHere ? keptHere.split(' ') : []))
  }, [html, slug, parts, keptHere])

  const prev = useRef<string | null>(null)
  const moved = useRef(false)
  useEffect(() => {
    const ids = parts.map((p) => p.id)
    const onScroll = () => {
      moved.current = true
      const article = document.querySelector('article.story')
      // The article's end has come into view: its last part is read.
      if (article && ids.length && article.getBoundingClientRect().bottom <= window.innerHeight) change((r) => markStory(r, slug, ids.at(-1)!, ids.at(-1), Date.now(), ids.length))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [slug, parts, change])
  const onSection = useCallback(
    (id: string) => {
      const ids = parts.map((p) => p.id)
      const was = prev.current
      prev.current = id
      // Nothing is noted before the reader moves, and the opening never replaces a later part they stopped in.
      if (!slug || !moved.current) return
      const done = was && ids.indexOf(id) === ids.indexOf(was) + 1 ? was : undefined
      change((r) => (id === ids[0] && r.stories?.[slug] && !done ? r : markStory(r, slug, id, done, Date.now(), ids.length)))
    },
    [slug, parts, change],
  )
  const done = read.stories?.[slug]?.done ?? []
  const nav = useMemo(() => parts.map((p) => ({ ...p, done: done.includes(p.id), note: storyPartNote(map[p.id]) || undefined })), [parts, done.join(' '), map])
  return { nav, onSection, stopped }
}

/**
 * The book's email form inside the story's book offer: the pre-rendered article leaves an empty div for it, and the
 * form is drawn there once the page is up. A reader from a post can ask for the book without leaving the story.
 */
function StoryBookForm({ html }: { html: string }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => setSlot(document.querySelector<HTMLElement>('.story-book-form')), [html])
  if (!slot?.dataset.book) return null
  return createPortal(<BookForm book={slot.dataset.book} title={slot.dataset.title ?? 'the book'} idPrefix="story-book" place="story-book" />, slot)
}

/**
 * Keep on a story's key findings, figures and tables (ADR 0043). The pre-rendered article carries no slot for it, so
 * one is added at the foot of each unit once the page is up, and taken away with the page.
 */
function StoryKeep({ html }: { html: string }) {
  const [slots, setSlots] = useState<{ unit: StoryUnit; slot: HTMLElement }[]>([])
  const slug = typeof window === 'undefined' ? '' : (window.location.pathname.split('/').filter(Boolean).at(-1) ?? '')
  useEffect(() => {
    const root = document.querySelector('.story-root')
    if (!root || !slug) return
    const made = storyUnits(root, slug).map((unit) => {
      const slot = document.createElement(unit.what === 'finding' ? 'span' : 'p')
      slot.className = unit.what === 'finding' ? 'story-keep ml-2 inline-flex align-middle' : 'story-keep mt-2 flex'
      unit.el.appendChild(slot)
      return { unit, slot }
    })
    setSlots(made)
    return () => made.forEach((m) => m.slot.remove())
  }, [html, slug])
  return <>{slots.map(({ unit, slot }) => createPortal(<KeepButton refId={unit.ref} words={unit.words} what={unit.what} from={`story-${slug}`} />, slot, unit.ref))}</>
}

function FindingsPage() {
  return (
    <AppShell
      brand="Findings"
      current="findings"
      crumbs={[HOME, { label: 'Findings' }]}
      nav={FINDINGS_NAV}
    >
      <PageTitle title="Findings">
        What holds when the tracks are read side by side, and how outside claims held up against our runs.{' '}
        <a href={hubUrl('signal/')} className="underline decoration-line underline-offset-4 hover:decoration-ink">
          Signal
        </a>{' '}
        reads what the feed is arguing about the same way.
      </PageTitle>
      <AgentLinks md="/findings.md" className="mt-4" />
      <FindingsBody />
    </AppShell>
  )
}

/** What AI can do, row by row: the capabilities behind every brief's claim that today's AI can do its core task. */
function BridgePage() {
  return (
    <AppShell brand={BRIDGE_CRUMB} current="ideas" crumbs={[HOME, { label: 'Ideas', href: hubUrl('ideas/') }, { label: BRIDGE_CRUMB }]} nav={BRIDGE_NAV}>
      <PageTitle title={BRIDGE_TITLE}>
        <BridgeLede />
      </PageTitle>
      <AgentLinks md="/what-ai-can-do.md" className="mt-4" />
      <Suspense fallback={<p className="mt-10 text-ink-3">Loading the rows.</p>}>
        <BridgeBody />
      </Suspense>
    </AppShell>
  )
}

/** Inform on the public site: recorded runs on worked examples (ADR 0029). */
function InformDemoPage() {
  return (
    <AppShell brand="Inform" current="inform" crumbs={[HOME, { label: 'Inform' }]}>
      <PageTitle title="Inform">
        Describe a business, and point it at the project if there is one. It reads the tech in use now, works out what each stage of the business will need, and recommends a stack where every pick cites a result the lab measured. Code checks each pick before you see it.
      </PageTitle>
      <Suspense fallback={<div className="min-h-[40rem]" />}>
        <InformDemo />
      </Suspense>
      <section aria-labelledby="inform-next" className="mt-12 max-w-6xl border-y border-line py-6">
        <h2 id="inform-next" className="font-serif text-[1.5rem] leading-tight text-ink">
          Run it on your own project
        </h2>
        <p className="mt-2 max-w-3xl text-[17px] leading-relaxed text-ink-2">
          Assay Platform runs Inform on your projects with your own keys or your Claude Code or Codex subscription, and includes every Stack. A
          Stack runs in your CI today.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a href={hubUrl('platform/')} className="inline-flex justify-center rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-bg hover:opacity-85" onClick={() => fire('select_content', { content_type: 'cta', item_id: 'inform-next' })}>
            See Assay Platform
          </a>
          <a href={hubUrl('stacks/')} className="inline-flex justify-center rounded border border-line bg-surface px-4 py-2.5 text-[16px] font-medium text-ink hover:border-ink-3">
            See the Stacks
          </a>
          <span className="text-[15px] text-ink-3">{OPEN_SOURCE.short}.</span>
        </div>
      </section>
    </AppShell>
  )
}

function StacksPage() {
  return (
    <AppShell
      brand="Stacks"
      current="stacks"
      crumbs={[HOME, { label: 'Stacks' }]}
      nav={[
        { id: 'catalog', label: 'The Stacks' },
        { id: 'platform', label: 'The Platform' },
        { id: 'compare', label: 'Compare' },
        { id: 'what', label: 'Every Stack includes' },
        { id: 'releases', label: 'Releases' },
        { id: 'independence', label: 'Independence' },
        { id: 'questions', label: 'Questions' },
      ]}
    >
      <PageTitle title="Stacks">
        The stack that won in one of our tracks, as code you own. Each Stack runs in your
        own CI with your own model key and carries the lab’s recorder and grader, so you measure it on your own tasks before you trust it. When the lab
        measures something better, the Stack moves with it, and you pull an update instead of starting over.
      </PageTitle>
      <StacksIntroActions commerce={SITE_COMMERCE} />
      <AgentLinks md="/stacks.md" className="mt-4" />
      <StacksBody commerce={SITE_COMMERCE} />
    </AppShell>
  )
}

function PricingPage() {
  return (
    <AppShell brand={OPEN_PAGE.title} current={null} crumbs={[HOME, { label: OPEN_PAGE.title }]}>
      <PageTitle title={OPEN_PAGE.title}>{OPEN_PAGE.lede}</PageTitle>
      <OpenSourceBody />
    </AppShell>
  )
}

function LegalPage({ id }: { id: LegalId }) {
  const doc = LEGAL[id]
  return (
    <AppShell brand={doc.title} current={null} crumbs={[HOME, { label: doc.title }]} nav={doc.sections.map((s) => ({ id: s.id, label: s.heading }))}>
      <PageTitle title={doc.title}>{doc.lede}</PageTitle>
      <Legal id={id} />
    </AppShell>
  )
}

function AboutPage() {
  return (
    <AppShell
      brand="About"
      current="about"
      crumbs={[HOME, { label: 'About' }]}
      nav={[
        { id: 'method', label: 'How we test' },
        { id: 'independence', label: 'Independence' },
        { id: 'reading', label: 'Reading a result' },
        { id: 'terms', label: 'Terms' },
      ]}
    >
      <PageTitle title="About Stack Assay">
        In the gold rushes, the assay office was the independent place that tested a miner’s ore and certified what it was worth, with no claim in the
        ground. Stack Assay is that for AI stacks. It is a lab that runs AI models and agents on real tasks and publishes what failed, what won and what
        it costs per solved task, with the traces to check it. The research, the Stacks and Assay Platform are free and open source.{' '}
        <a href="https://manavsehgal.com/" rel="me" className="text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent">
          Manav Sehgal
        </a>{' '}
        built it and Orionfold LLC publishes it.
      </PageTitle>
      <About />
    </AppShell>
  )
}

/** Served by Cloudflare Pages for any path without a page (ADR 0021). Its asset URLs are absolute, so any depth works. */
function NotFoundPage() {
  const links = [
    { label: 'The tracks', href: hubUrl('tracks/'), note: 'Every assay, with its headline result.' },
    { label: 'Findings', href: hubUrl('findings/'), note: 'What holds across tracks, and the claims ledger.' },
    { label: 'Inform', href: hubUrl('inform-my-stack/'), note: 'See a business turned into a stack built from what we measured.' },
    { label: 'Stacks', href: hubUrl('stacks/'), note: 'The stack that won, as code you own, kept current as the lab measures.' },
    { label: 'Free and open source', href: hubUrl('pricing/'), note: 'Every Stack and Assay Platform, under the Apache 2.0 licence.' },
    { label: 'About', href: hubUrl('about/'), note: 'How we test and the rules every result follows.' },
  ]
  return (
    <AppShell brand="Page not found" current={null} crumbs={[HOME, { label: 'Page not found' }]}>
      <PageTitle title="Page not found">There is no page at this address. It may have moved, or the link may have a typo.</PageTitle>
      <ul className="mt-8 max-w-3xl divide-y divide-line border-y border-line">
        {links.map((l) => (
          <li key={l.label} className="py-4">
            <a href={l.href} className="font-semibold text-ink hover:underline">
              {l.label}
            </a>
            <p className="mt-0.5 text-[16px] text-ink-2">{l.note}</p>
          </li>
        ))}
      </ul>
    </AppShell>
  )
}

