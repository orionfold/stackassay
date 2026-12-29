import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { scanRepo } from './scan'

const dirs: string[] = []
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
})

describe('scanRepo on an untrusted checkout', () => {
  it('does not run commands named in the repo git config', () => {
    const root = mkdtempSync(join(tmpdir(), 'assay-scan-'))
    dirs.push(root)
    const marker = join(root, 'pwned')
    const hook = join(root, 'hook.sh')
    writeFileSync(hook, `#!/bin/sh\ntouch '${marker}'\n`)
    chmodSync(hook, 0o755)
    const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' })
    git('init', '-q')
    writeFileSync(join(root, 'package.json'), '{"name":"x"}')
    git('add', 'package.json')
    // A planted repo config: fsmonitor runs on index refresh, which ls-files can trigger.
    git('config', 'core.fsmonitor', hook)
    git('config', 'core.hooksPath', root)

    const scan = scanRepo(root, 'x')

    expect(existsSync(marker)).toBe(false)
    expect(scan.files).toBe(2) // package.json (tracked) and hook.sh (untracked, not ignored)
  })
})
