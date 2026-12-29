import { mkdtempSync, symlinkSync, readFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { HARNESSES, HERMES } from './harnesses'
import { sandboxIp, seedFile, EGRESS_OUT_NET, SANDBOX_SUBNET, EGRESS_BASE_URL, PLACEHOLDER_KEY, SANDBOX_NET, dockerArgs, egressArgs, hardeningArgs } from './sandbox'

describe('sandbox hardening', () => {
  const args = hardeningArgs(HERMES, 'egress')
  const flag = (f: string) => args[args.indexOf(f) + 1]

  it('drops privileges and makes the root filesystem read-only', () => {
    expect(args).toContain('--read-only')
    expect(args).toContain('--rm')
    expect(flag('--cap-drop')).toBe('ALL')
    expect(flag('--security-opt')).toBe('no-new-privileges')
    expect(flag('--user')).not.toMatch(/^0(:|$)|^root/)
  })

  it('limits resources', () => {
    expect(flag('--pids-limit')).toBe('256')
    expect(flag('--memory')).toBe('2g')
    expect(flag('--cpus')).toBe('2')
  })

  it('joins only the internal sandbox network', () => {
    expect(flag('--network')).toBe(SANDBOX_NET)
  })

  it('can run fully offline', () => {
    const off = hardeningArgs(HERMES, 'none')
    expect(off[off.indexOf('--network') + 1]).toBe('none')
  })
})

describe('docker run arguments', () => {
  const args = dockerArgs(HERMES, { prompt: 'hi', model: 'anthropic/claude-haiku-5.5' }, 'r1', '/tmp/ws')

  it('gives the harness only a placeholder key and the gateway URL', () => {
    expect(args).toContain(`OPENROUTER_API_KEY=${PLACEHOLDER_KEY}`)
    expect(args).toContain(`OPENROUTER_BASE_URL=${EGRESS_BASE_URL}`)
    expect(args).not.toContain('OPENROUTER_API_KEY')
  })

  it('mounts only the run workspace', () => {
    const mounts = args.filter((_, i) => args[i - 1] === '--mount' || args[i - 1] === '-v' || args[i - 1] === '--volume')
    expect(mounts).toEqual(['type=bind,src=/tmp/ws,dst=/work'])
  })

  it('pins the image by digest and bypasses the root entrypoint', () => {
    expect(HERMES.image).toMatch(/@sha256:[0-9a-f]{64}$/)
    expect(args[args.indexOf('--entrypoint') + 1]).toBe('/opt/hermes/.venv/bin/hermes')
  })
})

describe('egress gateway', () => {
  const args = egressArgs()
  const flag = (f: string) => args[args.indexOf(f) + 1]
  it('is locked down and receives the real key by name only', () => {
    expect(args).toContain('--read-only')
    expect(flag('--cap-drop')).toBe('ALL')
    expect(flag('--user')).toBe('101:101')
    expect(args[args.indexOf('OPENROUTER_API_KEY') - 1]).toBe('-e')
    expect(args.some((a) => a.startsWith('OPENROUTER_API_KEY='))).toBe(false)
    expect(args[args.indexOf('BRIDGE_SANDBOX_TOKEN') - 1]).toBe('-e')
    expect(args.some((a) => a.startsWith('BRIDGE_SANDBOX_TOKEN='))).toBe(false)
  })
  it('egresses on its own network and only serves the sandbox subnet', () => {
    expect(flag('--network')).toBe(EGRESS_OUT_NET)
    expect(EGRESS_OUT_NET).not.toBe('bridge')
    expect(args).toContain(`SANDBOX_SUBNET=${SANDBOX_SUBNET}`)
  })
  it('mounts only its config template, read-only', () => {
    const mounts = args.filter((_, i) => args[i - 1] === '--mount')
    expect(mounts).toHaveLength(1)
    expect(mounts[0]).toMatch(/dst=\/etc\/nginx\/templates\/default\.conf\.template,readonly$/)
  })
})

describe('every harness spec', () => {
  it.each(Object.values(HARNESSES))('$id runs non-root with only placeholder credentials', (spec) => {
    expect(spec.user).toBe('10000:10000')
    const secrets = Object.entries(spec.env).filter(([k]) => /KEY|TOKEN|SECRET/.test(k))
    expect(secrets.length).toBeGreaterThan(0)
    for (const [, v] of secrets) expect(v === '' || v === PLACEHOLDER_KEY).toBe(true)
    const args = dockerArgs(spec, { prompt: 'p', model: 'anthropic/claude-haiku-5.5' }, 'r', '/tmp/ws')
    expect(args[args.indexOf('--network') + 1]).toBe(SANDBOX_NET)
    expect(args).toContain('--read-only')
    // Local images never pull; registry images are digest-pinned.
    if (spec.image.startsWith('localhost/')) expect(args[args.indexOf('--pull') + 1]).toBe('never')
    else expect(spec.image).toMatch(/@sha256:[0-9a-f]{64}$/)
  })
})

describe('persistent home', () => {
  it('swaps the home tmpfs for a named volume and keeps everything else', () => {
    const args = dockerArgs(HERMES, { prompt: 'p', model: 'm', homeVolume: 'harness-home-x' }, 'r', '/tmp/ws')
    expect(args).toContain('type=volume,src=harness-home-x,dst=/opt/data')
    expect(args.filter((a) => a.startsWith('/opt/data:'))).toEqual([])
    expect(args).toContain('--read-only')
  })
})

describe('seeding files', () => {
  it('refuses to write through a planted symlink, file or directory', () => {
    const ws = mkdtempSync(join(tmpdir(), 'seed-'))
    const outside = mkdtempSync(join(tmpdir(), 'outside-'))
    symlinkSync(join(outside, 'target.txt'), join(ws, 'a.txt'))
    symlinkSync(outside, join(ws, 'dir'))
    expect(() => seedFile(ws, 'a.txt', 'x')).toThrow()
    expect(() => seedFile(ws, 'dir/b.txt', 'x')).toThrow()
    expect(() => seedFile(ws, '../escape.txt', 'x')).toThrow()
    mkdirSync(join(ws, 'ok'))
    seedFile(ws, 'ok/c.txt', 'hello')
    expect(readFileSync(join(ws, 'ok/c.txt'), 'utf8')).toBe('hello')
  })
})

describe('fixed run addresses', () => {
  it('adds --ip for a valid address on the egress network', () => {
    const args = dockerArgs(HERMES, { prompt: 'p', model: 'm', ip: '10.231.0.120' }, 'r', '/tmp/ws')
    expect(args[args.indexOf('--ip') + 1]).toBe('10.231.0.120')
    expect(dockerArgs(HERMES, { prompt: 'p', model: 'm' }, 'r', '/tmp/ws')).not.toContain('--ip')
  })
  it('refuses addresses outside the run range or without egress', () => {
    expect(() => sandboxIp('10.231.0.2', 'egress')).toThrow()
    expect(() => sandboxIp('192.168.1.120', 'egress')).toThrow()
    expect(() => sandboxIp('10.231.0.120', 'none')).toThrow()
  })
})
