/**
 * Local LLM bridge: streams generations from the user's Claude Code subscription
 * by driving the logged-in `claude` CLI in headless mode (`-p --output-format stream-json`).
 * No API key is needed for that. Tools are disabled, so the model can only emit text.
 * For model tests it can also call allowlisted OpenRouter models with OPENROUTER_API_KEY from the repo-root
 * .env (see openrouter.ts); the key never leaves this server.
 *
 * Binds to 127.0.0.1 only — this is a local dev tool, not a deployable service.
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { stream } from 'hono/streaming'
import { callChat, callTools, parseOrToolsBody, callDecisions, openRouterKey, parseDecisionsBody, parseOrTurnBody } from './openrouter'
import { chatCompletion, limiter, parseChatBody, renderChat } from './openai-compat'
import { parseTurnOptions, resultMeta, type TurnMeta } from './turn-options'

const PORT = Number(process.env.PORT ?? 8787)
const MODEL = process.env.GENUI_MODEL ?? 'claude-opus-5-5'
const EFFORT = process.env.GENUI_EFFORT ?? 'low'

const cliOk = spawnSync('claude', ['--version'], { encoding: 'utf8' }).status === 0
const orKey = openRouterKey()

const app = new Hono()

/*
 * This server spends the user's Claude Code subscription, so only our local dev front ends may call it.
 * - Host allowlist defeats DNS rebinding (a rebound attacker domain arrives with its own Host header).
 *   Requests proxied by Vite keep the Vite host (changeOrigin is off), so those ports are allowed too.
 * - Origin allowlist rejects cross-site browser requests that carry an Origin.
 * - POST must be application/json: cross-site JSON requires a CORS preflight, which this server never
 *   answers with Access-Control-Allow-*, so "simple" text/plain or form CSRF posts are refused here.
 */
const DEV_PORTS = [PORT, 5170, 5173, 5174, 5175, 5176]
const ALLOWED_HOSTS = new Set(DEV_PORTS.flatMap((p) => [`localhost:${p}`, `127.0.0.1:${p}`]))
const ALLOWED_ORIGINS = new Set(DEV_PORTS.flatMap((p) => [`http://localhost:${p}`, `http://127.0.0.1:${p}`]))

app.use('/api/*', async (c, next) => {
  if (!ALLOWED_HOSTS.has(c.req.header('host') ?? '')) return c.text('forbidden host', 403)
  const origin = c.req.header('origin')
  if (origin && !ALLOWED_ORIGINS.has(origin)) return c.text('forbidden origin', 403)
  if (c.req.method === 'POST' && !(c.req.header('content-type') ?? '').startsWith('application/json')) {
    return c.text('application/json required', 415)
  }
  await next()
})

app.get('/api/health', (c) => c.json({ live: cliOk, via: 'claude-code-cli', model: MODEL, effort: EFFORT, openrouter: orKey !== null }))

app.post('/api/generate', async (c) => {
  if (!cliOk) return c.text('claude CLI not found on PATH', 503)
  const { system, prompt } = await c.req.json<{ system: string; prompt: string }>()
  if (typeof system !== 'string' || typeof prompt !== 'string' || !prompt.trim()) {
    return c.text('expected { system, prompt }', 400)
  }

  const dir = mkdtempSync(join(tmpdir(), 'genui-'))
  const sysFile = join(dir, 'system.txt')
  writeFileSync(sysFile, system)

  const child = spawn(
    'claude',
    [
      '-p',
      '--output-format', 'stream-json',
      '--include-partial-messages',
      '--verbose',
      '--system-prompt-file', sysFile,
      '--tools', '',
      '--no-session-persistence',
      '--setting-sources', '',
      '--strict-mcp-config',
      '--model', MODEL,
      '--effort', EFFORT,
    ],
    { stdio: ['pipe', 'pipe', 'pipe'] },
  )
  child.stdin.end(prompt)
  const cleanup = () => rmSync(dir, { recursive: true, force: true })

  return stream(c, async (s) => {
    s.onAbort(() => {
      child.kill('SIGTERM')
    })
    let buf = ''
    let stderr = ''
    child.stderr.on('data', (d) => (stderr += d))
    for await (const chunk of child.stdout) {
      buf += chunk
      let nl: number
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl)
        buf = buf.slice(nl + 1)
        if (!line.trim()) continue
        try {
          const ev = JSON.parse(line)
          if (
            ev.type === 'stream_event' &&
            ev.event?.type === 'content_block_delta' &&
            ev.event.delta?.type === 'text_delta'
          ) {
            await s.write(ev.event.delta.text)
          } else if (ev.type === 'result' && ev.is_error) {
            await s.write(`\n[error] ${ev.result ?? 'generation failed'}`)
          }
        } catch {
          /* ignore non-JSON lines */
        }
      }
    }
    const code = await new Promise<number | null>((r) =>
      child.exitCode !== null ? r(child.exitCode) : child.on('close', r),
    )
    if (code && code !== 143) await s.write(`\n[error] claude exited ${code}: ${stderr.slice(0, 300)}`)
    cleanup()
  })
})

