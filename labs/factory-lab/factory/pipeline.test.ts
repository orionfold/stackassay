import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { diffTrees, parseArm, parseUnittest, parseVerdict, readWorkspace } from './pipeline'

describe('pipeline helpers', () => {
  it('parses arms', () => {
    expect(parseArm('single:haiku').models).toEqual(['haiku'])
    expect(parseArm('pipeline:sonnet/haiku/sonnet').models).toEqual(['sonnet', 'haiku', 'sonnet'])
    expect(() => parseArm('pipeline:haiku')).toThrow()
    expect(() => parseArm('single:gpt')).toThrow()
  })

  it('reads the reviewer verdict from the first line, ignoring markdown', () => {
    expect(parseVerdict('APPROVE\n\nLooks good')).toBe('APPROVE')
    expect(parseVerdict('# REQUEST CHANGES\n- fix x')).toBe('REQUEST CHANGES')
    expect(parseVerdict('**Request changes:**')).toBe('REQUEST CHANGES')
    expect(parseVerdict('\n\nThe change is fine')).toBe('none')
  })

  it('parses unittest output', () => {
    expect(parseUnittest(0, '\n....\nRan 4 tests in 0.002s\n\nOK\n')).toEqual({ ok: true, ran: 4 })
    expect(parseUnittest(1, '\nRan 4 tests in 0.002s\n\nFAILED (failures=1)\n')).toEqual({ ok: false, ran: 4 })
    expect(parseUnittest(0, '\nRan 0 tests in 0.000s\n\nOK\n').ok).toBe(false)
  })

  it('reads workspace files without following symlinks, and skips factory files and caches', () => {
    const d = mkdtempSync(join(tmpdir(), 'factory-ws-'))
    try {
      writeFileSync(join(d, 'a.py'), 'x = 1\n')
      writeFileSync(join(d, 'SPEC.md'), 'spec')
      mkdirSync(join(d, '__pycache__'))
      writeFileSync(join(d, '__pycache__', 'a.pyc'), 'bin')
      writeFileSync(join(tmpdir(), 'factory-secret.txt'), 'secret')
      symlinkSync(join(tmpdir(), 'factory-secret.txt'), join(d, 'leak.txt'))
      expect(readWorkspace(d)).toEqual({ 'a.py': 'x = 1\n' })
    } finally {
      rmSync(d, { recursive: true, force: true })
    }
  })

  it('diffs two trees', () => {
    const diff = diffTrees({ 'a.py': 'x = 1\n' }, { 'a.py': 'x = 2\n', 'b.py': 'y\n' })
    expect(diff).toContain('-x = 1')
    expect(diff).toContain('+x = 2')
    expect(diff).toContain('+y')
  })
})
