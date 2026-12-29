#!/usr/bin/env node
/**
 * The chain a push to main must pass, defined once.
 *
 *   pnpm preflight                 run every step on the committed tree and stamp it when all pass
 *   node scripts/preflight.mjs check <commit>   exit 0 when that commit's tree carries a green stamp
 *
 * CI runs the gate steps in its `check` job, ahead of the deploy, and the signal step (the browser audit) in its
 * `audit` job, beside the deploy. The deploy does not wait for the audit because the audit already passed here, on
 * the same tree: the pre-push hook (scripts/git-hooks/pre-push) refuses a push to main without this stamp. The
 * stamp is the git tree hash, so it holds for any commit with the same files and for no other.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const STAMP = resolve(root, '.cache/preflight.json')

/** Each step and the CI lane it runs in: `gate` holds the deploy, `signal` runs beside it. */
export const STEPS = [
  { name: 'typecheck', lane: 'gate' },
  { name: 'test', lane: 'gate' },
  { name: 'build:site', lane: 'gate' },
  { name: 'check:site', lane: 'gate' },
  { name: 'check:seo', lane: 'gate' },
  { name: 'audit:site', lane: 'signal' },
]

const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const treeOf = (commit) => git('rev-parse', `${commit}^{tree}`)
const dirty = () => git('status', '--porcelain')

function readStamp() {
  try {
    return JSON.parse(readFileSync(STAMP, 'utf8'))
  } catch {
    return null
  }
}

function check(commit) {
  const stamp = readStamp()
  if (stamp?.tree && stamp.tree === treeOf(commit)) return 0
  console.error(`preflight: no green stamp for ${commit.slice(0, 9)}. Run \`pnpm preflight\` on a clean tree, then push.`)
  return 1
}

function run() {
  if (dirty()) {
    console.error('preflight: commit or stash your changes first. The stamp covers the committed tree only.')
    return 1
  }
  const tree = treeOf('HEAD')
  for (const step of STEPS) {
    console.log(`\npreflight: ${step.name}`)
    const r = spawnSync('pnpm', [step.name], { cwd: root, stdio: 'inherit' })
    if (r.status !== 0) {
      console.error(`\npreflight: ${step.name} failed. Nothing stamped.`)
      return 1
    }
  }
  // A step that rewrote a tracked file means the committed tree is not what was checked.
  if (dirty() || treeOf('HEAD') !== tree) {
    console.error('\npreflight: the tree changed while the chain ran (a generated file is stale?). Commit it and run again.')
    return 1
  }
  mkdirSync(dirname(STAMP), { recursive: true })
  writeFileSync(STAMP, `${JSON.stringify({ tree, at: new Date().toISOString(), steps: STEPS.map((s) => s.name) }, null, 2)}\n`)
  console.log(`\npreflight: green. Stamped tree ${tree.slice(0, 9)}.`)
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, arg] = process.argv.slice(2)
  process.exit(cmd === 'check' ? check(arg ?? 'HEAD') : run())
}
