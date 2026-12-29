/**
 * Which files make up each public page, for the sitemap's <lastmod> (ADR 0035): the last commit that touched any of
 * them is when the page last changed. Every page includes its own HTML entry (title, description, head tags).
 * check:seo fails when a sitemap URL has no rule here, so a new page must say what it is made of.
 */
const T = 'packages/tracks/src'
const H = 'apps/hub/src'
/** Writes these pages' text into their built HTML; a change to it changes what a crawler reads. */
const P = 'apps/hub/scripts/prerender.tsx'

/** [pattern on the page path ("" is home), files and folders relative to the repo root] */
export const SOURCES = [
  [/^$/, () => ['packages/pages/src/Ideas.tsx', `${H}/pages.tsx`, 'packages/pages/src/HeroMap.tsx', 'packages/pages/src/Home.tsx', `${H}/home-data.ts`, 'apps/hub/content/stories', T, P]],
  [/^ideas\/$/, () => ['packages/pages/src/Ideas.tsx', `${T}/ideas.ts`, `${T}/ideas.gen.json`, P]],
  [/^ideas\/([^/]+)\/$/, () => ['packages/pages/src/Ideas.tsx', `${T}/ideas.ts`, `${T}/ideas.gen.json`, P]],
  [/^roles\/$/, () => ['packages/pages/src/Roles.tsx', `${T}/roles.ts`, `${T}/roles-lite.gen.json`, P]],
  [/^roles\/([^/]+)\/$/, () => ['packages/pages/src/Roles.tsx', `${T}/roles.ts`, `${T}/roles.gen.json`, P]],
  [/^tracks\/$/, () => [`${H}/sections.tsx`, `${H}/Explainers.tsx`, T, P]],
  [/^tracks\/([^/]+)\/$/, (m) => [`${T}/${m[1]}.ts`, `${T}/players/${m[1]}.ts`, `${T}/explainers/${m[1]}.ts`, P]],
  [/^stories\/$/, () => ['apps/hub/content/stories']],
  [/^stories\/([^/]+)\/$/, (m) => [`apps/hub/content/stories/${m[1]}.md`, 'apps/hub/content/stories/citations.json', `apps/hub/public/stories/figures`, `${H}/station-shots.ts`]],
  [/^books\/$/, () => ['apps/hub/content/stories', `${H}/Books.tsx`, 'packages/pages/src/BookPages.tsx', 'packages/pages/src/books.ts']],
  [/^books\/([^/]+)\/$/, () => ['apps/hub/content/stories', `${H}/Books.tsx`, 'packages/pages/src/BookPages.tsx', 'packages/pages/src/books.ts', 'apps/hub/scripts/books']],
  [/^findings\/$/, () => [T, `${H}/ClaimsLedger.tsx`, `${H}/sections.tsx`]],
  [/^what-ai-can-do\/$/, () => ['packages/pages/src/Bridge.tsx', 'packages/pages/src/BridgeIntro.tsx', 'packages/pages/src/BridgeHeatmap.tsx', `${T}/bridge.gen.json`]],
  [/^signal\/$/, () => [`${T}/signals.ts`, 'packages/pages/src/SignalPages.tsx', P]],
  [/^signal\/([^/]+)\/$/, () => [`${T}/signals.ts`, `${T}/claims.ts`, 'packages/pages/src/SignalPages.tsx', P]],
  [/^inform-my-stack\/$/, () => [`${H}/inform`, 'packages/inform/src']],
  [/^stacks\/$/, () => [`${H}/Stacks.tsx`, `${T}/stacks.ts`, `${T}/case-studies.ts`]],
  [/^stacks\/([^/]+)\/$/, () => [`${H}/StackPage.tsx`, `${H}/Stacks.tsx`, `${T}/stacks.ts`, `${T}/case-studies.ts`, `${T}/stack-releases.gen.ts`]],
  [/^stacks\/([^/]+)\/station\/$/, () => ['packages/station/src', P]],
  [/^platform\/$/, () => [`${H}/PlatformPage.tsx`, `${H}/platform-data.ts`]],
  [/^pricing\/$/, () => [`${H}/Pricing.tsx`]],
  [/^about\/$/, () => [`${H}/About.tsx`]],
  [/^privacy\/$/, () => [`${H}/Legal.tsx`]],
]

/** The files behind a page path, or null when no rule covers it. */
export function sourcesFor(path) {
  for (const [re, files] of SOURCES) {
    const m = path.match(re)
    if (m) return [`apps/hub/${path}index.html`, ...files(m)]
  }
  return null
}
