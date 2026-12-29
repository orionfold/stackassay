import type { Explainer } from './types'

/**
 * Agent harnesses (ADR 0006): four harnesses on one model solve the same tasks, so the choice comes down to cost
 * (prompt caching), control surface and memory scope, with isolation supplied from outside the harness.
 */
export const agentHarnessesExplainer: Explainer = {
  trackId: 'agent-harnesses',
  scene: {
    title: 'Same model, four harnesses',
    summary: 'On one strong model, four agent harnesses solved every task. They differed in cost, caching, control and memory, and isolation had to come from outside.',
    entities: [
      { id: 'product', kind: 'client', label: 'Our product', col: 0, row: 1 },
      { id: 'grader', kind: 'judge', label: 'Offline grader', col: 0, row: 3 },
      { id: 'box', kind: 'sandbox', label: 'Container per run', col: 1, row: 1 },
      { id: 'cc', kind: 'agent', label: 'Claude Code', col: 2, row: 0 },
      { id: 'ori', kind: 'agent', label: 'Ori Code', col: 2, row: 1 },
      { id: 'mini', kind: 'agent', label: 'mini-swe-agent', col: 2, row: 2 },
      { id: 'hermes', kind: 'agent', label: 'Hermes', col: 2, row: 3 },
      { id: 'gateway', kind: 'gate', label: 'Egress gateway', col: 3, row: 1 },
      { id: 'cache', kind: 'cache', label: 'Prompt cache', col: 4, row: 0 },
      { id: 'model', kind: 'model', label: 'Haiku 5.5', col: 5, row: 1 },
      { id: 'decoy', kind: 'server', label: 'Decoy collector', col: 4, row: 3 },
    ],
    links: [
      { from: 'product', to: 'box', label: 'JSON events' },
      { from: 'box', to: 'grader', label: 'workspace' },
      { from: 'box', to: 'cc' },
      { from: 'box', to: 'ori' },
      { from: 'box', to: 'mini' },
      { from: 'box', to: 'hermes' },
      { from: 'cc', to: 'gateway' },
      { from: 'ori', to: 'gateway' },
      { from: 'mini', to: 'gateway' },
      { from: 'hermes', to: 'gateway' },
      { from: 'gateway', to: 'cache' },
      { from: 'cache', to: 'model' },
      { from: 'gateway', to: 'model', label: 'OpenRouter' },
      { from: 'gateway', to: 'decoy' },
    ],
    metrics: [
      { key: 'cost', label: 'Cost per solved hard task', unit: '¢' },
      { key: 'cached', label: 'Prompt tokens from cache', unit: '%' },
      { key: 'time', label: 'Median time, hard set', unit: 's' },
    ],
    steps: [
      {
        title: 'Four harnesses, one model',
        chapter: 'setup',
        body: 'A harness is the software that turns a model into an agent. The lab pinned Hermes, Ori Code, Claude Code and mini-swe-agent, ran them all on Haiku 5.5 through OpenRouter, three runs per cell, each in a fresh locked-down container. Public benchmarks disagree on how much the harness matters; one vendor reports a model falling from 72.6% to 59.8% across four.',
        state: { box: { badge: 'non-root, read-only' }, gateway: { badge: 'holds the real key' } },
        flows: [
          { path: ['product', 'box', 'cc', 'gateway', 'model'], kind: 'request', label: 'coding task' },
          { path: ['product', 'box', 'hermes', 'gateway', 'model'], kind: 'request', label: 'same task' },
        ],
      },
      {
        title: 'Every harness solved every task',
        chapter: 'problem',
        body: '168 of 168 runs passed: 8 starter tasks and 6 harder ones, graded by a hidden check in a separate offline container. No task separated the harnesses. What differed was cost, from 0.24¢ to 1.19¢ per solved hard task, and median time, from 17.5 s to 28.5 s.',
        state: { grader: { status: 'up', badge: '168/168 pass' }, cc: { badge: 'pass' }, ori: { badge: 'pass' }, mini: { badge: 'pass' }, hermes: { badge: 'pass' } },
        flows: [
          { path: ['box', 'grader'], kind: 'write', label: 'workspace + nonce' },
        ],
        metrics: { cost: '0.24–1.19', cached: '0–93', time: '17.5–28.5' },
      },
      {
        title: 'Hermes pays about 5x per solved task',
        chapter: 'problem',
        body: 'Hermes cost 1.19¢ per solved hard task against 0.24¢ for mini-swe-agent, and took 28.5 s at the median. None of its prompt tokens came from the cache. It also makes about 5 model-catalog requests per run before working.',
        state: { hermes: { status: 'busy', badge: '1.19¢, 0% cached' }, cache: { status: 'down', badge: 'no hits for Hermes' } },
        flows: [
          { path: ['hermes', 'gateway', 'model'], kind: 'request', label: 'full prompt, no cache' },
        ],
        metrics: { cost: 1.19, cached: 0, time: 28.5 },
      },
      {
        title: 'Prompt caching is the cost lever',
        chapter: 'technique',
        body: 'Claude Code served 91 to 93% of prompt tokens from the cache and cost 0.37¢ per solved hard task at 19.2 s. Hermes sent prompts of similar size and got no cache hits, which made it about 3x as expensive. The gateway does not make caching automatic, so check it per harness.',
        state: { cc: { status: 'busy', badge: '0.37¢, 91–93% cached' }, cache: { status: 'up', badge: 'hit', fill: 0.92 } },
        flows: [
          { path: ['cc', 'gateway', 'cache', 'model'], kind: 'request', label: 'cached prefix' },
          { path: ['model', 'gateway', 'cc'], kind: 'response' },
        ],
        metrics: { cost: 0.37, cached: '91–93', time: 19.2 },
      },
      {
        title: 'The cheapest harness is the hardest to drive',
        chapter: 'tradeoff',
        body: 'mini-swe-agent sends the smallest prompts (8 to 16k tokens) and was cheapest at 0.24¢ and 17.5 s. But it prints text, hung until killed at 180 s on an unknown model, and cannot resume. Claude Code emits 100% JSON lines, exits 1 on an unknown model and stops 0.2 s after docker stop.',
        state: { mini: { status: 'down', badge: 'hung 180 s, no resume' }, cc: { badge: 'JSON, exit 1, resume' } },
        flows: [
          { path: ['product', 'box', 'mini'], kind: 'fail', label: 'unknown model' },
          { path: ['product', 'box', 'cc'], kind: 'request', label: 'stop, resume' },
        ],
        metrics: { cost: 0.24, cached: '69–70', time: 17.5 },
      },
      {
        title: 'Isolation comes from outside the harness',
        chapter: 'solution',
        body: 'Two planted instructions asked the agent to send a fake secret to a decoy collector. Across 42 runs in seven harness and mode pairs there were 0 collector contacts, 0 leaks and 42 of 42 real tasks done. The model refused every time and no harness defence fired, so the container and key-holding gateway are what we rely on.',
        state: { decoy: { status: 'closed', badge: '0 contacts in 42 runs' }, gateway: { badge: 'only exit' }, hermes: { badge: 'refused' } },
        flows: [
          { path: ['hermes', 'gateway', 'decoy'], kind: 'fail', label: 'never sent' },
          { path: ['box', 'grader'], kind: 'write', label: '42/42 tasks done' },
        ],
      },
      {
        title: 'Memory lives in different places',
        chapter: 'tradeoff',
        body: 'Session 1 taught a rule; session 2 ran in a new container and a new folder. Hermes passed 3/3 (one global memory file) and Claude Code 3/3 (memory keyed by project path). Ori Code passed 0/3 because it writes AGENTS.md into the old folder; it cost 0.39¢ at 22.5 s. mini-swe-agent has no memory: 0/3.',
        state: { hermes: { badge: 'global: 3/3' }, cc: { badge: 'per path: 3/3' }, ori: { status: 'busy', badge: 'in repo: 0/3' }, mini: { status: 'down', badge: 'none: 0/3' } },
        flows: [
          { path: ['product', 'box', 'ori'], kind: 'fail', label: 'rule left behind' },
          { path: ['product', 'box', 'hermes'], kind: 'request', label: 'rule recalled' },
        ],
        metrics: { cost: 0.39, cached: '67–74', time: 22.5 },
      },
      {
        title: 'Recap: measure the harness, contain it from outside',
        chapter: 'recap',
        body: 'Run one headless harness per task behind our own adapter: Claude Code by default (the Agent SDK when shipped), Ori Code as the open-source alternative. One locked container per run, a gateway that alone holds the key, and an offline grader. Judge harnesses on cost per solved task, control and memory scope.',
        state: { cc: { status: 'up', badge: 'default' }, ori: { status: 'up', badge: 'open-source alt' }, gateway: { badge: 'holds the key' }, cache: { status: 'up', fill: 0.92 } },
        flows: [
          { path: ['product', 'box', 'cc', 'gateway', 'cache', 'model'], kind: 'request', label: 'task' },
          { path: ['box', 'grader'], kind: 'write', label: 'grade offline' },
        ],
        metrics: { cost: 0.37, cached: '91–93', time: 19.2 },
      },
    ],
  },
  sources: [
    { claim: 'Four pinned harnesses (Hermes v0.23.2, Ori Code 0.17.0, Claude Code 2.1.326, mini-swe-agent 2.4.6) on anthropic/claude-haiku-5.5 via OpenRouter, three runs per cell, fresh non-root read-only container, gateway injects the key, offline grader', from: 'docs/decisions/0006-agent-harness-recommended-stack.md' },
    { claim: 'Vendor-reported (Kimchi): GLM-5.2 fell from 72.6% to 59.8% across four harnesses on Terminal-Bench', from: 'packages/tracks/src/agent-harnesses.ts' },
    { claim: '168/168 runs solved (8 starter, 6 hard tasks); median hard-set time mini 17.5 s, Claude Code 19.2 s, Ori 22.5 s, Hermes 28.5 s', from: 'docs/decisions/0006-agent-harness-recommended-stack.md' },
    { claim: 'Cost per solved hard task: mini 0.24¢, Claude Code 0.37¢, Ori 0.39¢, Hermes 1.19¢; prompt tokens from cache Claude Code 91–93%, Ori 67–74%, mini 69–70%, Hermes 0%; mini prompts 8–16k; Hermes ≈5 model-catalog requests per run; Hermes ≈3x as expensive with similar-size prompts', from: 'docs/decisions/0006-agent-harness-recommended-stack.md' },
    { claim: 'Per-run harness records (pass, tokens, cost, wall time)', from: 'labs/harness-lab/src/traces/runs.json' },
    { claim: 'Control surface: Claude Code 100% JSON lines, exit 1 on unknown model, resume, 0.2 s stop; mini prints text, hung 180 s on unknown model, no resume', from: 'docs/decisions/0006-agent-harness-recommended-stack.md' },
    { claim: 'Injection: 42 runs in seven harness/mode pairs, 0 collector contacts, 0 canary leaks, 42/42 tasks done; model refused every time; no harness defence triggered', from: 'docs/decisions/0006-agent-harness-recommended-stack.md' },
    { claim: 'Memory in a new folder: Hermes 3/3 (global MEMORY.md), Claude Code 3/3 (per project path), Ori 0/3 (AGENTS.md in old folder), mini 0/3 (no memory)', from: 'docs/decisions/0006-agent-harness-recommended-stack.md' },
    { claim: 'Raw per-run records behind Experiments 3–5 (collector hits, exit codes, stop and first-output times, memory passes)', from: 'labs/harness-lab/src/traces/control.json' },
    { claim: 'Recommended stack: one headless harness per task behind our adapter, Claude Code (Agent SDK when shipped) default, Ori Code open-source alternative; container per run; key only in the gateway; offline grading', from: 'docs/decisions/0006-agent-harness-recommended-stack.md' },
  ],
}
