/** Every task's check fails on the starter repo and passes on its reference solution; starter tests pass. */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { passed } from '../../harness-lab/sandbox/experiment'
import { applyBug, BUGS } from './bugs'
import { loadTasks, TICKET_LEVELS } from './tasks'

const hasPython = spawnSync('python3', ['--version']).status === 0
const NONCE = 'factory-nonce-1234'
const TASKS = loadTasks()

function workspace(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'factory-task-'))
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true })
    writeFileSync(join(dir, p), c)
  }
  return dir
}

function grade(files: Record<string, string>, check: string) {
  const dir = workspace(files)
  try {
    writeFileSync(join(dir, '..', `${dir.split('/').pop()}-check.py`), check)
    const r = spawnSync('python3', ['-I', join(dir, '..', `${dir.split('/').pop()}-check.py`)], { cwd: dir, encoding: 'utf8', input: `${NONCE}\n`, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }, timeout: 60_000 })
    return { pass: passed(r.status, r.stdout, NONCE), out: `${r.stdout}${r.stderr}` }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

function unittests(files: Record<string, string>) {
  const dir = workspace(files)
  try {
    const r = spawnSync('python3', ['-m', 'unittest', 'discover', '-s', 'tests'], { cwd: dir, encoding: 'utf8', input: `${NONCE}\n`, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }, timeout: 60_000 })
    return { ok: r.status === 0, out: r.stderr }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe('factory tasks', () => {
  it('has six tasks, each with three tickets that name its interface', () => {
    expect(TASKS.map((t) => t.id)).toHaveLength(6)
    for (const t of TASKS) for (const l of TICKET_LEVELS) expect(t.tickets[l].length, `${t.id} ${l}`).toBeGreaterThan(20)
  })

  for (const t of TASKS) {
    describe.skipIf(!hasPython)(t.id, () => {
      it('starter tests pass', () => {
        const r = unittests(t.files)
        expect(r.ok, r.out).toBe(true)
      })
      it('check fails on the starter', () => {
        expect(grade(t.files, t.check).pass).toBe(false)
      })
      it('check passes on the reference solution', () => {
        const r = grade({ ...t.files, ...t.solution }, t.check)
        expect(r.pass, r.out).toBe(true)
      })
    })
  }

  describe.skipIf(!hasPython)('planted bugs (Experiment 3)', () => {
    it('three per task', () => {
      for (const t of TASKS) expect(BUGS.filter((b) => b.task === t.id), t.id).toHaveLength(3)
    })
    for (const b of BUGS) {
      it(`${b.id} fails the hidden check`, () => {
        const t = TASKS.find((x) => x.id === b.task)!
        expect(grade(applyBug({ ...t.files, ...t.solution }, b), t.check).pass).toBe(false)
      })
    }
  })
})
