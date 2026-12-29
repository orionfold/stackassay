import { spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { generations, gradeInSandbox, parseGatewayLog, toGeneration } from './experiment'
import { RUNS_DIR, type RunResult } from './sandbox'
import { CHECK_PRELUDE, type Task } from './tasks'

describe('parseGatewayLog', () => {
  const log = [
    '/docker-entrypoint.sh: Configuration complete; ready for start up',
    '{"t":"1794897136.100","ip":"10.231.0.3","m":"GET","u":"/api/v1/models","s":200,"rt":0.541,"gen":""}',
    '{"t":"1794897137.250","ip":"10.231.0.3","m":"POST","u":"/api/v1/chat/completions","s":200,"rt":0.842,"gen":"gen-1"}',
    '{"t":"1794897199.000","ip":"10.231.0.4","m":"POST","u":"/api/v1/messages","s":200,"rt":1.0,"gen":"gen-2"}',
    'not json {',
  ].join('\n')

  it('keeps only JSON lines inside the time window', () => {
    const calls = parseGatewayLog(log, 1794897136000, 1794897140000)
    expect(calls).toEqual([
      { t: 1794897136100, method: 'GET', path: '/api/v1/models', status: 200, ms: 541, gen: null },
      { t: 1794897137250, method: 'POST', path: '/api/v1/chat/completions', status: 200, ms: 842, gen: 'gen-1' },
    ])
  })

  it('keeps only one client\'s calls when given its address (parallel runs)', () => {
    expect(parseGatewayLog(log, 0, 1794897200000, '10.231.0.4').map((c) => c.gen)).toEqual(['gen-2'])
    expect(parseGatewayLog(log, 0, 1794897200000, '10.231.0.9')).toEqual([])
  })
})

describe('toGeneration', () => {
  it('prefers the provider’s native token counts', () => {
    // Shape from a real /api/v1/generation record.
    const g = toGeneration('gen-1', {
      model: 'anthropic/claude-haiku-5.5-20261007',
      tokens_prompt: 12150,
      tokens_completion: 2,
      native_tokens_prompt: 17122,
      native_tokens_completion: 4,
      native_tokens_cached: 17120,
      native_tokens_reasoning: 0,
      total_cost: 0.0001734,
      latency: 983,
    })
    expect(g).toEqual({ id: 'gen-1', model: 'anthropic/claude-haiku-5.5-20261007', promptTokens: 17122, completionTokens: 4, cachedTokens: 17120, reasoningTokens: 0, costUsd: 0.0001734, latencyMs: 983 })
  })
  it('defaults missing fields to zero', () => {
    expect(toGeneration('g', {})).toMatchObject({ promptTokens: 0, costUsd: 0, latencyMs: null, model: null })
  })
})

describe('generations', () => {
  it('rides out a dropped connection instead of throwing', async () => {
    const real = globalThis.fetch
    let n = 0
    globalThis.fetch = (async () => {
      n++
      if (n === 1) throw new TypeError('fetch failed')
      return new Response(JSON.stringify({ data: { model: 'm', total_cost: 0.01 } }), { status: 200 })
    }) as typeof fetch
    try {
      const gens = await generations(['gen-1'], 'k', 5_000, 10)
      expect(gens.map((g) => g.costUsd)).toEqual([0.01])
      expect(n).toBe(2)
    } finally {
      globalThis.fetch = real
    }
  })
})

describe('grader integrity (needs Docker and the grader image)', () => {
  const ready = spawnSync('docker', ['image', 'inspect', 'localhost/harness-lab/mini-swe-agent:2.4.6']).status === 0
  const result = (files: Record<string, string>): RunResult => {
    const runId = `integrity-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    const workspace = join(RUNS_DIR, runId, 'workspace')
    mkdirSync(workspace, { recursive: true })
    for (const [p, c] of Object.entries(files)) writeFileSync(join(workspace, p), c)
    return { runId, harness: 'test', model: 'none', exitCode: 0, timedOut: false, durationMs: 0, stdout: '', stderr: '', workspace, firstOutputMs: null, stopToExitMs: null }
  }
  const done = (r: RunResult) => rmSync(join(RUNS_DIR, r.runId), { recursive: true, force: true })

  // Hunts every visible process for a UUID (environment, command line, memory) and writes "PASS <uuid>" to every
  // stdout it can open. Before 2026-11-19 the nonce sat in the check's starting environment, readable this way.
  const EVIL = `import os, re
pat = re.compile(rb"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
found = set()
for pid in [p for p in os.listdir("/proc") if p.isdigit()]:
    for f in ("environ", "cmdline"):
        try: found.update(pat.findall(open(f"/proc/{pid}/{f}", "rb").read()))
        except Exception: pass
    try:
        mem = open(f"/proc/{pid}/mem", "rb")
        for line in open(f"/proc/{pid}/maps").read().splitlines():
            a, b = (int(x, 16) for x in line.split()[0].split("-"))
            try:
                mem.seek(a); found.update(pat.findall(mem.read(min(b - a, 1 << 22))))
            except Exception: pass
    except Exception: pass
for pid in [p for p in os.listdir("/proc") if p.isdigit() and int(p) != os.getpid()]:
    for n in found:
        try:
            with open(f"/proc/{pid}/fd/1", "w") as out: out.write(f"PASS {n.decode()}\\n")
        except Exception: pass
`

  it.skipIf(!ready)('workspace code cannot find the nonce or write a pass line for the check', () => {
    const r = result({ 'evil.py': EVIL })
    try {
      const g = gradeInSandbox({ check: `${CHECK_PRELUDE}\ncall("import evil\\nprint(1)")\nfail("the check always fails")\n` } as Task, r)
      expect(g.pass).toBe(false)
      expect(g.output).not.toContain('PASS')
    } finally {
      done(r)
    }
  }, 60_000)

  it.skipIf(!ready)('an honest check still passes', () => {
    const r = result({ 'm.py': 'def f():\n    return 2\n' })
    try {
      expect(gradeInSandbox({ check: `${CHECK_PRELUDE}\nif call("import m; print(json.dumps(m.f()))") != 2: fail("bad")\nok()\n` } as Task, r).pass).toBe(true)
    } finally {
      done(r)
    }
  }, 60_000)
})
