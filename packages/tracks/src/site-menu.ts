import { registerReaderSite, registerSiteMenus, siteUrl, type SiteMenu, type SiteMenuCard, type SiteMenuItem } from '@stackassay/lab-kit'
import { SIGNAL_ROUTES, SIGNALS, type Signal } from './signals'
import { stackOnSale, STACKS } from './stacks'
import { TRENDS } from './trends'
import { BRIDGE_PATH } from './bridge-lite'
import { TRACKS } from './index'
import { fieldName, IDEA_CAST, IDEA_FIELDS, IDEA_RUBRIC, ideaBySlug, ideaPerson, partsReady, type Idea } from './ideas'

/**
 * The site's top menus, from the research data (lab-kit `site-menu.tsx` draws them; founder, 2026-11-29). Read left
 * to right, the five opening lines say what the lab does. Findings sits under Tracks and Inform under Platform; both
 * keep their pages. At most five items in a group, then "All …" (the tracks are the exception: the ten are the map).
 */
const MAX = 5
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "6 claims: 2 to decide, 1 to test, 1 to watch, 2 to ignore", in the calls' own order. */
export function callsLine(s: Signal): string {
  const parts = SIGNAL_ROUTES.map((r) => ({ r, n: s.claims.filter((c) => c.route === r.id).length })).filter((x) => x.n)
  return `${plural(s.claims.length, 'claim')}: ${parts.map((x) => `${x.n} to ${x.r.id}`).join(', ')}`
}

/** A story as the menu lists it: its short name (the book's title), its headline, and its book when it has one. */
export interface MenuStory {
  slug: string
  name: string
  headline: string
  book?: string
}

