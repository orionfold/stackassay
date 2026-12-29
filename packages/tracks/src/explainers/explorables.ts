import type { Explainer } from './types'

const ADR = 'docs/decisions/0013-explorables-recommended-stack.md'
const TRACK = 'packages/tracks/src/explorables.ts'
const TRACE = 'labs/explorables-lab/src/traces/spec-vs-code.json'
const VIEWS = 'labs/explorables-lab/src/traces/views.json'

export const explorablesExplainer: Explainer = {
  trackId: 'explorables',
  scene: {
    title: 'Spec or code for a visual explainer',
    summary: 'Why a model should write a scene spec in a closed grammar, not bespoke HTML: the renderer makes pages work and pass WCAG, and one scene draws five views.',
    entities: [
      { id: 'brief', kind: 'user', label: 'Concept brief', col: 0, row: 1 },
      { id: 'model', kind: 'model', label: 'Haiku / Sonnet 5.5', col: 1, row: 1 },
      { id: 'scene', kind: 'store', label: 'Scene spec', col: 2, row: 0 },
      { id: 'check', kind: 'gate', label: 'Grammar check', col: 3, row: 0 },
      { id: 'renderer', kind: 'service', label: 'Renderer', col: 4, row: 0 },
      { id: 'views', kind: 'page', label: 'Five views', col: 5, row: 0 },
      { id: 'html', kind: 'page', label: 'Bespoke HTML', col: 2, row: 2 },
      { id: 'probe', kind: 'browser', label: 'Headless probe', col: 4, row: 2 },
      { id: 'judge', kind: 'judge', label: 'Opus 5.5 judge', col: 5, row: 3 },
    ],
    links: [
      { from: 'brief', to: 'model' },
      { from: 'model', to: 'scene', label: 'spec arm' },
      { from: 'scene', to: 'check' },
      { from: 'check', to: 'renderer' },
      { from: 'renderer', to: 'views' },
      { from: 'model', to: 'html', label: 'code arm' },
      { from: 'html', to: 'probe' },
      { from: 'renderer', to: 'probe' },
      { from: 'probe', to: 'judge' },
    ],
    metrics: [
      { key: 'wcag', label: 'Pages WCAG A/AA clean', unit: '%' },
      { key: 'controls', label: 'Controls that work', unit: '%' },
      { key: 'false', label: 'Pages with a wrong number', unit: '%' },
      { key: 'tokens', label: 'Haiku output tokens p50', unit: 'k' },
    ],
    steps: [
      {
        title: 'Same brief, two ways to answer',
        chapter: 'setup',
        body: 'The lab asked for 8 system-design explainers, from Haiku 5.5 and Sonnet 5.5, twice each, in two arms: 64 answers. In the code arm the model writes a whole HTML page. In the spec arm it writes a scene in a small grammar, like this one, and a renderer draws it.',
        state: { model: { status: 'busy' } },
        flows: [
          { path: ['brief', 'model'], kind: 'request', label: '8 concepts' },
        ],
      },
      {
        title: 'Bespoke HTML: the model writes everything',
        chapter: 'problem',
        body: 'In the code arm the model owns layout, animation, the step buttons and accessibility, in every answer. Haiku’s pages ran to about 3.6k output tokens at the median (characters ÷ 4). Every page then goes to the same headless probe: Chromium, network blocked, pressing Next and trying every control.',
        state: { html: { badge: '3.6k tok (Haiku)', fill: 0.9 }, probe: { status: 'busy' } },
        flows: [
          { path: ['model', 'html'], kind: 'write', label: 'whole page' },
          { path: ['html', 'probe'], kind: 'request', label: 'step and click' },
        ],
        metrics: { tokens: 3.6 },
      },
      {
        title: 'The probe finds broken pages',
        chapter: 'problem',
        body: 'Of 32 bespoke pages, 2 crashed on load (Sonnet, token bucket, both runs), 5 of 76 controls did nothing, and 8 failed WCAG, mostly on contrast. A stronger model judged each page against held-back facts: 47% showed a number or state that disagrees with their own text.',
        state: { html: { status: 'down', badge: '2 crashed, 8 fail WCAG' }, probe: { badge: '5 of 76 controls dead' }, judge: { badge: '47% wrong number' } },
        flows: [
          { path: ['html', 'probe'], kind: 'fail', label: 'crash, dead buttons' },
          { path: ['probe', 'judge'], kind: 'request', label: 'visible text' },
        ],
        metrics: { wcag: 75, controls: '93%', false: 47, tokens: 3.6 },
      },
      {
        title: 'Write a spec in a closed grammar instead',
        chapter: 'technique',
        body: 'In the spec arm the model writes only data: entities, links, flows, per-step state and metrics. A zod grammar and structural checks catch what a source review would miss, such as a request routed through a service the same step shows as down. The check rejected one Haiku scene. Haiku’s scenes were about 1.6k tokens.',
        state: { scene: { badge: '1.6k tok (Haiku)', fill: 0.4 }, check: { status: 'busy', badge: '1 of 32 rejected' } },
        flows: [
          { path: ['model', 'scene', 'check'], kind: 'write', label: 'scene JSON' },
        ],
        metrics: { tokens: 1.6 },
      },
      {
        title: 'The renderer owns what breaks',
        chapter: 'solution',
        body: 'Every page drawn from a valid scene, 31 of 31, loaded, stepped through and passed axe-core’s WCAG 2.2 A/AA rules. All 260 of its controls did something. The fixes live in one renderer, so no answer can break them.',
        state: { check: { status: 'up' }, renderer: { status: 'up', badge: 'layout, steps, a11y' }, probe: { status: 'up', badge: '260 of 260 controls' } },
        flows: [
          { path: ['scene', 'check', 'renderer', 'probe'], kind: 'request' },
          { path: ['probe', 'judge'], kind: 'request', label: 'visible text' },
        ],
        metrics: { wcag: 100, controls: '100%', false: 39, tokens: 1.6 },
      },
      {
        title: 'The numbers are still the model’s',
        chapter: 'tradeoff',
        body: 'The judge found no fact contradicted in either arm: mechanisms were right. But 39% of scene pages still had a wrong number, against 47% for bespoke, because the model still writes metric values by hand. That gap is inside the judge’s own noise: re-judging the same 31 scenes moved the count from 10 to 12.',
        state: { judge: { status: 'busy', badge: '39% vs 47%, noisy' }, scene: { badge: 'metrics hand-written' } },
        flows: [
          { path: ['probe', 'judge'], kind: 'request' },
          { path: ['model', 'scene'], kind: 'fail', label: '90% hit after 2 of 4' },
        ],
        metrics: { wcag: 100, controls: '100%', false: 39, tokens: 1.6 },
      },
      {
        title: 'One scene, many views, nothing re-asked',
        chapter: 'solution',
        body: 'The 31 scenes were drawn four more ways with no model call: isometric, flat 2D, a sequence diagram and charts. All 124 pages loaded, stepped and passed WCAG, with a typical page of 16 to 23 kB by view. A three.js view adds depth with a text summary, since axe-core cannot see a WebGL canvas. Only the charts show a metric across all steps.',
        state: { renderer: { status: 'up', badge: 'no model call' }, views: { status: 'up', badge: '124 of 124 pages pass' } },
        flows: [
          { path: ['renderer', 'views'], kind: 'response', label: '4 HTML views + 3D' },
          { path: ['renderer', 'probe'], kind: 'request', label: 'probe each view' },
        ],
        metrics: { wcag: 100, controls: '100%', false: 39, tokens: 1.6 },
      },
      {
        title: 'Recap: grammar, renderer, probe, judge',
        chapter: 'recap',
        body: 'Let the model write a scene, not code. One renderer per domain makes pages work and pass WCAG, a headless probe proves it on every page, and a stronger model checks the facts. Next the lab will compute metrics from flows and rates, so the renderer does the arithmetic the model gets wrong.',
        state: { check: { status: 'up' }, renderer: { status: 'up' }, probe: { status: 'up' }, judge: { status: 'up' }, views: { status: 'up' } },
        flows: [
          { path: ['brief', 'model', 'scene', 'check', 'renderer', 'views'], kind: 'request' },
          { path: ['renderer', 'probe', 'judge'], kind: 'request' },
        ],
        metrics: { wcag: 100, controls: '100%', false: 39, tokens: 1.6 },
      },
    ],
  },
  sources: [
    { claim: 'Experiment 1: 8 concepts × 2 models × 2 runs × 2 arms = 64 answers; probe is Playwright Chromium with the network blocked, pressing Next and trying every control, plus axe-core WCAG 2.2 A/AA; Opus 5.5 judges against four held-back facts', from: ADR },
    { claim: 'Haiku 5.5 median visible output: 3.6k tokens for code vs 1.6k for a scene (characters ÷ 4); Haiku spec arm 15 of 16 scenes valid (1 schema fail)', from: TRACE },
    { claim: 'Bespoke pages: 2 crashed on load (Sonnet 5.5, token bucket, both runs), 5 of 76 controls did nothing (71/76 = 93% worked), 8 of 32 failed WCAG (24/32 = 75% clean), mostly contrast', from: TRACK },
    { claim: 'Scene pages: 31 of 31 loaded, stepped and passed WCAG 2.2 A/AA; 260 of 260 controls worked', from: TRACK },
    { claim: 'No stated fact contradicted; 47% of bespoke and 39% of scene pages showed a number or state disagreeing with their own text; re-judging the same 31 scenes moved the count from 10 to 12', from: TRACK },
    { claim: 'Example error: a 90% hit rate after 2 hits and 2 misses; the spec arm still writes metric values by hand', from: ADR },
    { claim: 'A structural check caught a request routed through a service the same step showed as down', from: TRACK },
    { claim: 'Experiment 2: 31 scenes × 4 HTML views = 124 pages, all loaded, stepped and WCAG clean, 260/260 controls; three.js view carries a text alternative; only charts show a metric across steps', from: VIEWS },
    { claim: 'Typical page size per view 16–23 kB (isometric 18, flat 16, sequence 22, charts 23); the 3D view’s accessibility handling', from: ADR },
    { claim: 'Next: Experiment 3, metrics computed from flows and rates by the renderer', from: ADR },
  ],
}
