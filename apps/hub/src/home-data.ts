import { clipDate, trendTracks, type Citation, type HomeContent, type StoryCard, type Trend } from '@stackassay/pages'
import citations from '../content/stories/citations.json'
import { LAB_RESULTS, TRENDS } from '@stackassay/tracks'
import { PRESETS } from './inform/presets'
import storiesData from './stories/stories-lite.gen.json'
import type { StoriesLite } from './stories/types'

export { clipDate, TRENDS, type Citation, type Trend }

/**
 * The home page's flywheel (2026-11-23): trends, the tracks they feed, findings, stories, Stacks, Inform.
 * The trends live in @stackassay/tracks (TRENDS) so Assay Platform can rank them too; each is a source the lab stories
 * already cite (`content/stories/citations.json`), copied there. home.test.ts checks each copy matches that file and
 * each quoted value exists.
 */
const CITES = citations as Citation[]
export const citation = (id: string): Citation => {
  const c = CITES.find((x) => x.id === id)
  if (!c) throw new Error(`No citation ${id}`)
  return c
}


/** The tracks the trends feed, in the order they first appear. */
export const TREND_TRACKS = trendTracks(TRENDS)

/** Five findings from those tracks: track id and the finding's index on the track. */
export const HOME_FINDINGS: { track: string; index: number }[] = [
  { track: 'software-factories', index: 0 },
  { track: 'software-factories', index: 3 },
  { track: 'agent-harnesses', index: 0 },
  { track: 'agent-simulation', index: 1 },
  { track: 'agent-simulation', index: 2 },
]

/** The home page's content (`HomeFlywheel` in @stackassay/pages): trends with their sources, findings, examples, stories. */
export function homeContent(): HomeContent {
  return {
    trends: TRENDS,
    findings: HOME_FINDINGS,
    examples: PRESETS,
    stories: storyCards(),
  }
}

/**
 * The story list's cards, newest first, read from the pre-rendered list (gen:pages). Plain string matching on our own
 * generated markup, so the home page also renders at build time, where there is no DOM (scripts/prerender.tsx).
 */
function storyCards(): StoryCard[] {
  const body = (storiesData as StoriesLite).index.body
  const list = /<ul class="story-list"[^>]*>([\s\S]*)<\/ul>/.exec(body)?.[1] ?? body
  const first = (html: string, re: RegExp) => re.exec(html)?.[1] ?? ''
  return list
    .split(/<li>(?=<a class="thumb")/)
    .slice(1)
    .map((li) => ({
      href: text(first(li, /<h2><a href="([^"]*)"/)),
      img: text(first(li, /class="thumb"[^>]*><img src="([^"]*)"/)),
      when: text(first(li, /<p class="when">([\s\S]*?)<\/p>/)),
      date: text(first(li, /<time datetime="([^"]*)"/)),
      title: text(first(li, /<h2>([\s\S]*?)<\/h2>/)),
      subtitle: text(first(li, /<p class="subtitle">([\s\S]*?)<\/p>/)),
    }))
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }

/** A fragment's text: tags dropped, character references decoded. */
function text(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITIES[e.toLowerCase()] ?? m)))
}

/**
 * The hero's proof that the stack, not only the model, sets the result: on the harness lab's hard tasks, one model, the
 * dearest harness's cost per solved task over the cheapest's (the stories' `harness.hard.spread`), e.g. "4.9×".
 */
export function harnessCostSpread(): string {
  const r = LAB_RESULTS.find((x) => x.key === 'agent-harnesses/same-model')
  if (!r) throw new Error('No agent-harnesses/same-model lab result')
  const per = Object.values(r.arms).map((a) => a.usdPerPass).filter((x) => x > 0)
  return `${(Math.max(...per) / Math.min(...per)).toFixed(1)}\u00d7`
}
