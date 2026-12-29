/**
 * Each Stack's release notes, public: what changed in every version, from the buyer-facing CHANGELOG.md in the private
 * Stacks repo. `pnpm --filter @stackassay/tracks sync:releases` copies them into stack-releases.gen.ts; the site shows
 * them on /stacks/, serves /stacks/<id>/releases.json (the release emails read it) and an Atom feed.
 */
import { PLATFORM_RELEASE_DATA, RELEASE_DATA } from './stack-releases.gen'

export interface StackRelease {
  version: string
  /** YYYY-MM-DD */
  date: string
  /** One line per change, in buyer language; may hold `inline code`. */
  notes: string[]
}

export interface StackReleases {
  /** The Stack's id (stacks.ts). */
  id: string
  /** Its npm package on the Stack Assay registry. */
  package: string
  /** Newest first. */
  releases: StackRelease[]
}

export const STACK_RELEASES: StackReleases[] = RELEASE_DATA

export const releasesFor = (id: string) => STACK_RELEASES.find((r) => r.id === id)

/**
 * Assay Platform's release notes, from packages/platform/CHANGELOG.md in the Stacks repo, written by
 * `sync:releases --only platform` when `pnpm release platform --live` publishes; null until its first live release.
 * The site shows them on /platform/ and Account, and serves /platform/releases.json.
 */
export const PLATFORM_RELEASES: StackReleases | null = PLATFORM_RELEASE_DATA

/** Platform installs globally (the assay-platform command). */
export const PLATFORM_UPGRADE = 'npm i -g @stackassay/platform@latest'

/** The one-line upgrade a buyer runs. Pure. */
export const upgradeCommand = (pkg: string) => `npm i ${pkg}@latest`

const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/

/**
 * Release notes from a CHANGELOG.md, newest first. Reads both house formats: `## 0.1.1 (2026-11-20)` and Keep a
 * Changelog's `## [0.1.0] - 2026-11-20`. Each bullet (with its wrapped lines) and each plain paragraph is one note;
 * `###` group headings and `Unreleased` are skipped. Pure.
 */
export function parseChangelog(md: string): StackRelease[] {
  const out: StackRelease[] = []
  let cur: StackRelease | null = null
  let note: string[] | null = null
  const flush = () => {
    if (cur && note?.length) cur.notes.push(note.join(' ').replace(/\s+/g, ' ').trim())
    note = null
  }
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd()
    const h2 = line.match(/^## \[?([^\]\s]+)\]?(?:\s*(?:-|\()\s*(\d{4}-\d{2}-\d{2})\)?)?/)
    if (h2) {
      flush()
      cur = SEMVER.test(h2[1]) && h2[2] ? { version: h2[1], date: h2[2], notes: [] } : null
      if (cur) out.push(cur)
      continue
    }
    if (!cur) continue
    if (/^#{1,6} /.test(line) || !line.trim()) {
      flush()
      continue
    }
    const bullet = line.match(/^\s*[-*] (.*)$/)
    if (bullet) {
      flush()
      note = [bullet[1]]
    } else if (note) note.push(line.trim())
    else note = [line.trim()]
  }
  flush()
  return out
}
