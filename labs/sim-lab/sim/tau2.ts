/**
 * Runs Sierra's τ²-bench 2.0.0 (the real harness; one config line patched, see the Dockerfile) inside the harness
 * lab's Docker sandbox. The container reaches models only through the egress gateway: OpenRouter for metered models
 * (the gateway adds the key) and the model bridge's text-only route for the Claude Code subscription (the gateway
 * adds the bridge token). LiteLLM inside τ²-bench holds placeholders only. One container per cell: an agent model, a
 * user-simulator model, an agent type and an optional persona, over a list of task ids.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { EGRESS_BASE_URL, EGRESS_NAME, ensureEgress, PLACEHOLDER_KEY, runInSandbox, RUNS_DIR, SANDBOX_NET, type HarnessSpec, type RunResult } from '../../harness-lab/sandbox/sandbox'

export const TAU2_IMAGE = 'localhost/sim-lab/tau2:2.0.0'

/**
 * Models, by short key. `effInPerM` is the measured effective input price after the provider's automatic prompt
 * caching (OpenRouter generation records, 2026-11-19 pilot); the estimator uses it. Subscription models cost
 * nothing per call and serve the simulated-user role only (the bridge route refuses tools).
 */
export const MODELS = {
  haiku: { id: 'anthropic/claude-haiku-5.5', provider: 'openrouter', vendor: 'Anthropic', label: 'Claude Haiku 5.5', inPerM: 0.1, outPerM: 0.5, effInPerM: 0.113 },
  cc: { id: 'claude-haiku-5-5', provider: 'subscription', vendor: 'Anthropic', label: 'Claude Haiku 5.5 (Claude Code plan)', inPerM: 0, outPerM: 0, effInPerM: 0 },
  luna: { id: 'openai/gpt-6-luna', provider: 'openrouter', vendor: 'OpenAI', label: 'GPT-6 Luna', inPerM: 0.1, outPerM: 0.5, effInPerM: 0.089 },
  deepseek: { id: 'deepseek/deepseek-v4.1-flash-1017', provider: 'openrouter', vendor: 'DeepSeek', label: 'DeepSeek V4.1 Flash', inPerM: 0.15, outPerM: 0.6, effInPerM: 0.03 },
  qwen: { id: 'qwen/qwen3.8-flash', provider: 'openrouter', vendor: 'Qwen', label: 'Qwen3.8 Flash', inPerM: 0.15, outPerM: 0.47, effInPerM: 0.071 },
  glm: { id: 'z-ai/glm-5.3-flash', provider: 'openrouter', vendor: 'Zhipu', label: 'GLM-5.3 Flash', inPerM: 0.04, outPerM: 0.08, effInPerM: 0.04 },
} as const
export type ModelKey = keyof typeof MODELS

export type AgentKind = 'llm_agent' | 'llm_agent_gt'
export type Persona = 'default' | 'minimal'

export interface Cell {
  domain: 'retail' | 'airline'
  agent: ModelKey
  user: ModelKey
  agentKind: AgentKind
  persona: Persona
  taskIds: string[]
  trials: number
  /** τ²-bench seed; a top-up run for missing trials uses another so it does not repeat the kept trials' seeds. */
  seed?: number
}

export const cellId = (c: Cell) => `${c.domain}.${c.agentKind === 'llm_agent_gt' ? 'gt-' : ''}${c.agent}.u-${c.user}.${c.persona}`

const TAU2: HarnessSpec = {
  id: 'tau2',
  image: TAU2_IMAGE,
  entrypoint: '/usr/local/bin/tau2-sandbox',
  user: '10000:10000',
  tmpfs: ['/home/agent:rw,size=256m,uid=10000,gid=10000,mode=0700'],
  env: { OPENROUTER_API_KEY: PLACEHOLDER_KEY, OPENROUTER_API_BASE: EGRESS_BASE_URL },
  command: () => ['run'],
}

/** LiteLLM model string and arguments for one role. */
function role(key: ModelKey, gatewayBase: string, which: 'agent' | 'user'): [string, string] {
  const m = MODELS[key]
  if (m.provider === 'subscription') {
    if (which === 'agent') throw new Error(`${key} runs on the Claude Code plan, which serves text-only roles; the agent needs tools`)
    return [`openai/${m.id}`, JSON.stringify({ temperature: 0, api_base: gatewayBase.replace('/api/v1', '/bridge/v1'), api_key: 'sandbox-placeholder' })]
  }
  return [`openrouter/${m.id}`, JSON.stringify({ temperature: 0 })]
}

/** τ²-bench CLI arguments for one cell (exported for tests). */
export function tau2Args(c: Cell, gatewayBase = EGRESS_BASE_URL, concurrency = 8): string[] {
  const [agentLlm, agentArgs] = role(c.agent, gatewayBase, 'agent')
  const [userLlm, userArgs] = role(c.user, gatewayBase, 'user')
  return [
    '--domain', c.domain,
    '--agent', c.agentKind,
    '--agent-llm', agentLlm,
    '--agent-llm-args', agentArgs,
    '--user-llm', userLlm,
    '--user-llm-args', userArgs,
    '--task-ids', ...c.taskIds,
    '--num-trials', String(c.trials),
    '--max-concurrency', String(concurrency),
    '--seed', String(c.seed ?? 300),
    '--save-to', 'cell',
    ...(c.persona === 'minimal' ? ['--user-persona', JSON.stringify({ verbosity: 'minimal' })] : []),
  ]
}

// ---------- cost estimate (guardrail: estimate before spending) ----------

