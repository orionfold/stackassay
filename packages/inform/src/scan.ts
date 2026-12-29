import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import { classify, TEXT_FILE, type ScanFile } from './classify'
import type { RepoScan } from './types'

/** Skip generated or bulky text; recorded traces count as files but their contents are not scanned. */
const SKIP_TEXT = /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$|\/traces\/[^/]+\.json$/
const MAX_TEXT_BYTES = 400_000

/**
 * Git options for reading a checkout we don't trust. Command-line config beats the repo's own .git/config, so a
 * planted core.fsmonitor (runs on index refresh), hooks or untracked-cache helper can't run commands on the host.
 */
export const UNTRUSTED_GIT = ['-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null', '-c', 'core.untrackedCache=false'] as const

/**
 * Node-only: read a local git checkout's tracked and untracked-but-not-ignored files, so gitignored secrets and caches
 * are never opened. `scanRepo` classifies what this returns.
 */
export function readRepo(root: string): { files: ScanFile[]; hasRemote: boolean } {
  const git = (...args: string[]) => execFileSync('git', [...UNTRUSTED_GIT, '-C', root, ...args], { encoding: 'utf8' })
  const paths = git('ls-files', '--cached', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)
  const files: ScanFile[] = []
  for (const path of paths) {
    let size = 0
    try {
      const st = statSync(join(root, path))
      if (!st.isFile()) continue
      size = st.size
    } catch {
      continue // deleted in the working tree
    }
    const wantText = TEXT_FILE.test(path) && !SKIP_TEXT.test(path) && size <= MAX_TEXT_BYTES
    files.push({ path, text: wantText ? readFileSync(join(root, path), 'utf8') : undefined })
  }
  return { files, hasRemote: git('remote').trim().length > 0 }
}

/** Node-only: scan a local git checkout (this repo today; a cloned GitHub repo later). */
export function scanRepo(root: string, name = basename(root)): RepoScan {
  const { files, hasRemote } = readRepo(root)
  return classify(files, { name, scannedAt: new Date().toISOString().slice(0, 10), hasRemote })
}
