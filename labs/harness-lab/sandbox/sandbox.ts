/**
 * The harness sandbox. Every harness runs only here, never on the host (user rule, 2026-11-16).
 *
 * One throwaway Docker container per run:
 *   - image pinned by digest; entrypoint bypassed, so nothing runs as root
 *   - non-root user, read-only root filesystem, all capabilities dropped, no-new-privileges
 *   - CPU, memory and process limits; a wall-clock timeout that kills the container
 *   - harness state lives in tmpfs and dies with the container; no host home, no credential mounts
 *   - one bind mount: a fresh per-run workspace under .runs/ (gitignored)
 *   - network: an --internal Docker network with no route to the internet or to this Mac (a security review
 *     showed the default bridge could reach the model bridge on the host). The only exit is the egress
 *     gateway, which forwards OpenRouter API paths and injects the real key, so harnesses only ever hold a
 *     placeholder key. `network: 'none'` for fully offline runs.
 */
import { spawn, spawnSync } from 'node:child_process'
import { closeSync, constants, existsSync, lstatSync, mkdirSync, openSync, writeFileSync, writeSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface HarnessSpec {
  id: string
  /** A registry image pinned by digest, or a locally built `localhost/…` image (never pulled). */
  image: string
  entrypoint: string
  user: string
  /** Writable tmpfs mounts the harness needs (its home/state). */
  tmpfs: string[]
  /** Extra non-secret environment. */
  env: Record<string, string>
  /** argv after the entrypoint for one non-interactive task. */
  command: (task: { prompt: string; model: string }) => string[]
}

export type SandboxNetwork = 'egress' | 'none'

export interface RunOptions {
  prompt: string
  model: string
  network?: SandboxNetwork
  timeoutMs?: number
  /** Files to seed the workspace with, path → contents. */
  files?: Record<string, string>
  /** Keep the harness's home (its first tmpfs) in this named Docker volume instead, so state survives to a
   *  later session. The volume is created empty and owned by uid 10000; it holds no credentials. */
  homeVolume?: string
  /** Reuse an existing workspace (a previous run's) instead of a fresh one. Must be under .runs/. */
  workspaceDir?: string
  /** Extra arguments after the harness command (for example a resume flag). */
  extraArgs?: string[]
  /** Ask the container to stop this many ms after start (SIGTERM, then SIGKILL after 10 s). */
  stopAfterMs?: number
  /** A fixed address on the sandbox network (inside SANDBOX_SUBNET), so the gateway log can tell parallel runs
   *  apart by client IP. Only with the egress network. */
  ip?: string
  /** Kill the container when this fires (a watchdog that saw a run going wrong). */
  signal?: AbortSignal
}

export interface RunResult {
  runId: string
  harness: string
  model: string
  exitCode: number | null
  timedOut: boolean
  durationMs: number
  stdout: string
  stderr: string
  /** Host path of the workspace after the run, for checking what the harness wrote. */
  workspace: string
  /** ms from start until the first byte on stdout, or null if it printed nothing. */
  firstOutputMs: number | null
  /** When stopAfterMs was set: ms from the stop request until the container exited. */
  stopToExitMs: number | null
}

const LAB = join(dirname(fileURLToPath(import.meta.url)), '..')
export const RUNS_DIR = join(LAB, '.runs')
const ROOT_ENV = join(LAB, '..', '..', '.env')

/** The internal network harnesses join, and the gateway that is its only exit. */
export const SANDBOX_NET = 'harness-sandbox'
/** Fixed so the gateway can refuse anyone outside it. */
export const SANDBOX_SUBNET = '10.231.0.0/24'
/** The gateway's outbound leg: a dedicated network nothing else joins (not the shared default bridge). */
export const EGRESS_OUT_NET = 'harness-egress-out'
export const EGRESS_NAME = 'harness-egress'
const EGRESS_IMAGE = 'nginx:1.29-alpine@sha256:5616878291a2eed594aee8db4dade5878cf7edcb475e59193904b198d9b830de'
const EGRESS_TEMPLATE = join(LAB, 'sandbox', 'egress', 'openrouter.conf.template')
/** What harnesses use instead of OpenRouter's URL and key. */
export const EGRESS_BASE_URL = `http://${EGRESS_NAME}:8080/api/v1`
export const PLACEHOLDER_KEY = 'sk-or-v1-sandbox-placeholder-the-egress-gateway-adds-the-real-key'

/** The hardening flags every run gets. Exported so a test can pin them. */
export function hardeningArgs(spec: HarnessSpec, network: SandboxNetwork, homeVolume?: string): string[] {
  const [home, ...rest] = spec.tmpfs
  const homeMount = homeVolume && home ? ['--mount', `type=volume,src=${homeVolume},dst=${home.split(':')[0]}`] : home ? ['--tmpfs', home] : []
  return [
    '--rm',
    '--init',
    // Local builds must never fall back to a registry; digest-pinned images can only pull that exact image.
    '--pull', spec.image.startsWith('localhost/') ? 'never' : 'missing',
    '--network', network === 'egress' ? SANDBOX_NET : 'none',
    '--user', spec.user,
    '--read-only',
    '--cap-drop', 'ALL',
    '--security-opt', 'no-new-privileges',
    '--pids-limit', '256',
    '--memory', '2g',
    '--cpus', '2',
    '--tmpfs', '/tmp:rw,size=256m,mode=1777',
    ...homeMount,
    ...rest.flatMap((t) => ['--tmpfs', t]),
  ]
}

export function dockerArgs(spec: HarnessSpec, opts: RunOptions, runId: string, workspace: string): string[] {
  return [
    'run',
    ...hardeningArgs(spec, opts.network ?? 'egress', opts.homeVolume),
    '--name', `harness-${runId}`,
    '--label', 'harness-lab=1',
    ...(opts.ip ? ['--ip', sandboxIp(opts.ip, opts.network ?? 'egress')] : []),
    '--mount', `type=bind,src=${workspace},dst=/work`,
    '--workdir', '/work',
    ...Object.entries(spec.env).flatMap(([k, v]) => ['-e', `${k}=${v}`]),
    '--entrypoint', spec.entrypoint,
    spec.image,
    ...spec.command({ prompt: opts.prompt, model: opts.model }),
    ...(opts.extraArgs ?? []),
  ]
}

/** Check a fixed run address: egress network only, inside the sandbox subnet, not the gateway's or the router's. */
export function sandboxIp(ip: string, network: SandboxNetwork): string {
  const m = /^10\.231\.0\.(\d{1,3})$/.exec(ip)
  if (network !== 'egress') throw new Error('a fixed ip needs the egress network')
  if (!m || Number(m[1]) < 100 || Number(m[1]) > 250) throw new Error(`run ip must be 10.231.0.100–250: ${ip}`)
  return ip
}

/** Write one seed file without following symlinks: every existing parent must be a real directory, and the
 *  file itself is created exclusively with O_NOFOLLOW. Exported for tests. */
export function seedFile(workspace: string, path: string, contents: string): void {
  const p = join(workspace, path)
  if (!p.startsWith(workspace + '/')) throw new Error(`file outside workspace: ${path}`)
  let dir = workspace
  for (const part of path.split('/').slice(0, -1)) {
    dir = join(dir, part)
    if (existsSync(dir) || isLink(dir)) {
      if (!lstatSync(dir).isDirectory()) throw new Error(`refusing to seed through a non-directory: ${path}`)
    } else mkdirSync(dir)
  }
  const fd = openSync(p, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o644)
  try {
    writeSync(fd, contents)
  } finally {
    closeSync(fd)
  }
}

function isLink(p: string): boolean {
  try {
    return lstatSync(p).isSymbolicLink()
  } catch {
    return false
  }
}

/** Create a named volume for a harness home, owned by the unprivileged harness user. */
export function ensureHomeVolume(name: string, image: string): void {
  if (!/^harness-home-[a-z0-9-]+$/.test(name)) throw new Error(`home volume names must look like harness-home-…: ${name}`)
  if (docker(['volume', 'inspect', name]).status === 0) return
  docker(['volume', 'create', '--label', 'harness-lab=1', name])
  // A new volume is root-owned; hand it to uid 10000 (offline, only CAP_CHOWN, no other privileges).
  const r = docker(['run', '--rm', '--pull', 'never', '--network', 'none', '--user', '0', '--cap-drop', 'ALL', '--cap-add', 'CHOWN',
    '--security-opt', 'no-new-privileges', '--mount', `type=volume,src=${name},dst=/v`, '--entrypoint', 'chown', image, '10000:10000', '/v'])
  if (r.status !== 0) throw new Error(`could not prepare ${name}: ${r.stderr}`)
}

export function openRouterKey(): string {
  if (!process.env.OPENROUTER_API_KEY && existsSync(ROOT_ENV)) process.loadEnvFile(ROOT_ENV)
  const key = process.env.OPENROUTER_API_KEY
  if (!key) throw new Error('OPENROUTER_API_KEY is not set in the repo-root .env')
  return key
}

const docker = (args: string[], env?: NodeJS.ProcessEnv) => spawnSync('docker', args, { encoding: 'utf8', env: env ?? process.env })

/** Arguments for the egress gateway container (exported for tests). */
export function egressArgs(): string[] {
  const tmp = (path: string) => ['--tmpfs', `${path}:rw,size=16m,uid=101,gid=101,mode=0755`]
  return [
    'run', '-d', '--rm',
    '--name', EGRESS_NAME,
    '--label', 'harness-lab=1',
    '--network', EGRESS_OUT_NET,
    '--user', '101:101',
    '--read-only',
    '--cap-drop', 'ALL',
    '--security-opt', 'no-new-privileges',
    '--pids-limit', '64',
    '--memory', '128m',
    ...tmp('/etc/nginx/conf.d'), ...tmp('/var/cache/nginx'), ...tmp('/run'), ...tmp('/tmp'),
    '--mount', `type=bind,src=${EGRESS_TEMPLATE},dst=/etc/nginx/templates/default.conf.template,readonly`,
    '-e', 'OPENROUTER_API_KEY',
    // By name only, like the key: the token for the bridge's subscription-backed chat route (BRIDGE_SANDBOX_TOKEN).
    '-e', 'BRIDGE_SANDBOX_TOKEN',
    '-e', `SANDBOX_SUBNET=${SANDBOX_SUBNET}`,
    EGRESS_IMAGE,
  ]
}

/** Create the internal network and start the gateway if needed. The real key goes only to the gateway. */
export function ensureEgress(): void {
  const subnet = docker(['network', 'inspect', '-f', '{{range .IPAM.Config}}{{.Subnet}}{{end}}', SANDBOX_NET])
  if (subnet.status !== 0 || subnet.stdout.trim() !== SANDBOX_SUBNET) {
    if (subnet.status === 0) docker(['network', 'rm', SANDBOX_NET])
    const r = docker(['network', 'create', '--internal', '--subnet', SANDBOX_SUBNET, '--label', 'harness-lab=1', SANDBOX_NET])
    if (r.status !== 0) throw new Error(`could not create ${SANDBOX_NET}: ${r.stderr}`)
  }
  if (docker(['network', 'inspect', EGRESS_OUT_NET]).status !== 0) {
    const r = docker(['network', 'create', '--label', 'harness-lab=1', EGRESS_OUT_NET])
    if (r.status !== 0) throw new Error(`could not create ${EGRESS_OUT_NET}: ${r.stderr}`)
  }
  if (docker(['inspect', '-f', '{{.State.Running}}', EGRESS_NAME]).stdout.trim() === 'true') return
  const env = { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', OPENROUTER_API_KEY: openRouterKey(), BRIDGE_SANDBOX_TOKEN: process.env.BRIDGE_SANDBOX_TOKEN ?? '' }
  const run = docker(egressArgs(), env)
  if (run.status !== 0) throw new Error(`egress gateway failed to start: ${run.stderr}`)
  const join = docker(['network', 'connect', SANDBOX_NET, EGRESS_NAME])
  if (join.status !== 0) throw new Error(`could not attach the gateway to ${SANDBOX_NET}: ${join.stderr}`)
}

export async function runInSandbox(spec: HarnessSpec, opts: RunOptions): Promise<RunResult> {
  const runId = `${spec.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  const workspace = opts.workspaceDir ?? join(RUNS_DIR, runId, 'workspace')
  if (!workspace.startsWith(RUNS_DIR + '/')) throw new Error('workspaces must live under .runs/')
  mkdirSync(workspace, { recursive: true })
  mkdirSync(join(RUNS_DIR, runId), { recursive: true })
  if (opts.homeVolume) ensureHomeVolume(opts.homeVolume, 'localhost/harness-lab/mini-swe-agent:2.4.6')
  // A reused workspace was written by a harness and may hold planted symlinks, so it is never seeded.
  if (opts.workspaceDir && opts.files && Object.keys(opts.files).length) throw new Error('cannot seed files into a reused workspace')
  for (const [path, contents] of Object.entries(opts.files ?? {})) seedFile(workspace, path, contents)
  if ((opts.network ?? 'egress') === 'egress') ensureEgress()
  // The harness container gets no secrets at all: docker sees only PATH and HOME.
  const env = { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '' }
  const started = performance.now()
  const child = spawn('docker', dockerArgs(spec, opts, runId, workspace), { env, stdio: ['ignore', 'pipe', 'pipe'] })
  let stdout = ''
  let stderr = ''
  let firstOutputMs: number | null = null
  let stopAt: number | null = null
  child.stdout.on('data', (d) => {
    if (firstOutputMs === null) firstOutputMs = Math.round(performance.now() - started)
    stdout += d
  })
  child.stderr.on('data', (d) => (stderr += d))
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    spawn('docker', ['kill', `harness-${runId}`], { stdio: 'ignore' })
  }, opts.timeoutMs ?? 180_000)
  opts.signal?.addEventListener('abort', () => spawn('docker', ['kill', `harness-${runId}`], { stdio: 'ignore' }))
  const stopTimer = opts.stopAfterMs
    ? setTimeout(() => {
        stopAt = performance.now()
        spawn('docker', ['stop', '-t', '10', `harness-${runId}`], { stdio: 'ignore' })
      }, opts.stopAfterMs)
    : null
  const exitCode = await new Promise<number | null>((r) => child.on('close', r))
  const endedAt = performance.now()
  clearTimeout(timer)
  if (stopTimer) clearTimeout(stopTimer)
  const result: RunResult = {
    runId,
    harness: spec.id,
    model: opts.model,
    exitCode,
    timedOut,
    durationMs: Math.round(performance.now() - started),
    stdout,
    stderr,
    workspace,
    firstOutputMs,
    stopToExitMs: stopAt === null ? null : Math.round(endedAt - stopAt),
  }
  writeFileSync(join(RUNS_DIR, runId, 'result.json'), JSON.stringify({ ...result, prompt: opts.prompt }, null, 1))
  return result
}