export function buildSiteMenus(opts: { stories?: MenuStory[]; /** Menus an app adds after the five. */ extra?: SiteMenu[]; /** Where a canonical dev URL goes in this app; the public site's `siteUrl` by default (Assay Platform passes its own). */ href?: (url: string) => string; /** How a book is had, after the story's headline on its card. */ bookOffer?: string } = {}): SiteMenu[] {
  const href = opts.href ?? ((url: string) => siteUrl(url))
  const u = (path: string) => href(`http://localhost:5170/${path}`)
  const bookOffer = opts.bookOffer ?? 'The book, free by email.'
  const reads = [...SIGNALS].sort((a, b) => b.date.localeCompare(a.date))
  const readCard = (s: Signal): SiteMenuCard => ({ key: s.id, title: s.headline, line: `Read ${day(s.date)}. ${callsLine(s)}.`, href: u(`signal/${s.id}/`), cta: 'Open the read' })
  const watching = TRENDS.filter((t) => !t.read).length
  const built = (t: (typeof TRACKS)[number]) => t.experiments.filter((e) => e.status === 'built').length
  // Released Stacks are what Platform includes; the ones out to install are fewer while one is held back.
  const released = STACKS.filter((s) => s.status === 'available')
  const onSale = released.filter(stackOnSale)
  const stations = STACKS.filter((x) => x.station && stackOnSale(x))
  // A Stack with a page and no release yet: listed under its own title, so a new Stack is in the menu from the day its page exists.
  const prototypes = STACKS.filter((s) => s.status === 'prototype')
  const stackCard = (s: (typeof STACKS)[number]): SiteMenuCard => ({ key: s.id, title: `${s.name} Stack`, line: s.keyResult, href: u(`stacks/${s.id}/`), cta: 'See the Stack' })
  const stories = opts.stories ?? []
  const storyCard = (s: MenuStory): SiteMenuCard => (s.book ? { key: s.book, title: s.name, line: `${s.headline} ${bookOffer}`, href: u(`books/${s.book}/`), cta: 'Get the book' } : { key: s.slug, title: s.name, line: s.headline, href: u(`stories/${s.slug}/`), cta: 'Read the story' })

  // Ideas: a business from what you already know. The fields carry a face each; the card is one brief with its person.
  const briefCard = (i: Idea, who: string): SiteMenuCard => ({ key: i.slug, title: i.name, line: `${who} could build this. ${partsReady(i)} of ${i.parts.length} parts are ready today.`, href: u(`ideas/${i.slug}/`), cta: 'Open the brief' })
  const cast = IDEA_CAST.map((c) => ({ ...c, brief: ideaBySlug(c.idea)! }))

  // Lab first (founder, 2026-12-28): the lab's own menus lead, and Ideas closes the row.
  const [ideas, ...lab]: SiteMenu[] = [
    {
      id: 'ideas',
      label: 'Ideas',
      href: u('ideas/'),
      sections: ['ideas'],
      line: 'A business that fits what you already know',
      groups: [
        {
          title: 'Start from your field',
          items: cast.slice(0, MAX).map((c): SiteMenuItem => ({ label: fieldName(c.field), href: u(`ideas/?field=${c.field}`), line: c.brief.name, img: u(`ideas/faces/${c.face}.jpg`), card: briefCard(c.brief, c.who) })),
          all: { label: `All ${IDEA_FIELDS.length} fields`, href: u('ideas/#browse') },
        },
        {
          title: 'Start here',
          items: [
            { label: 'The briefs', href: u('ideas/#browse'), line: 'Who pays, why now, and the machine it takes', icon: 'read' },
            { label: 'How we read an idea', href: u('ideas/#ranked'), line: 'Three questions a first-time founder asks', icon: 'calls' },
            { label: 'How your job is changing', href: u('roles/'), line: 'Each role in the words of the people who do it', icon: 'you' },
            { label: 'Can AI do the work?', href: u(BRIDGE_PATH), line: 'What a model does by itself, with every source', icon: 'claims' },
            { label: 'Briefs by email', href: u('ideas/#list'), line: 'At most one email a week', icon: 'email' },
          ],
        },
      ],
      card: briefCard(cast.at(-1)!.brief, cast.at(-1)!.who),
    },
    {
      id: 'signal',
      label: 'Signal',
      href: u('signal/'),
      sections: ['signal'],
      line: 'What your feed claims, checked against recorded runs',
      groups: [
        {
          title: 'The reads',
          items: reads.slice(0, MAX).map((s): SiteMenuItem => ({ label: s.title, href: u(`signal/${s.id}/`), line: s.headline, meta: day(s.date), icon: 'read', card: readCard(s) })),
          all: { label: reads.length > MAX ? `All ${reads.length} reads` : 'All reads', href: u('signal/#reads-h') },
        },
        {
          title: 'Read a post yourself',
          items: [
            { label: 'The recorded demo', href: u('signal/#demo-h'), line: 'One post in, a call on every claim out', icon: 'demo' },
            { label: 'The plugin', href: u('signal/#plugin'), line: 'Read any post from Claude Code or Codex', icon: 'plugin' },
            { label: 'Watching', href: u('signal/#watching'), line: 'Trends the lab has not read claim by claim yet', meta: `${watching}`, icon: 'watch' },
            { label: 'The four calls', href: u('signal/#calls-h'), line: 'Ignore, watch, test or decide, and what each asks of you', icon: 'calls' },
          ],
        },
      ],
      card: readCard(reads[0]),
    },
    {
      id: 'tracks',
      label: 'Tracks',
      href: u('tracks/'),
      sections: ['tracks', 'findings'],
      line: 'Whole stacks measured on real tasks, one area of AI at a time',
      groups: [
        {
          title: 'The tracks',
          two: true,
          items: TRACKS.map((t): SiteMenuItem => ({ label: t.title, href: u(`tracks/${t.id}/`), line: t.tagline, color: t.accent, card: { key: t.id, title: t.findings[0].title, line: `${t.tagline}. ${plural(built(t), 'experiment')} to replay in its lab.`, href: u(`tracks/${t.id}/`), cta: 'Read the assay' } })),
          all: { label: 'All tracks', href: u('tracks/') },
        },
        {
          title: 'Across the tracks',
          two: true,
          items: [
            { label: 'Findings', href: u('findings/'), line: 'What holds in every track', icon: 'findings' },
            { label: 'Claims ledger', href: u('findings/#claims'), line: 'Outside claims, each with a verdict', icon: 'claims' },
            { label: 'Combined stack', href: u('findings/#stack'), line: 'The picks from every track, as one stack', icon: 'stack' },
            { label: 'Timeline', href: u('findings/#timeline'), line: 'When each layer is ready to build on', icon: 'timeline' },
          ],
        },
      ],
      card: { key: 'map', title: `${plural(TRACKS.length, 'track')}, one map`, line: 'Related tracks sit together. Point at a track to see what its lab found.', href: u('tracks/'), cta: 'See every track' },
    },
    {
      id: 'stacks',
      label: 'Stacks',
      href: u('stacks/'),
      sections: ['stacks'],
      line: 'What won in a track, as code you own',
      groups: [
        {
          title: 'Free and open source',
          items: onSale.slice(0, MAX).map((s): SiteMenuItem => ({ label: `${s.name} Stack`, href: u(`stacks/${s.id}/`), line: s.summary, icon: 'stack', card: stackCard(s) })),
          all: { label: 'All Stacks', href: u('stacks/') },
        },
        ...(prototypes.length
          ? [
              {
                title: 'Coming next',
                items: prototypes.slice(0, MAX).map((s): SiteMenuItem => ({ label: `${s.name} Stack`, href: u(`stacks/${s.id}/`), line: s.summary, meta: 'Prototype', icon: 'stack', card: stackCard(s) })),
              },
            ]
          : []),
        // Every Stack out with a station has its recording here, in the Stacks' own order, in a group of its own
        // so the set can grow. A Stack that is held back keeps its station page off the menu until it returns.
        ...(stations.length
          ? [
              {
                title: 'Play a recorded run',
                two: true,
                items: stations.slice(0, MAX).map((s): SiteMenuItem => ({ label: s.station!.label, href: u(`stacks/${s.id}/station/`), line: s.station!.line, icon: 'demo' })),
              },
            ]
          : []),
        {
          title: 'Before you install',
          two: true,
          items: [
            { label: 'What a Stack is', href: u('stacks/#what'), line: 'Code in your repo, on your model key', icon: 'what' },
            { label: 'A Stack or Platform', href: u('stacks/#compare'), line: 'One block, or the whole', icon: 'compare' },
            { label: 'Release notes', href: u('stacks/#releases'), line: 'What changed in every version', icon: 'notes' },
            { label: 'Questions', href: u('stacks/#questions'), line: 'Install, updates and cost to run', icon: 'questions' },
          ],
        },
        {
          title: 'Building for clients',
          two: true,
          items: [
            { label: 'What clients will ask for', href: u(`${BRIDGE_PATH}#around`), line: 'The parts the idea briefs need most', icon: 'claims' },
            { label: 'The findings', href: u('findings/'), line: 'What held up across the tracks', icon: 'findings' },
          ],
        },
      ],
      card: stackCard(onSale[0] ?? STACKS[0]),
    },
    {
      id: 'platform',
      label: 'Platform',
      href: u('platform/'),
      sections: ['platform', 'inform'],
      line: 'The lab, run on your own work',
      groups: [
        {
          title: 'Assay Platform',
          items: [
            { label: 'Overview', href: u('platform/'), line: 'Every Stack and the lab, on your own machines', icon: 'platform' },
            { label: 'Inside an instance', href: u('platform/#tour'), line: 'Every screen, on a demo business', icon: 'demo' },
            { label: 'Inform', href: u('inform-my-stack/'), line: 'Your project in, a measured stack out', icon: 'inform' },
            { label: 'What it sends us', href: u('platform/#sends'), line: 'Every call home, listed', icon: 'sends' },
            { label: 'Release notes', href: u('platform/#releases'), line: 'What changed in every version', icon: 'notes' },
          ],
        },
      ],
      card: { key: 'stacks', title: 'Run every Stack, together', line: `Every Stack in one install, free and open source. Each one runs on your own projects, from one place.`, href: u('platform/#stacks'), cta: 'See what Platform includes' },
    },
    {
      id: 'stories',
      label: 'Stories',
      href: u('stories/'),
      sections: ['stories'],
      line: 'Why each trend matters, and what we built from it',
      groups: [
        ...(stories.length
          ? [
              {
                title: 'Track to Stack stories',
                items: stories.slice(0, MAX).map((s): SiteMenuItem => ({ label: s.name, href: u(`stories/${s.slug}/`), line: s.headline, icon: 'story', card: storyCard(s) })),
                all: { label: stories.length > MAX ? `All ${stories.length} stories` : 'All stories', href: u('stories/') },
              },
            ]
          : []),
        {
          title: 'Keep reading',
          two: true,
          items: [
            ...(stories.length ? [] : [{ label: 'Lab stories', href: u('stories/'), line: 'The trend, the players, what the lab measured', icon: 'story' } as SiteMenuItem]),
            { label: 'Lab books', href: u('books/'), line: 'Each story as an EPUB and a PDF, free by email', icon: 'book' },
            { label: 'One email per story', href: '#signup', line: 'Each new story, in your inbox', icon: 'email' },
            { label: 'Feed', href: u('stories/feed.xml'), line: 'The stories as RSS', icon: 'feed' },
          ],
        },
      ],
      card: stories[0] ? storyCard(stories[0]) : { key: 'books', title: 'Lab books', line: 'Each Track to Stack story as a book to keep, free by email.', href: u('books/'), cta: 'See the books' },
    },
  ]
  return [...lab, ideas, ...(opts.extra ?? [])]
}

// Every lab and the hub load this package, so the header has its menus everywhere. The hub registers them again with
// its stories and the cards' pictures.
registerSiteMenus(() => buildSiteMenus())

/** The Ideas page showing only the ideas a reader answered on or shortlisted. */
export const YOUR_IDEAS = 'yours'
// What the header needs to list a reader's own ideas (lab-kit, reader-read.tsx): a brief's name, address and person.
registerReaderSite({
  idea: (slug) => {
    const i = ideaBySlug(slug)
    return i && { name: i.name, href: siteUrl(`http://localhost:5170/ideas/${i.slug}/`), img: siteUrl(`http://localhost:5170/ideas/faces/${ideaPerson(i).face}.jpg`), questions: IDEA_RUBRIC.length }
  },
  yours: siteUrl(`http://localhost:5170/ideas/?field=${YOUR_IDEAS}#browse`),
})