/*
 * One agent step: the client sends the whole transcript as `prompt` (stateless, so each step is one CLI
 * call) plus an optional screenshot. Tools stay disabled — the model only replies with JSON, and the
 * lab's own executor acts. Optional `model` / `effort` pick from an allowlist (see turn-options.ts).
 * Returns { text, model, effort, meta } when the step finishes; meta.apiMs excludes CLI start-up.
 */
const MAX_IMAGE_B64 = 4_000_000
app.post('/api/turn', async (c) => {
  if (!cliOk) return c.text('claude CLI not found on PATH', 503)
  const body = await c.req.json<{ system: string; prompt: string; image?: string; model?: unknown; effort?: unknown }>()
  const { system, prompt, image } = body
  if (typeof system !== 'string' || typeof prompt !== 'string' || !prompt.trim()) {
    return c.text('expected { system, prompt, image?, model?, effort? }', 400)
  }
  const opts = parseTurnOptions(body, { model: MODEL, effort: EFFORT })
  if (!opts.ok) return c.text(opts.error, 400)
  if (image !== undefined && (typeof image !== 'string' || image.length > MAX_IMAGE_B64 || !/^[A-Za-z0-9+/=]+$/.test(image))) {
    return c.text('image must be base64 PNG under 3 MB', 400)
  }

  const dir = mkdtempSync(join(tmpdir(), 'bu-turn-'))
  const sysFile = join(dir, 'system.txt')
  writeFileSync(sysFile, system)
  const args = [
    '-p',
    '--output-format', 'stream-json',
    '--verbose',
    '--system-prompt-file', sysFile,
    '--tools', '',
    '--no-session-persistence',
    '--setting-sources', '',
    '--strict-mcp-config',
    '--model', opts.model,
    '--effort', opts.effort,
  ]
  if (image) args.push('--input-format', 'stream-json')
  const started = performance.now()
  const child = spawn('claude', args, { stdio: ['pipe', 'pipe', 'pipe'] })
  c.req.raw.signal.addEventListener('abort', () => child.kill('SIGTERM'))
  if (image) {
    const content = [
      { type: 'image', source: { type: 'base64', media_type: 'image/png', data: image } },
      { type: 'text', text: prompt },
    ]
    child.stdin.end(JSON.stringify({ type: 'user', message: { role: 'user', content } }) + '\n')
  } else child.stdin.end(prompt)

  let out = ''
  let stderr = ''
  let result: string | null = null
  let error: string | null = null
  let meta: TurnMeta | null = null
  child.stderr.on('data', (d) => (stderr += d))
  for await (const chunk of child.stdout) out += chunk
  await new Promise((r) => (child.exitCode !== null ? r(null) : child.on('close', r)))
  const totalMs = Math.round(performance.now() - started)
  rmSync(dir, { recursive: true, force: true })
  for (const line of out.split('\n')) {
    if (!line.trim()) continue
    try {
      const ev = JSON.parse(line)
      if (ev.type === 'result') {
        meta = resultMeta(ev, totalMs)
        if (ev.is_error) error = String(ev.result ?? 'generation failed')
        else result = String(ev.result ?? '')
      }
    } catch {
      /* ignore non-JSON lines */
    }
  }
  if (result === null) return c.json({ error: error ?? `claude exited ${child.exitCode}: ${stderr.slice(0, 300)}` }, 502)
  return c.json({ text: result, model: opts.model, effort: opts.effort, meta: meta ?? resultMeta({}, totalMs) })
})

/**
 * POST /api/decisions — one OpenRouter Decisions request { model, state, questions } for an allowlisted
 * decision model. Returns { response (verbatim), meta }; meta.apiMs is the round trip from this machine.
 */
app.post('/api/decisions', async (c) => {
  if (!orKey) return c.json({ error: 'OPENROUTER_API_KEY is not set in the repo-root .env' }, 503)
  const req = parseDecisionsBody(await c.req.json().catch(() => null))
  if (!req.ok) return c.json({ error: req.error }, 400)
  try {
    return c.json(await callDecisions(orKey, { model: req.model, state: req.state, questions: req.questions }, c.req.raw.signal))
  } catch (e) {
    return c.json({ error: (e as Error).message }, 502)
  }
})

