import type { Explainer } from './types'

const ADR = 'docs/decisions/0003-browser-use-recommended-stack.md'
const TRACK = 'packages/tracks/src/browser-use.ts'
const TRACES = 'labs/browser-use-lab/src/traces/index.ts'

export const browserUseExplainer: Explainer = {
  trackId: 'browser-use',
  scene: {
    title: 'Ask the site first, then replay',
    summary: 'The same cart task costs far fewer calls and tokens when the agent reads refs or calls site tools, and none at all once the path is learned and replayed.',
    entities: [
      { id: 'user', kind: 'user', label: 'User', col: 0, row: 1 },
      { id: 'agent', kind: 'agent', label: 'Agent loop', col: 1, row: 1 },
      { id: 'model', kind: 'model', label: 'Claude', col: 1, row: 0 },
      { id: 'executor', kind: 'sandbox', label: 'Executor (container)', col: 2, row: 1 },
      { id: 'paths', kind: 'cache', label: 'Learned paths', col: 2, row: 3 },
      { id: 'webmcp', kind: 'tool', label: 'WebMCP site tools', col: 3, row: 0 },
      { id: 'refs', kind: 'tool', label: 'Accessibility refs', col: 3, row: 1 },
      { id: 'pixels', kind: 'tool', label: 'Screenshots + clicks', col: 3, row: 2 },
      { id: 'shop', kind: 'browser', label: 'Shop page', col: 5, row: 1 },
    ],
    links: [
      { from: 'user', to: 'agent' },
      { from: 'agent', to: 'model' },
      { from: 'agent', to: 'executor', label: 'tool calls' },
      { from: 'executor', to: 'webmcp' },
      { from: 'executor', to: 'refs' },
      { from: 'executor', to: 'pixels' },
      { from: 'webmcp', to: 'shop' },
      { from: 'refs', to: 'shop' },
      { from: 'pixels', to: 'shop' },
      { from: 'executor', to: 'paths', label: 'cache / replay' },
    ],
    metrics: [
      { key: 'calls', label: 'Tool calls', unit: 'calls' },
      { key: 'tokens', label: 'Model tokens', unit: 'tok' },
      { key: 'time', label: 'Wall time', unit: 's' },
    ],
    steps: [
      {
        title: 'One task on a simulated shop',
        chapter: 'setup',
        body: 'The task: add the cheapest blue T-shirt in size M to the cart. Claude runs the agent loop. A sandboxed executor runs every call and mirrors Anthropic’s browser toolset (browser_toolset_20260801, 27 member tools). Capability is not the issue: agents beat the human baseline on OSWorld-Verified. Cost and trust are.',
        state: { executor: { badge: 'browser_toolset_20260801' }, model: { status: 'busy' } },
        flows: [
          { path: ['user', 'agent'], kind: 'request', label: 'cheapest blue tee, M' },
          { path: ['agent', 'model'], kind: 'request' },
        ],
        metrics: { calls: 0, tokens: 0 },
      },
      {
        title: 'Pixels: screenshots are heavy and brittle',
        chapter: 'problem',
        body: 'Screenshot in, coordinate click out. In a single live run Claude used 7 calls and about 2.8k tokens. It worked, but in the scripted run on a shuffled layout, the pixel plan clicked the old coordinates and bought the wrong shirt, with no error.',
        state: { pixels: { status: 'busy', badge: '~2.8k tok', fill: 1 }, shop: { badge: 'layout shuffled' } },
        flows: [
          { path: ['agent', 'executor', 'pixels', 'shop'], kind: 'request', label: 'click (140, 490)' },
          { path: ['shop', 'pixels'], kind: 'fail', label: 'wrong shirt, no error' },
        ],
        metrics: { calls: 7, tokens: 2800 },
      },
      {
        title: 'Refs: read the accessibility tree',
        chapter: 'technique',
        body: 'read_page returns the accessibility tree. The agent clicks by ref, such as the "Add to cart" button, not by position, so a moved button is still found. Live: 6 calls and about 0.66k tokens, roughly a quarter of the pixel run.',
        state: { refs: { status: 'busy', badge: '~0.66k tok', fill: 0.24 }, pixels: { badge: '~2.8k tok', fill: 1 } },
        flows: [
          { path: ['agent', 'executor', 'refs', 'shop'], kind: 'request', label: 'click @button' },
          { path: ['shop', 'refs', 'executor'], kind: 'response', label: 'tree snapshot' },
        ],
        metrics: { calls: 6, tokens: 660 },
      },
      {
        title: 'WebMCP: ask the site’s own tools',
        chapter: 'solution',
        body: 'When the page declares tools, the agent skips the UI. It calls searchProducts, then addToCart for the Heavy Tee in M. Live: 3 calls and about 0.18k tokens. WebMCP is still a W3C community draft with Chrome origin trials, so few sites offer it yet.',
        state: { webmcp: { status: 'up', badge: '~0.18k tok', fill: 0.06 }, refs: { badge: '~0.66k tok', fill: 0.24 }, pixels: { badge: '~2.8k tok', fill: 1 } },
        flows: [
          { path: ['agent', 'executor', 'webmcp', 'shop'], kind: 'request', label: 'searchProducts' },
          { path: ['shop', 'webmcp', 'executor', 'agent'], kind: 'response', label: 't-04, $21' },
        ],
        metrics: { calls: 3, tokens: 180 },
      },
      {
        title: 'But only pixels can read a canvas',
        chapter: 'tradeoff',
        body: 'Second task: read the chest width for size L from a size chart drawn on a canvas. Refs find nothing in the tree or page text. The site’s tools return sizes, not measurements. Only the screenshot reads it, in 2 calls. So the order is WebMCP first, then refs, then pixels as the fallback.',
        state: { webmcp: { status: 'closed', badge: 'no measurements tool' }, refs: { status: 'closed', badge: 'canvas: no text' }, pixels: { status: 'up', badge: 'reads the chart' } },
        flows: [
          { path: ['executor', 'refs', 'shop'], kind: 'fail', label: 'not in tree' },
          { path: ['agent', 'executor', 'pixels', 'shop'], kind: 'request', label: 'screenshot' },
          { path: ['shop', 'pixels', 'executor', 'agent'], kind: 'response', label: 'L: 56 cm' },
        ],
        metrics: { calls: 2 },
      },
      {
        title: 'Pay the model once',
        chapter: 'solution',
        body: 'Run 1 reasons through the task and caches each action as a stable selector: a test id first, then role and accessible name. In a single live run, learning took 7 calls and 23.1 seconds.',
        state: { model: { status: 'busy' }, paths: { status: 'busy', badge: 'caching selectors', fill: 0.5 } },
        flows: [
          { path: ['user', 'agent', 'executor', 'refs', 'shop'], kind: 'request', label: 'run 1' },
          { path: ['executor', 'paths'], kind: 'write', label: 'test ids' },
        ],
        metrics: { calls: 7, time: 23.1 },
      },
      {
        title: 'Replay as code, self-heal when it breaks',
        chapter: 'tradeoff',
        body: 'Replay ran the cached path with 0 model calls in 17 ms, about three orders of magnitude faster, with no model tokens. A moved button still hits by test id. In the scripted run, a renamed button cost a 3-call self-heal, then replay was back to 0.',
        state: { model: { status: 'down', badge: 'not called' }, paths: { status: 'up', badge: 'replay hit', fill: 1 } },
        flows: [
          { path: ['paths', 'executor', 'refs', 'shop'], kind: 'request', label: 'replay' },
          { path: ['agent', 'model'], kind: 'fail', label: 'only on a miss' },
        ],
        metrics: { calls: 0, tokens: 0, time: 0.017 },
      },
      {
        title: 'Recap: cooperative first, learn the path',
        chapter: 'recap',
        body: 'Ask the site’s tools first, act by refs next, and fall back to pixels for canvas. Cache what works and replay it as code. All of it runs in a container with a domain allowlist and an approval gate, because model behavior cannot be the only safety layer.',
        state: { webmcp: { status: 'up', badge: '1st' }, refs: { status: 'up', badge: '2nd' }, pixels: { status: 'up', badge: 'fallback' }, paths: { status: 'up', badge: 'replay' }, executor: { badge: 'allowlist + approval gate' } },
        flows: [
          { path: ['agent', 'executor', 'webmcp', 'shop'], kind: 'request', label: 'ask first' },
          { path: ['paths', 'executor'], kind: 'request', label: 'replay' },
        ],
        metrics: { calls: 0, tokens: 0, time: 0.017 },
      },
    ],
  },
  sources: [
    { claim: 'Cart task: add the cheapest blue T-shirt in size M; chart task: chest width for size L', from: TRACES },
    { claim: 'Executor mirrors browser_toolset_20260801; tokens = chars/4; live means a single Claude run (n = 1)', from: ADR },
    { claim: 'browser_toolset_20260801 has 27 member tools; refs from read_page/find or viewport coordinates', from: TRACK },
    { claim: 'Agents passed the human baseline on OSWorld-Verified (Claude Fable 5 86.0% vs 72.4%); cost and trust now separate agents', from: TRACK },
    { claim: 'Live perception: pixels 7 calls ~2.8k tok, refs 6 calls ~0.66k, WebMCP 3 calls ~0.18k; all succeeded', from: ADR },
    { claim: 'Scripted shuffled layout: the pixel plan buys the wrong shirt with no error; only pixels read the canvas chart', from: ADR },
    { claim: 'Pixel cart trace clicks coordinate (140, 490); WebMCP trace calls searchProducts then addToCart for t-04 (Heavy Tee, $21); pixel chart trace takes 2 calls and answers 56 cm; refs and WebMCP cannot read the canvas chart', from: TRACES },
    { claim: 'Shuffled layout: pixels silently buys the wrong tee; refs and WebMCP still succeed', from: 'labs/browser-use-lab/src/traces/traces.test.ts' },
    { claim: 'WebMCP is a W3C WebML Community Group draft with Chrome 149 and Edge origin trials', from: 'docs/research/browser-use.md' },
    { claim: 'Run 1 caches each action as a stable selector: test id, then role + accessible name', from: 'labs/browser-use-lab/src/sections/Replay.tsx' },
    { claim: 'Live learn 7 calls, 23.1 s; replay 0 calls, 17 ms; about three orders of magnitude cheaper in time, no model tokens; moved button still hits; renamed button costs a 3-call self-heal', from: ADR },
    { claim: 'Pick: WebMCP first, then refs, then pixels; container, domain allowlist, approval gate; model behavior cannot be the only layer', from: ADR },
  ],
}
