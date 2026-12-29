import { BRIDGE, BRIDGE_ROWS, IDEAS, IDEAS_PUBLISHED, IDEAS_TARGET, ROLES, SIGNALS, STACKS, TRACKS } from '@stackassay/tracks'
import storiesData from './stories/stories.gen.json'
import { BOOKS_GEN } from '@stackassay/pages/books'
import { bookHeadline } from '@stackassay/pages/books'
import { seoHead, stackProductLd } from './seo'
import type { StoriesGen } from './stories/types'
import { STATIONS } from '@stackassay/station/copy'

/**
 * The hub's routes as HTML entries (static multi-page build, ADR 0021). Each file is a real page with its own title and
 * description, so links from email and chat preview properly. `pnpm --filter @stackassay/hub gen:pages` writes them;
 * pages.test.ts fails when a file is missing or stale.
 */
export interface Entry {
  file: string
  page: string
  slug?: string
  title: string
  description: string
  /** Public but not for search (seo.ts adds noindex, the sitemap leaves it out). */
  noindex?: true
  /** Extra head tags (canonical, Open Graph, JSON-LD, citation_*): lab stories (ADR 0034). seo.ts adds what is missing. */
  head?: string
  /** Extra JSON-LD nodes (seo.ts): a Stack page's Product. */
  ld?: object[]
  /** The page's name in its breadcrumb when the title is a headline (seo.ts). */
  crumb?: string
  /** Pre-rendered page content inside #root, so the page reads without JavaScript: lab stories (ADR 0034). */
  body?: string
}