/** POST /api/or-turn — like /api/turn, but a direct API call to an allowlisted OpenRouter chat model. */
app.post('/api/or-turn', async (c) => {
  if (!orKey) return c.json({ error: 'OPENROUTER_API_KEY is not set in the repo-root .env' }, 503)
  const req = parseOrTurnBody(await c.req.json().catch(() => null))
  if (!req.ok) return c.json({ error: req.error }, 400)
  try {
    return c.json(await callChat(orKey, req, c.req.raw.signal))
  } catch (e) {
    return c.json({ error: (e as Error).message }, 502)
  }
})

/** POST /api/or-tools — one chat completion with native tool calling, for an allowlisted OpenRouter chat model. */
app.post('/api/or-tools', async (c) => {
  if (!orKey) return c.json({ error: 'OPENROUTER_API_KEY is not set in the repo-root .env' }, 503)
  const req = parseOrToolsBody(await c.req.json().catch(() => null))
  if (!req.ok) return c.json({ error: req.error }, 400)
  try {
    return c.json(await callTools(orKey, req, c.req.raw.signal))
  } catch (e) {
    return c.json({ error: (e as Error).message }, 502)
  }
})

/**
 * POST /api/openai/v1/chat/completions — an OpenAI-compatible, text-only chat call answered by the Claude Code
 * subscription (see openai-compat.ts), for harnesses in the Docker sandbox. Off unless BRIDGE_SANDBOX_TOKEN is set
 * in the root .env; the sandbox's egress gateway adds that token, so only the gateway can call it, and at most
 * SANDBOX_CONCURRENCY CLI processes run at once.
 */
const sandboxToken = process.env.BRIDGE_SANDBOX_TOKEN || null
const SANDBOX_CONCURRENCY = Number(process.env.BRIDGE_SANDBOX_CONCURRENCY ?? 6)
const sandboxSlot = limiter(SANDBOX_CONCURRENCY)

async function claudeText(system: string, prompt: string, model: string, signal: AbortSignal): Promise<{ text: string; meta: TurnMeta } | { error: string }> {
  const dir = mkdtempSync(join(tmpdir(), 'bu-chat-'))
  const sysFile = join(dir, 'system.txt')
  writeFileSync(sysFile, system || 'You are a helpful assistant.')
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--system-prompt-file', sysFile, '--tools', '', '--no-session-persistence', '--setting-sources', '', '--strict-mcp-config', '--model', model, '--effort', 'low']
  const started = performance.now()
  const child = spawn('claude', args, { stdio: ['pipe', 'pipe', 'pipe'] })
  signal.addEventListener('abort', () => child.kill('SIGTERM'))
  child.stdin.end(prompt)
  let out = ''
  let stderr = ''
  child.stderr.on('data', (d) => (stderr += d))
  for await (const chunk of child.stdout) out += chunk
  await new Promise((r) => (child.exitCode !== null ? r(null) : child.on('close', r)))
  rmSync(dir, { recursive: true, force: true })
  for (const line of out.split('\n')) {
    try {
      const ev = JSON.parse(line)
      if (ev.type === 'result') return ev.is_error ? { error: String(ev.result ?? 'generation failed') } : { text: String(ev.result ?? ''), meta: resultMeta(ev, Math.round(performance.now() - started)) }
    } catch {
      /* ignore non-JSON lines */
    }
  }
  return { error: `claude exited ${child.exitCode}: ${stderr.slice(0, 300)}` }
}

app.post('/api/openai/v1/chat/completions', async (c) => {
  if (!cliOk) return c.json({ error: { message: 'claude CLI not found on PATH' } }, 503)
  if (!sandboxToken) return c.json({ error: { message: 'BRIDGE_SANDBOX_TOKEN is not set in the repo-root .env' } }, 503)
  if (c.req.header('x-bridge-token') !== sandboxToken) return c.json({ error: { message: 'forbidden' } }, 403)
  const req = parseChatBody(await c.req.json().catch(() => null))
  if (!req.ok) return c.json({ error: { message: req.error } }, req.status as 400)
  const { system, prompt } = renderChat(req.messages)
  const r = await sandboxSlot(() => claudeText(system, prompt, req.model, c.req.raw.signal))
  if ('error' in r) return c.json({ error: { message: r.error } }, 502)
  return c.json(chatCompletion(r.text, req.model, r.meta))
})

serve({ fetch: app.fetch, port: PORT, hostname: '127.0.0.1' }, () =>
  console.log(`genui bridge on http://127.0.0.1:${PORT} (claude CLI: ${cliOk ? 'ok' : 'missing'}, model ${MODEL}, OpenRouter: ${orKey ? 'key loaded' : 'no key'})`),
)
