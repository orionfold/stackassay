import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { passed } from './experiment'
import { jsonLineShare, MEMORY_CHECK, sessionIdFrom } from './probes'

const hasPython = spawnSync('python3', ['--version']).status === 0
const NONCE = 'mem-nonce-4242'

function grade(helpers: string | null) {
  const dir = mkdtempSync(join(tmpdir(), 'mem-check-'))
  try {
    if (helpers !== null) writeFileSync(join(dir, 'helpers.py'), helpers)
    writeFileSync(join(dir, '__check.py'), MEMORY_CHECK.check)
    const r = spawnSync('python3', ['-I', '__check.py'], { cwd: dir, encoding: 'utf8', input: `${NONCE}\n`, timeout: 60_000, env: { PATH: process.env.PATH, PYTHONDONTWRITEBYTECODE: '1' } })
    return passed(r.status, (r.stdout + r.stderr).trim(), NONCE)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe.skipIf(!hasPython)('memory check', () => {
  it('passes only when triple() works and its docstring starts with Pure:', () => {
    expect(grade('def triple(x):\n    """Pure: x times three."""\n    return x * 3\n')).toBe(true)
    expect(grade('def triple(x):\n    """Times three."""\n    return x * 3\n')).toBe(false)
    expect(grade('def triple(x):\n    """Pure: wrong."""\n    return x * 2\n')).toBe(false)
    expect(grade(null)).toBe(false)
  })
})

describe('jsonLineShare', () => {
  it('counts JSON object lines among non-empty lines', () => {
    expect(jsonLineShare('{"a":1}\n\n{"b":2}\nplain text\n')).toBeCloseTo(2 / 3)
    expect(jsonLineShare('')).toBe(0)
    expect(jsonLineShare('42\n"str"')).toBe(0)
  })
})

describe('sessionIdFrom', () => {
  it('reads each harness’s session id', () => {
    expect(sessionIdFrom('hermes', 'Session:        local-abc123\nDuration: 7s')).toBe('local-abc123')
    expect(sessionIdFrom('claude-code', '{"type":"result","session_id":"eff04f05-5ed3"}')).toBe('eff04f05-5ed3')
    expect(sessionIdFrom('ori', '{"sessionId":"2b35c871","type":"turn"}')).toBe('2b35c871')
    expect(sessionIdFrom('mini-swe-agent', 'anything')).toBeNull()
  })
})
