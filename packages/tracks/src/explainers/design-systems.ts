import type { Explainer } from './types'

const ADR = 'docs/decisions/0012-design-systems-recommended-stack.md'
const TRACK = 'packages/tracks/src/design-systems.ts'
const TRACE = 'labs/design-systems-lab/src/traces/context.json'

export const designSystemsExplainer: Explainer = {
  trackId: 'design-systems',
  scene: {
    title: 'Handing a design system to a model',
    summary: 'Why a manifest generated from the library’s own source, plus a compliance gate, beats training data and the vendor’s guide when a model writes Primer UI.',
    entities: [
      { id: 'team', kind: 'user', label: 'Product team', col: 0, row: 1 },
      { id: 'training', kind: 'store', label: 'Training data', col: 1, row: 0 },
      { id: 'model', kind: 'model', label: 'Haiku 5.5', col: 1, row: 1 },
      { id: 'guide', kind: 'page', label: 'Primer guide file', col: 3, row: 0 },
      { id: 'manifest', kind: 'database', label: 'Generated manifest', col: 3, row: 1 },
      { id: 'tools', kind: 'tool', label: 'Lookup tools', col: 3, row: 2 },
      { id: 'primer', kind: 'origin', label: 'Primer React v38', col: 5, row: 1 },
      { id: 'gate', kind: 'gate', label: 'Compliance gate', col: 2, row: 3 },
      { id: 'screen', kind: 'page', label: 'Generated screen', col: 4, row: 3 },
    ],
    links: [
      { from: 'team', to: 'model', label: 'brief' },
      { from: 'model', to: 'training' },
      { from: 'model', to: 'guide' },
      { from: 'model', to: 'manifest' },
      { from: 'model', to: 'tools' },
      { from: 'primer', to: 'manifest', label: 'components.json' },
      { from: 'tools', to: 'manifest' },
      { from: 'model', to: 'gate' },
      { from: 'gate', to: 'screen' },
    ],
    metrics: [
      { key: 'clean', label: 'Clean answers', unit: '%' },
      { key: 'invented', label: 'Invented components', unit: '%' },
      { key: 'input', label: 'Input tokens (mean)', unit: 'k' },
      { key: 'time', label: 'Time p50', unit: 's' },
    ],
    steps: [
      {
        title: 'A model writes Primer UI from memory',
        chapter: 'setup',
        body: 'Haiku 5.5 gets 8 Primer briefs, twice each, with no context at all. Every answer is scored against Primer’s real exports, the props in its components.json and its 1,192 tokens. Whatever the model knows comes from training data.',
        state: { training: { badge: 'only source' }, model: { status: 'busy' } },
        flows: [
          { path: ['team', 'model'], kind: 'request', label: 'Primer brief' },
          { path: ['model', 'training'], kind: 'request', label: 'recall' },
        ],
        metrics: { clean: 19, invented: 75, input: 0.3, time: 3.1 },
      },
      {
        title: 'It reaches for components that no longer exist',
        chapter: 'problem',
        body: 'In 75% of answers the model used Box and the sx prop. Both were removed in Primer React v38. Only 19% of answers had nothing invented. Training data lags a fast-moving system, so the contract has to travel with the request.',
        state: { training: { status: 'down', badge: 'pre-v38' }, gate: { badge: '75% invented' }, screen: { status: 'down', badge: 'Box, sx' } },
        flows: [
          { path: ['model', 'gate', 'screen'], kind: 'fail', label: 'removed in v38' },
        ],
        metrics: { clean: 19, invented: 75, input: 0.3, time: 3.1 },
      },
      {
        title: 'Hand it the vendor’s guide file',
        chapter: 'technique',
        body: 'Primer publishes a 48 KB AI guide. Put in the prompt, it lifted clean answers only to 38%, and 56% still invented a component. The guide covers tokens well (95% real tokens) but not components, and it costs 18.3k input tokens a call.',
        state: { guide: { badge: '48 KB, tokens only', fill: 0.38 }, gate: { badge: '56% invented' } },
        flows: [
          { path: ['team', 'model'], kind: 'request' },
          { path: ['model', 'guide'], kind: 'request', label: 'whole file' },
          { path: ['model', 'gate'], kind: 'fail', label: 'still invents' },
        ],
        metrics: { clean: 38, invented: 56, input: 18.3, time: 3.1 },
      },
      {
        title: 'Generate a manifest from Primer’s source',
        chapter: 'solution',
        body: 'A manifest built from Primer’s own components.json lists every real component, prop and token name. In the prompt, it reached 81% clean answers and zero invented components, at 19.9k input tokens and the same 3.1 s.',
        state: { manifest: { status: 'up', badge: 'generated, not written', fill: 0.81 }, gate: { status: 'up', badge: '0% invented' }, screen: { status: 'up' } },
        flows: [
          { path: ['primer', 'manifest'], kind: 'write', label: 'components.json' },
          { path: ['model', 'manifest'], kind: 'request', label: 'in the prompt' },
          { path: ['model', 'gate', 'screen'], kind: 'response', label: 'passes' },
        ],
        metrics: { clean: 81, invented: 0, input: 19.9, time: 3.1 },
      },
      {
        title: 'Lookup tools: most accurate, but slower',
        chapter: 'solution',
        body: 'MCP-style lookup tools over the same manifest let the model ask only for what it needs. Clean answers rose to 94% with fewer input tokens (14.4k). It took about 4 calls, so the median answer took 9.3 s instead of 3.1 s.',
        state: { tools: { status: 'busy', badge: '4 calls', fill: 0.94 }, manifest: { status: 'up' }, gate: { status: 'up', badge: '0% invented' }, screen: { status: 'up' } },
        flows: [
          { path: ['model', 'tools', 'manifest'], kind: 'request', label: 'look up props' },
          { path: ['model', 'gate', 'screen'], kind: 'response', label: 'passes' },
        ],
        metrics: { clean: 94, invented: 0, input: 14.4, time: 9.3 },
      },
      {
        title: 'Pick the delivery by who is reading',
        chapter: 'tradeoff',
        body: 'A coding agent can spare three extra seconds for accuracy, so it gets lookups. Runtime generative UI wants one call, so it gets the manifest in the prompt. These runs used one model on single screens; multi-screen work and Sonnet 5.5 are still to measure.',
        state: { tools: { badge: 'coding agents' }, manifest: { badge: 'runtime genUI, 1 call' } },
        flows: [
          { path: ['model', 'tools'], kind: 'request', label: 'accuracy' },
          { path: ['model', 'manifest'], kind: 'request', label: 'one call' },
        ],
        metrics: { clean: 94, invented: 0, input: 14.4, time: 9.3 },
      },
      {
        title: 'Recap: one manifest, checked on every screen',
        chapter: 'recap',
        body: 'Generate the contract from the library’s source, never by hand. The same manifest feeds the prompt, the lookup tools and the gate. The gate checks imports, props and tokens, then runs axe-core. In a separate test, specs over a vetted catalog passed WCAG 100% vs 75% for Haiku’s raw HTML.',
        state: { manifest: { status: 'up', badge: 'one source of truth' }, gate: { status: 'up', badge: 'manifest + axe-core' }, screen: { status: 'up', badge: 'on-system' } },
        flows: [
          { path: ['primer', 'manifest'], kind: 'write' },
          { path: ['team', 'model', 'tools', 'manifest'], kind: 'request' },
          { path: ['model', 'gate', 'screen'], kind: 'response', label: 'checked' },
        ],
        metrics: { clean: 94, invented: 0, input: 14.4, time: 9.3 },
      },
    ],
  },
  sources: [
    { claim: 'Experiment 1: 8 Primer briefs × 2 runs × 4 arms on Haiku 5.5, scored against Primer’s real exports, components.json props and 1,192 tokens', from: ADR },
    { claim: 'Answers with nothing invented: none 19%, guide 38%, manifest 81%, lookup tools 94% (3, 6, 13 and 15 of 16 runs)', from: TRACE },
    { claim: 'Invented components 75% / 56% / 0% / 0%; real tokens 85% / 95% / 100% / 97%', from: ADR },
    { claim: 'Mean input tokens 0.3k / 18.3k / 19.9k / 14.4k; time p50 3.1 s for single-call arms vs 9.3 s for lookups (4 calls)', from: TRACE },
    { claim: 'Box and the sx prop were removed in Primer React v38; used in 75% of no-context answers', from: TRACK },
    { claim: 'Primer’s 48 KB AI token guide covers tokens, not components', from: TRACK },
    { claim: 'Lookups for coding agents, manifest in the prompt for runtime generative UI; revisit on Sonnet 5.5 and multi-screen tasks', from: ADR },
    { claim: 'Compliance gate: manifest check (imports, props, tokens) plus axe-core on every generated screen', from: ADR },
    { claim: 'Experiment 3: catalog specs passed WCAG A/AA 100% vs 75% for Haiku 5.5 raw HTML', from: ADR },
  ],
}
