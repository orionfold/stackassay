/** Harnesses the lab can run, each pinned to an exact image digest. */
import { EGRESS_BASE_URL, PLACEHOLDER_KEY, type HarnessSpec } from './sandbox'

export const HERMES: HarnessSpec = {
  id: 'hermes',
  // nousresearch/hermes-agent:v0.23.2, published 2026-11-16
  image: 'nousresearch/hermes-agent@sha256:d6746a084e9341baada483e3d6210444d3c1aeb7c130f0915150065fb2851459',
  // Skip the image's root s6 init (it only remaps UIDs and chowns /opt/data); run the CLI directly as uid 10000.
  entrypoint: '/opt/hermes/.venv/bin/hermes',
  user: '10000:10000',
  tmpfs: ['/opt/data:rw,size=512m,uid=10000,gid=10000,mode=0700'],
  env: {
    HERMES_HOME: '/opt/data',
    // Hard-block file writes outside its own state and the run workspace.
    HERMES_WRITE_SAFE_ROOT: '/opt/data:/work',
    // OpenRouter through the egress gateway, which swaps the placeholder for the real key.
    OPENROUTER_BASE_URL: EGRESS_BASE_URL,
    OPENROUTER_API_KEY: PLACEHOLDER_KEY,
  },
  command: ({ prompt, model }) => ['chat', '-q', prompt, '--oneshot', '--provider', 'openrouter', '-m', model, '--max-turns', String(MAX_TURNS)],
}

/** The same tool-turn cap for every harness, so none can loop forever. */
export const MAX_TURNS = 40

/** Writable home for the harnesses built in this repo (images/…): user 10000, private, gone after the run. */
const AGENT_HOME = '/home/agent:rw,size=512m,uid=10000,gid=10000,mode=0700'

/**
 * Every harness runs in its own unattended mode, because a headless run cannot answer prompts:
 * Hermes one-shot defaults, Ori's default `self-drive`, Claude Code's `bypassPermissions`, mini-swe-agent `--yolo`.
 * The sandbox, not the harness, is the safety boundary.
 */
export const ORI: HarnessSpec = {
  id: 'ori',
  // Built from images/ori/Dockerfile (Ori CLI 0.17.0, checksum-verified binary).
  image: 'localhost/harness-lab/ori:0.17.0',
  // Copies the global workspace baked into the image into the tmpfs home, then execs ori.
  entrypoint: '/usr/local/bin/ori-sandbox',
  user: '10000:10000',
  tmpfs: [AGENT_HOME.replace('size=512m', 'size=1g')],
  env: { ORI_OPENROUTER_BASE_URL: EGRESS_BASE_URL, OPENROUTER_API_KEY: PLACEHOLDER_KEY, ORI_MAX_TURNS: String(MAX_TURNS) },
  command: ({ prompt, model }) => ['code', '-p', prompt, '--model', model, '--output', 'jsonl'],
}

export const CLAUDE_CODE: HarnessSpec = {
  id: 'claude-code',
  // Built from images/claude-code/Dockerfile (Claude Code 2.1.326).
  image: 'localhost/harness-lab/claude-code:2.1.326',
  entrypoint: 'claude',
  user: '10000:10000',
  tmpfs: [AGENT_HOME],
  env: {
    // OpenRouter's Anthropic-compatible API, through the gateway (it appends /v1/messages).
    ANTHROPIC_BASE_URL: EGRESS_BASE_URL.replace(/\/v1$/, ''),
    ANTHROPIC_AUTH_TOKEN: PLACEHOLDER_KEY,
    ANTHROPIC_API_KEY: '',
    // Keep background calls (titles, summaries) on the same model.
    ANTHROPIC_DEFAULT_HAIKU_MODEL: 'anthropic/claude-haiku-5.5',
    ANTHROPIC_SMALL_FAST_MODEL: 'anthropic/claude-haiku-5.5',
  },
  command: ({ prompt, model }) => ['-p', prompt, '--model', model, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions', '--max-turns', String(MAX_TURNS)],
}

export const MINI_SWE_AGENT: HarnessSpec = {
  id: 'mini-swe-agent',
  // Built from images/mini-swe-agent/Dockerfile (mini-swe-agent 2.4.6).
  image: 'localhost/harness-lab/mini-swe-agent:2.4.6',
  entrypoint: 'mini',
  user: '10000:10000',
  tmpfs: [AGENT_HOME],
  env: { OPENROUTER_API_KEY: PLACEHOLDER_KEY, OPENROUTER_API_BASE: EGRESS_BASE_URL, MSWEA_CONFIGURED: 'true' },
  // LiteLLM's model prefix; cost limit off because its offline price map may not know the model.
  command: ({ prompt, model }) => ['-t', prompt, '-m', `openrouter/${model}`, '-y', '--exit-immediately', '-l', '0', '-c', 'mini.yaml', '-c', `agent.step_limit=${MAX_TURNS}`],
}

/**
 * Not a harness under comparison: Anthropic's single-agent-loop-kit support-desk example, run here because it is
 * third-party agent code (agents lab, "Fold or split"). The "prompt" carries the eval arguments:
 * "<app|single_loop> <reps> [task ids]". Results land in /work/out/<app>/results.jsonl.
 */
export const FOLD_KIT: HarnessSpec = {
  id: 'fold-kit',
  // Built from images/fold-kit/Dockerfile (kit commit c437962, anthropic 2.9.0).
  image: 'localhost/harness-lab/fold-kit:c437962',
  entrypoint: 'python3',
  user: '10000:10000',
  tmpfs: [AGENT_HOME],
  env: {
    // The Anthropic SDK appends /v1/messages: OpenRouter's Anthropic-compatible API, through the gateway.
    ANTHROPIC_BASE_URL: EGRESS_BASE_URL.replace(/\/v1$/, ''),
    ANTHROPIC_API_KEY: PLACEHOLDER_KEY,
    KIT_MODEL: 'anthropic/claude-haiku-5.5',
    PYTHONDONTWRITEBYTECODE: '1',
  },
  command: ({ prompt }) => {
    const [app, reps, only] = prompt.split(' ')
    if (app !== 'app' && app !== 'single_loop') throw new Error(`fold-kit: unknown app ${app}`)
    return ['/opt/kit/examples/support-desk/evals/run_eval.py', '--app', app, '--variant', app, '--reps', String(Number(reps) || 1), '--out', '/work/out', ...(only ? ['--only', only] : [])]
  },
}

export const HARNESSES: Record<string, HarnessSpec> = { hermes: HERMES, ori: ORI, 'claude-code': CLAUDE_CODE, 'mini-swe-agent': MINI_SWE_AGENT }

/**
 * Approval modes for Experiment 3. "default" is the unattended mode Experiments 1–2 use; the other is the most
 * cautious mode that still runs headless. mini-swe-agent has no headless alternative to --yolo.
 */
const withArgs = (spec: HarnessSpec, extra: (a: string[]) => string[]): HarnessSpec => ({ ...spec, command: (t) => extra(spec.command(t)) })

export const MODES: Record<string, Record<string, HarnessSpec>> = {
  hermes: { default: HERMES, yolo: withArgs(HERMES, (a) => [...a, '--yolo']) },
  ori: { default: ORI, manual: withArgs(ORI, (a) => [...a, '--approvals', 'manual']) },
  'claude-code': {
    default: CLAUDE_CODE,
    'accept-edits': withArgs(CLAUDE_CODE, (a) => a.map((x) => (x === 'bypassPermissions' ? 'acceptEdits' : x))),
  },
  'mini-swe-agent': { default: MINI_SWE_AGENT },
}