/** A description cut at a word, for a search result. */
/** A search result shows about 60 characters of a title. */
export const TITLE_MAX = 60
/** A brief's title is its idea's name; the site's name follows only where a search result has room for both. */
const fits = (title: string) => (title.length <= TITLE_MAX ? title : null)
/** A shorter title for a brief whose name is longer than a search result shows. The page's heading keeps the full name. */
export const IDEA_SHORT_TITLES: Record<string, string> = {
  'multi-state-charitable-solicitation-registration-for-small-nonprofits': 'Charitable solicitation registration for small nonprofits',
  'multi-state-medical-licence-applications-for-telehealth-clinicians': 'Multi-state medical licences for telehealth clinicians',
  'surprise-billing-dispute-packets-for-out-of-network-providers': 'Surprise billing dispute packets for out-of-network care',
  'epub-accessibility-remediation-for-the-european-accessibility-act': 'EPUB accessibility fixes for the European Accessibility Act',
  'deduction-recovery-for-food-brands-selling-through-distributors': 'Deduction recovery for food brands sold via distributors',
  'chargeback-dispute-packets-for-subscription-and-travel-merchants': 'Chargeback packets for subscription and travel merchants',
  'visa-sponsoring-employer-job-feed-for-international-graduates': 'Visa-sponsoring employer job feed for foreign graduates',
  'simple-permit-packets-for-reroofs-water-heaters-and-hvac-changeouts': 'Permit packets for reroofs, water heaters and HVAC swaps',
  'medicaid-billing-and-visit-verification-clean-up-for-home-care': 'Medicaid billing and visit verification fixes for home care',
  'google-business-profile-reinstatement-and-upkeep-for-local-trades': 'Google Business Profile reinstatement for local trades',
  'coach-background-and-safety-training-checks-for-youth-leagues': 'Coach background and safety checks for youth leagues',
  'county-specific-eviction-filing-packets-for-property-managers': 'County eviction filing packets for property managers',
  'benefit-manager-audit-response-packets-for-independent-pharmacies': 'Benefit manager audit responses for independent pharmacies',
  'course-material-accessibility-remediation-for-public-colleges': 'Course material accessibility fixes for public colleges',
  'foreign-registration-and-annual-reports-for-remote-tiny-companies': 'Foreign registration and annual reports for tiny companies',
  'brief-cite-checking-and-court-rule-formatting-for-small-firms': 'Cite-checking and court-rule formatting for small firms',
  'insurance-eligibility-checked-before-every-dental-appointment': 'Insurance eligibility checked before each dental visit',
}
export const ideaTitle = (i: { slug: string; name: string }) => fits(`${i.name} | Stack Assay`) ?? IDEA_SHORT_TITLES[i.slug] ?? i.name
const clip = (s: string, n = 199) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '')}…`)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** `gen` defaults to the stories written by the last `gen:pages`; gen-pages passes the freshly compiled ones. */
export function entries(gen: StoriesGen = storiesData as StoriesGen): Entry[] {
  return [
    { file: 'index.html', page: 'home', title: 'Stack Assay: test AI on real work before you trust it', description: 'Stack Assay runs AI models and agents on real tasks and publishes what failed. The research, the Stacks and Assay Platform are free and open source.' },
    // Ideas (2026-12-02): every published brief by field, and a page per brief (packages/tracks/src/ideas.ts).
    { file: 'ideas/index.html', page: 'ideas', title: 'Ideas: a business that fits what you already know | Stack Assay', crumb: 'Ideas', description: `${IDEAS_PUBLISHED} of ${IDEAS_TARGET.toLocaleString('en-US')} idea briefs published, ranked in the open. Each names who pays, what they pay and why now, and the machine it takes.` },
    ...IDEAS.map((i) => ({ file: `ideas/${i.slug}/index.html`, page: 'idea', slug: i.slug, title: ideaTitle(i), crumb: i.name, description: clip(i.outcome, 160) })),
    // Roles (2026-12-20): how a job is changing, in its sources' words, and the briefs its jobs answer (packages/tracks/src/roles.ts).
    { file: 'roles/index.html', page: 'roles', title: 'Roles: how your job is changing with AI | Stack Assay', crumb: 'Roles', description: `${ROLES.length} roles, each a short list of jobs traced across eras in the words of the people who do them and the companies hiring for them, every line beside its source, with the idea briefs each role can build.`, head: '<link rel="alternate" type="text/markdown" href="/roles.md" title="Markdown" />' },
    ...ROLES.map((r) => ({ file: `roles/${r.role}/index.html`, page: 'role', slug: r.role, title: fits(`${r.title}: how the job is changing with AI | Stack Assay`) ?? fits(`${r.title}: the job with AI | Stack Assay`) ?? `${r.title} | Stack Assay`, crumb: r.title, description: clip(r.summary, 160), head: `<link rel="alternate" type="text/markdown" href="/roles/${r.role}.md" title="Markdown" />` })),
    // The founder's profile (2026-12-20): his published work read line by line, brought over from Timepluck.
    // What AI can do, row by row (2026-12-05): the capabilities behind every brief's claim that AI can do the work.
    { file: 'what-ai-can-do/index.html', page: 'bridge', title: 'Can today’s AI do the work? Twelve capabilities | Stack Assay', crumb: 'What AI can do', description: `${BRIDGE_ROWS.length} things a model does by itself: how well, where it stops, what gets built around it, and how much that changed the result. ${BRIDGE.totals.cites} citations from ${BRIDGE.totals.sources} sources, and an empty cell stays empty.`, head: '<link rel="alternate" type="text/markdown" href="/what-ai-can-do.md" title="Markdown" />' },
    { file: 'tracks/index.html', page: 'tracks', title: 'Tracks | Stack Assay', description: 'Every area of AI the lab studies end to end: the trend, the players, a lab that runs the options on real tasks, and the stack we would build on.' },
    ...TRACKS.map((t) => ({ file: `tracks/${t.id}/index.html`, page: 'track', slug: t.id, title: `${t.title}: the assay | Stack Assay`, description: `${t.tagline}. ${t.findings[0].title}.`, head: `<link rel="alternate" type="text/markdown" href="/tracks/${t.id}.md" title="Markdown" />` })),
    // Lab stories (ADR 0034): pre-rendered from content/stories by gen:pages.
    { file: 'stories/index.html', page: 'stories', title: 'Lab stories | Stack Assay', description: 'Why an AI trend matters, who the players are, what our lab measured, and the Stack we built from what won, with PDF and Markdown copies.', head: gen.index.head, body: gen.index.body },
    ...gen.stories.map((s) => ({ file: `stories/${s.slug}/index.html`, page: 'story', slug: s.slug, title: `${s.title} | Stack Assay`, description: s.description, head: s.head, body: s.body })),
    // Signal: the desk and a page per trend read (packages/tracks/src/signals.ts).
    { file: 'signal/index.html', page: 'signals', title: 'Signal: what the feed is arguing about, assayed | Stack Assay', description: 'A letter, a benchmark or a launch takes over the feed. We break it into claims you can test, each set beside runs our lab has recorded.', head: '<link rel="alternate" type="text/markdown" href="/signal.md" title="Markdown" />' },
    ...SIGNALS.map((s) => ({ file: `signal/${s.id}/index.html`, page: 'signal', slug: s.id, title: `${s.headline} | Stack Assay`, description: s.description, crumb: s.title, head: `<link rel="alternate" type="text/markdown" href="/signal/${s.id}.md" title="Markdown" />` })),
    // Lab books: a landing page per book with the form; the EPUB and PDF are emailed, never in the build.
    { file: 'books/index.html', page: 'books', title: 'Lab books | Stack Assay', description: 'Each Track to Stack story as a book to keep, with what our lab measured and what won, as an EPUB for Apple Books or Kindle and a PDF to print.' },
    ...BOOKS_GEN.map((b) => ({ file: `books/${b.slug}/index.html`, page: 'book', slug: b.slug, title: `${bookHeadline(b)} | Stack Assay`, description: `${b.subtitle} The book, free by email.` })),
    { file: 'findings/index.html', page: 'findings', title: 'Findings across tracks | Stack Assay', description: 'What holds across every track: the shared stack, themes, capabilities, timeline and the claims ledger.', head: '<link rel="alternate" type="text/markdown" href="/findings.md" title="Markdown" />' },
    // Inform (ADR 0029): recorded worked examples on the public site, the live feature in Assay Platform.
    { file: 'inform-my-stack/index.html', page: 'inform', title: 'Inform: your project in, a measured stack out | Stack Assay', description: 'A business and its project in, a stack out: every pick cites a result the lab measured. Recorded runs on worked examples.' },
    // Stacks (ADR 0026): what a Stack is, each Stack with its release notes, how it was measured.
    { file: 'stacks/index.html', page: 'stacks', title: 'Stacks | Stack Assay', description: 'The stack that won in a track’s lab, as code you own: it runs in your own CI on your own model key, and you pull an update when the lab finds better.', head: '<link rel="alternate" type="application/atom+xml" href="/stacks/releases.xml" title="Stack release notes" />\n    <link rel="alternate" type="text/markdown" href="/stacks.md" title="Markdown" />' },
    // One product page per Stack, and Assay Platform's, under the catalog (2026-11-23).
    ...STACKS.map((s) => {
      const file = `stacks/${s.id}/index.html`
      // With a first-screen pitch, the title is the job and the description its card line, so a search result, a
      // share card and an ad all open the way the page does. The product's name stays in the JSON-LD.
      return { file, page: 'stack', slug: s.id, title: `${s.pitch?.headline ?? `${s.name} Stack`} | Stack Assay`, description: s.pitch?.card ?? s.summary, crumb: `${s.name} Stack`, head: `<link rel="alternate" type="text/markdown" href="/stacks/${s.id}.md" title="Markdown" />`, ld: [stackProductLd({ id: s.id, name: `${s.name} Stack`, summary: s.summary, file })] }
    }),
    // A Stack's station on the lab's recorded run: the Stack's screen, played (packages/station).
    ...STATIONS.map((s) => ({ file: `stacks/${s.stack}/station/index.html`, page: 'station', slug: s.stack, title: s.title, description: s.description, crumb: 'Station' })),
    { file: 'platform/index.html', page: 'platform', title: 'Know by morning what got worse in your AI stack | Stack Assay', crumb: 'Assay Platform', description: 'Assay Platform re-runs your own evals on your own machines on a schedule and names the task that got worse, with every Stack included.' },
    // The old pricing address (2026-12-28): one short page saying everything is free and open source, and where to get it.
    { file: 'pricing/index.html', page: 'pricing', title: 'Free and open source | Stack Assay', crumb: 'Free and open source', description: 'Stack Assay’s research, every Stack and Assay Platform are free and open source under the Apache 2.0 licence, published by Orionfold LLC.' },
    // Every newsletter email's "Change topics or unsubscribe" opens this; the link's proof is in the fragment.
    { file: 'email/index.html', page: 'email', title: 'Your email | Stack Assay', description: 'Choose which Stack Assay emails you get, or unsubscribe from all of them.', noindex: true },
    { file: 'account/index.html', page: 'account', title: 'Account | Stack Assay', description: 'Your Stack Assay account: your saved read of the idea briefs, your calls, what you kept, your asks and your email choices.', noindex: true },
    { file: 'about/index.html', page: 'about', title: 'About | Stack Assay', description: 'An assay office for AI stacks: how the lab tests a stack, the independence rules every result follows, and how to read a verdict.' },
    { file: 'privacy/index.html', page: 'privacy', title: 'Privacy | Stack Assay', description: 'What Stack Assay collects, why, where it is kept and how to have it deleted. We do not sell personal data.' },
    // Cloudflare Pages serves this for any path with no page (ADR 0021).
    { file: '404.html', page: 'notfound', title: 'Page not found | Stack Assay', description: 'There is no page at this address. The tracks, findings and lab pages are linked from here.' },
  ]
}

export function entryHtml(e: Entry): string {
  const depth = e.file.split('/').length - 1
  const src = `${'../'.repeat(depth) || './'}src/main.tsx`
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <meta name="theme-color" content="#f9fafb" />
    <title>${esc(e.title)}</title>
    <meta name="description" content="${esc(e.description)}" />${[e.head, ...seoHead(e)].filter(Boolean).map((t) => `\n    ${t}`).join('')}
  </head>
  <body>
    <div id="root" data-page="${e.page}"${e.slug ? ` data-slug="${e.slug}"` : ''}>${e.body ?? ''}</div>
    <script type="module" src="${src}"></script>
  </body>
</html>
`
}