/** Measured per-conversation token profile on τ²-bench retail (2026-11-19 pilot, Haiku 5.5 agent): the agent re-reads
 *  the policy and tools every turn; the simulated user sees far less. Plus the assertion judge on some tasks. */
export const PROFILE = { agentIn: 125_000, agentOut: 3_000, userIn: 15_000, userOut: 600, judgeUsdPerConv: 0.0006 }

export function estimateCell(c: Cell): number {
  const a = MODELS[c.agent]
  const u = MODELS[c.user]
  const convs = c.taskIds.length * c.trials
  const agent = (PROFILE.agentIn * a.effInPerM + PROFILE.agentOut * a.outPerM) / 1e6
  const user = (PROFILE.userIn * u.effInPerM + PROFILE.userOut * u.outPerM) / 1e6
  return convs * (agent + user + PROFILE.judgeUsdPerConv)
}

// ---------- running ----------

/** The gateway's address on the sandbox network. Used instead of its name: under τ²-bench's concurrency, Docker's
 *  embedded DNS intermittently failed to resolve it, which τ²-bench records as an infrastructure error. */
export function gatewayBaseUrl(): string {
  ensureEgress()
  const r = spawnSync('docker', ['inspect', '-f', `{{(index .NetworkSettings.Networks "${SANDBOX_NET}").IPAddress}}`, EGRESS_NAME], { encoding: 'utf8' })
  const ip = r.stdout.trim()
  if (r.status !== 0 || !/^10\.231\.0\.\d{1,3}$/.test(ip)) throw new Error(`could not find the gateway address: ${r.stderr || ip}`)
  return EGRESS_BASE_URL.replace(EGRESS_NAME, ip)
}

/** Watchdog rule (exported for tests): stop a cell once 8 or more conversations have finished and over 10% of them
 *  ended in infrastructure errors; such a cell is discarded anyway, so the rest would be wasted spend. */
export function shouldAbort(ends: string[]): boolean {
  const infra = ends.filter((e) => e === 'infrastructure_error').length
  return ends.length >= 8 && infra / ends.length > 0.1
}

const readResults = (workspace: string): unknown | null => {
  const f = join(workspace, 'data', 'simulations', 'cell', 'results.json')
  if (!existsSync(f)) return null
  try {
    return JSON.parse(readFileSync(f, 'utf8'))
  } catch {
    return null
  }
}

/** Run one cell. `ip` is a fixed sandbox address (10.231.0.100–250) so the gateway log can attribute its calls. */
export async function runCell(c: Cell, opts: { ip?: string; timeoutMs?: number } = {}): Promise<{ result: RunResult; raw: unknown | null; aborted: boolean }> {
  const base = gatewayBaseUrl()
  const spec = { ...TAU2, env: { ...TAU2.env, OPENROUTER_API_BASE: base } }
  const workspace = join(RUNS_DIR, `tau2-${cellId(c)}-${Date.now().toString(36)}`, 'workspace')
  mkdirSync(workspace, { recursive: true })
  const ac = new AbortController()
  let aborted = false
  const watch = setInterval(() => {
    const raw = readResults(workspace) as { simulations?: { termination_reason: string }[] } | null
    if (raw?.simulations && shouldAbort(raw.simulations.map((s) => s.termination_reason))) {
      aborted = true
      console.error(`${cellId(c)}: watchdog stopped the cell (infrastructure errors over 10%)`)
      ac.abort()
      clearInterval(watch)
    }
  }, 15_000)
  try {
    const result = await runInSandbox(spec, { prompt: cellId(c), model: `${c.agent}/${c.user}`, timeoutMs: opts.timeoutMs ?? 45 * 60_000, ip: opts.ip, workspaceDir: workspace, signal: ac.signal, extraArgs: tau2Args(c, base) })
    return { result, raw: readResults(result.workspace), aborted }
  } finally {
    clearInterval(watch)
  }
}

/** OpenRouter's running spend and hard limit for the key, in dollars (GET /api/v1/key). limit is null when unset. */
export async function keyInfo(key: string): Promise<{ usage: number; limit: number | null }> {
  const r = await fetch('https://openrouter.ai/api/v1/key', { headers: { authorization: `Bearer ${key}` } })
  if (!r.ok) throw new Error(`key usage: HTTP ${r.status}`)
  const d = ((await r.json()) as { data: { usage: number; limit?: number | null } }).data
  return { usage: d.usage, limit: d.limit ?? null }
}
export const keyUsage = async (key: string) => (await keyInfo(key)).usage

/** Guardrail (exported for tests): the key's hard limit must cover the estimate plus a margin for the pilot and for
 *  estimate error, or every call fails part-way and the watchdog discards the cells (2026-11-28: $2.26 lost). */
export const KEY_MARGIN = 1.25
export function checkKey(info: { usage: number; limit: number | null }, estimateUsd: number): { ok: boolean; message: string } {
  if (info.limit === null) return { ok: true, message: `OpenRouter key: $${info.usage.toFixed(2)} used, no hard limit` }
  const left = info.limit - info.usage
  const need = estimateUsd * KEY_MARGIN
  const ok = left >= need
  return { ok, message: `OpenRouter key: $${info.usage.toFixed(2)} of $${info.limit.toFixed(2)} used, $${left.toFixed(2)} left; this run needs $${need.toFixed(2)} (estimate × ${KEY_MARGIN})${ok ? '' : ` — short by $${(need - left).toFixed(2)}: raise the key limit first`}` }
}
