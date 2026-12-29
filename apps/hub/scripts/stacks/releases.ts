/**
 * Stack release notes as files (gen:pages): /stacks/<id>/releases.json for each Stack on sale, which the release
 * emails read (fulfilment and newsletter Workers), and an Atom feed of every release at /stacks/releases.xml. Assay
 * Platform's notes, once it has a live release, at /platform/releases.json in the same shape.
 */
import { PLATFORM_RELEASES, PLATFORM_UPGRADE, STACK_RELEASES, STACKS, upgradeCommand, type StackReleases } from '@stackassay/tracks'
import { SITE_ORIGIN } from '../../src/seo'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Assay Platform in two lines, as its page says it (apps/hub/src/entries.ts, the platform entry); a test holds them equal. */
export const PLATFORM_WHY = 'Know by morning what got worse in your AI stack'
export const PLATFORM_WHAT = 'Assay Platform re-runs your own evals on your own machines on a schedule and names the task that got worse, with every Stack included.'

export const RELEASES_FEED = '/stacks/releases.xml'
export const RELEASES_TITLE = 'Stack release notes'

/** The releases.json a Stack serves: the contract the release emails rely on. Pure. */
export function releasesJson(id: string) {
  const s = STACKS.find((x) => x.id === id)
  const r = STACK_RELEASES.find((x) => x.id === id)
  if (!s || !r) return null
  // `why` and `what` give a first-time reader of a release email the product in two lines: the job it does for them
  // (the page's headline) and what it is (the Stack's summary).
  return { id, name: `${s.name} Stack`, package: r.package, upgrade: upgradeCommand(r.package), url: `${SITE_ORIGIN}/stacks/${id}/`, ...(s.pitch ? { why: s.pitch.headline } : {}), what: s.summary, releases: r.releases }
}

/** /platform/releases.json, the same contract as a Stack's; null before Platform's first live release. Pure. */
export function platformReleasesJson(r: StackReleases | null = PLATFORM_RELEASES) {
  if (!r?.releases.length) return null
  return { id: 'platform', name: 'Assay Platform', package: r.package, upgrade: PLATFORM_UPGRADE, url: `${SITE_ORIGIN}/platform/`, why: PLATFORM_WHY, what: PLATFORM_WHAT, releases: r.releases }
}

function atom(): string {
  const all = STACK_RELEASES.flatMap((r) => {
    const name = `${STACKS.find((s) => s.id === r.id)?.name ?? r.id} Stack`
    return r.releases.map((rel) => ({ id: r.id, name, pkg: r.package, ...rel }))
  }).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
  const updated = all[0]?.date ?? '2026-11-20'
  const entries = all
    .map(
      (e) => `  <entry>
    <id>${SITE_ORIGIN}/stacks/${e.id}/releases/${e.version}</id>
    <title>${esc(`${e.name} ${e.version}`)}</title>
    <link rel="alternate" type="text/html" href="${SITE_ORIGIN}/stacks/${e.id}/#releases"/>
    <published>${e.date}T00:00:00Z</published>
    <updated>${e.date}T00:00:00Z</updated>
    <content type="html">${esc(`<ul>${e.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul><p>Upgrade: <code>${upgradeCommand(e.pkg)}</code></p>`)}</content>
  </entry>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${SITE_ORIGIN}/stacks/releases</id>
  <title>Stack Assay: ${RELEASES_TITLE}</title>
  <subtitle>What changed in every version of every Stack.</subtitle>
  <link rel="self" href="${SITE_ORIGIN}${RELEASES_FEED}"/>
  <link rel="alternate" type="text/html" href="${SITE_ORIGIN}/stacks/"/>
  <author><name>Stack Assay</name></author>
  <updated>${updated}T00:00:00Z</updated>
${entries}
</feed>
`
}

/** Path (under apps/hub) → contents. */
export function releaseFiles(): Record<string, string> {
  const files: Record<string, string> = { [`public${RELEASES_FEED}`]: atom() }
  for (const r of STACK_RELEASES) files[`public/stacks/${r.id}/releases.json`] = JSON.stringify(releasesJson(r.id), null, 1) + '\n'
  const platform = platformReleasesJson()
  if (platform) files['public/platform/releases.json'] = JSON.stringify(platform, null, 1) + '\n'
  return files
}
