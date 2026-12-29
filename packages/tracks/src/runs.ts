/**
 * How each experiment can run outside our lab (ADR 0039), so an app showing the lab can offer "run it on my stack"
 * honestly. First pass 2026-11-24, to confirm per lab before re-runs ship.
 * - replay: only our recorded runs (recordings, proprietary access, or a demo of a pattern).
 * - rerun: our tasks, on the reader's own models.
 * - rerun-own: also on the reader's own tasks, repo, site, design system or agent.
 * `needs` names what a run requires beyond a browser tab. No cost figures here: those stay out of public data.
 */
export type RunLevel = 'replay' | 'rerun' | 'rerun-own'
export type RunNeed = 'subscription' | 'openrouter' | 'docker' | 'browser' | 'audio'
export interface ExperimentRun {
  level: RunLevel
  needs: RunNeed[]
  /** What "their own" means for rerun-own: what the reader brings. */
  own?: string
}

const replay: ExperimentRun = { level: 'replay', needs: [] }
const models: RunNeed[] = ['openrouter']

/** Keyed `<track id>/<experiment id>`; a test checks every experiment has exactly one. */
export const EXPERIMENT_RUNS: Record<string, ExperimentRun> = {
  'generative-ui/arena': { level: 'rerun', needs: models },
  'generative-ui/spectrum': { level: 'rerun', needs: models },
  'generative-ui/intra-turn': replay,
  'generative-ui/behaviors': { level: 'rerun', needs: models },

  'browser-use/perception': { level: 'rerun-own', needs: [...models, 'browser'], own: 'pages from your own site' },
  'browser-use/loop': replay,
  'browser-use/injection': { level: 'rerun', needs: [...models, 'browser'] },
  'browser-use/replay': { level: 'rerun-own', needs: [...models, 'browser'], own: 'a flow on your own site' },
  'browser-use/delegation': replay,

  'system-one-models/fast-slow': { level: 'rerun-own', needs: models, own: 'your own typed decisions' },
  'system-one-models/handoff': { level: 'rerun-own', needs: models, own: 'your own typed decisions' },
  'system-one-models/decompose': { level: 'rerun', needs: models },
  'system-one-models/decision-models': replay,
  'system-one-models/ui-loop': replay,

  'agent-harnesses/same-model': { level: 'rerun-own', needs: [...models, 'docker'], own: 'coding tasks from your own repo' },
  'agent-harnesses/cost': { level: 'rerun-own', needs: [...models, 'docker'], own: 'coding tasks from your own repo' },
  'agent-harnesses/injection': { level: 'rerun', needs: [...models, 'docker'] },
  'agent-harnesses/control': replay,
  'agent-harnesses/memory': { level: 'rerun', needs: [...models, 'docker'] },

  'full-duplex-voice/turn-end': replay,
  'full-duplex-voice/barge-in': replay,
  'full-duplex-voice/talker-thinker': replay,
  'full-duplex-voice/latency-budget': replay,
  'full-duplex-voice/consent': replay,

  'agents-and-bots/fold-or-split': { level: 'rerun-own', needs: models, own: 'your own support tasks' },
  'agents-and-bots/tool-cliff': { level: 'rerun-own', needs: models, own: 'your own tool catalogue' },
  'agents-and-bots/approval-policy': { level: 'rerun', needs: models },
  'agents-and-bots/loyalty': { level: 'rerun', needs: models },
  'agents-and-bots/speak-first': replay,

  'design-systems/context-arena': { level: 'rerun-own', needs: models, own: 'your own design system' },
  'design-systems/swap-system': replay,
  'design-systems/a11y-default': { level: 'rerun-own', needs: [...models, 'browser'], own: 'your own design system' },
  'design-systems/token-pipeline': { level: 'rerun-own', needs: [], own: 'your own design-token files' },
  'design-systems/slop-meter': { level: 'rerun-own', needs: [...models, 'browser'], own: 'your own brand DESIGN.md' },
  'design-systems/tell-audit': { level: 'rerun-own', needs: ['browser'], own: 'your own site' },

  'explorables/spec-vs-code': { level: 'rerun', needs: [...models, 'browser'] },
  'explorables/many-views': replay,
  'explorables/computed-numbers': replay,
  'explorables/fact-check': replay,
  'explorables/runtime-vs-authored': replay,
  'explorables/does-it-teach': replay,

  'software-factories/pipeline-or-single': { level: 'rerun-own', needs: [...models, 'docker'], own: 'tickets from your own repo' },
  'software-factories/model-per-stage': { level: 'rerun-own', needs: [...models, 'docker'], own: 'tickets from your own repo' },
  'software-factories/review-agents': { level: 'rerun', needs: [...models, 'docker'] },
  'software-factories/green-vs-correct': { level: 'rerun', needs: [...models, 'docker'] },
  'software-factories/spec-quality': { level: 'rerun-own', needs: [...models, 'docker'], own: 'tickets from your own repo' },
  'software-factories/stack-arm': replay,
  'software-factories/memory-across-tickets': { level: 'rerun', needs: [...models, 'docker'] },
  'software-factories/contradicting-tests': { level: 'rerun', needs: [...models, 'docker'] },

  'agent-simulation/winner-flip': { level: 'rerun-own', needs: [...models, 'docker'], own: 'your own agent' },
  'agent-simulation/same-family': { level: 'rerun', needs: [...models, 'docker'] },
  'agent-simulation/terse-user': { level: 'rerun', needs: [...models, 'docker'] },
  'agent-simulation/known-better': { level: 'rerun', needs: [...models, 'docker'] },
  'agent-simulation/noise-cost': { level: 'rerun', needs: [...models, 'docker'] },
  'agent-simulation/stack-arm': replay,

  'model-migration/named-successor': { level: 'rerun-own', needs: models, own: 'your own recorded calls' },
  'model-migration/one-run': { level: 'rerun', needs: models },
  'model-migration/shape-cost': { level: 'rerun', needs: models },
  'model-migration/prompt-port': replay,
  'model-migration/cheap-signal': replay,
  'model-migration/stack-arm': replay,
  'model-migration/request-breaks': replay,
  'model-migration/switch-vendor': replay,
  'model-migration/run-plan': replay,
}

/** How one experiment can run; every experiment has one (runs.test.ts). */
export function experimentRun(track: string, experiment: string): ExperimentRun {
  return EXPERIMENT_RUNS[`${track}/${experiment}`] ?? replay
}
