import type { Explainer } from './types'

const ADR = 'docs/decisions/0002-generative-ui-recommended-stack.md'
const RESEARCH = 'docs/research/generative-ui.md'
const TRACK = 'packages/tracks/src/generative-ui.ts'

export const generativeUiExplainer: Explainer = {
  trackId: 'generative-ui',
  scene: {
    title: 'Tokens are latency in generative UI',
    summary: 'The model composes a screen from your catalog. The wire format it writes is paid on every screen, so the leanest format paints first.',
    entities: [
      { id: 'user', kind: 'user', label: 'User', col: 0, row: 1 },
      { id: 'app', kind: 'client', label: 'React app', col: 1, row: 1 },
      { id: 'catalog', kind: 'store', label: 'zod catalog', col: 2, row: 2 },
      { id: 'model', kind: 'model', label: 'Claude', col: 3, row: 1 },
      { id: 'openui', kind: 'service', label: 'OpenUI Lang', col: 4, row: 0 },
      { id: 'jsonrender', kind: 'service', label: 'json-render', col: 4, row: 1 },
      { id: 'a2ui', kind: 'service', label: 'A2UI', col: 4, row: 2 },
      { id: 'sandbox', kind: 'sandbox', label: 'Sandboxed iframe', col: 4, row: 3 },
      { id: 'screen', kind: 'page', label: 'Rendered screen', col: 5, row: 1 },
    ],
    links: [
      { from: 'user', to: 'app' },
      { from: 'app', to: 'model', label: 'brief' },
      { from: 'catalog', to: 'app', label: 'registry' },
      { from: 'catalog', to: 'model', label: 'prompt' },
      { from: 'model', to: 'openui' },
      { from: 'model', to: 'jsonrender' },
      { from: 'model', to: 'a2ui' },
      { from: 'model', to: 'sandbox', label: 'open-ended HTML' },
      { from: 'openui', to: 'screen' },
      { from: 'jsonrender', to: 'screen' },
      { from: 'a2ui', to: 'screen' },
      { from: 'sandbox', to: 'screen' },
      { from: 'screen', to: 'user' },
    ],
    metrics: [
      { key: 'arena', label: 'Arena tokens per screen', unit: 'tok' },
      { key: 'vendor', label: 'Vendor output tokens', unit: 'tok' },
      { key: 'system', label: 'Vendor system prompt', unit: 'tok' },
      { key: 'validity', label: 'Vendor structural validity', unit: '%' },
    ],
    steps: [
      {
        title: 'One screen, three declarative formats',
        chapter: 'setup',
        body: 'The user asks for a screen. Claude composes it from a zod catalog, the components the app allows. The catalog writes the system prompt and types the renderer. The Format Arena streams the same brief in OpenUI Lang, json-render and A2UI, side by side, at the same token rate.',
        state: { catalog: { badge: 'single source of truth' }, model: { status: 'busy' } },
        flows: [
          { path: ['user', 'app', 'model'], kind: 'request', label: 'screen brief' },
          { path: ['catalog', 'model'], kind: 'write', label: 'system prompt' },
        ],
      },
      {
        title: 'Format syntax is paid on every screen',
        chapter: 'problem',
        body: 'At a fixed model speed, a format with half the tokens renders in half the time. A2UI is the heaviest here: about 807 tokens for the arena screen (tokens are chars divided by 4). The vendor benchmark puts it at 2,823 output tokens per screen and a 12,610 token system prompt.',
        state: { a2ui: { status: 'busy', badge: '~807 tok', fill: 1 }, model: { status: 'busy' } },
        flows: [{ path: ['model', 'a2ui', 'screen'], kind: 'response', label: 'JSON messages' }],
        metrics: { arena: 807, vendor: 2823, system: 12610, validity: 95.6 },
      },
      {
        title: 'json-render: lighter, but less often valid',
        chapter: 'technique',
        body: 'json-render streams JSONL patches over the catalog: about 431 tokens in the arena. A line applies only after its newline arrives. In the vendor benchmark it used the most output tokens, 3,258 per screen, and was structurally valid 82.8% of the time.',
        state: { jsonrender: { status: 'busy', badge: '~431 tok', fill: 0.53 }, a2ui: { badge: '~807 tok', fill: 1 } },
        flows: [{ path: ['model', 'jsonrender', 'screen'], kind: 'response', label: 'JSONL patches' }],
        metrics: { arena: 431, vendor: 3258, system: 7651, validity: 82.8 },
      },
      {
        title: 'OpenUI Lang: fewest tokens, earliest paint',
        chapter: 'solution',
        body: 'OpenUI Lang is a line DSL with positional arguments and forward references, so it paints earliest. It used about 253 tokens in the arena. Live Claude output kept the same order: about 349 to 451 tokens for OpenUI Lang, 465 for json-render, 1,114 for A2UI.',
        state: { openui: { status: 'up', badge: '~253 tok', fill: 0.31 }, jsonrender: { badge: '~431 tok', fill: 0.53 }, a2ui: { badge: '~807 tok', fill: 1 }, screen: { status: 'up', badge: 'painted first' } },
        flows: [
          { path: ['model', 'openui', 'screen'], kind: 'response', label: 'line DSL' },
          { path: ['screen', 'user'], kind: 'response' },
        ],
        metrics: { arena: 253, vendor: 1362, system: 5031, validity: 96.9 },
      },
      {
        title: 'The big numbers come from the vendor',
        chapter: 'tradeoff',
        body: 'The 1,362 vs 3,258 token figures are vendor-reported: Thesys makes OpenUI, and ran 46 screens on 6 models. The arena confirms the direction on one screen, not at scale. So the pick is OpenUI Lang first, json-render as the alternate when a spec must also render to email or PDF, both behind a format adapter. Confidence: medium.',
        state: { openui: { status: 'up', badge: 'primary' }, jsonrender: { status: 'up', badge: 'alternate' }, a2ui: { status: 'closed', badge: 'not picked' } },
        flows: [
          { path: ['model', 'openui', 'screen'], kind: 'response', label: 'primary' },
          { path: ['model', 'jsonrender', 'screen'], kind: 'response', label: 'email or PDF' },
        ],
        metrics: { arena: 253, vendor: 1362, system: 5031, validity: 96.9 },
      },
      {
        title: 'Bespoke widgets go in a sandbox',
        chapter: 'tradeoff',
        body: 'Some answers need a widget no catalog has. Open-ended HTML is reported at 5 to 10 times the tokens of a declarative spec, off-brand, with high run-to-run variance. It runs in a sandboxed iframe: strict CSP, no same-origin, postMessage only. That is the same contract as MCP Apps.',
        state: { sandbox: { status: 'busy', badge: '5-10x tokens (reported)', fill: 1 }, openui: { badge: 'default path' } },
        flows: [
          { path: ['model', 'sandbox', 'screen'], kind: 'response', label: 'escape hatch' },
          { path: ['screen', 'user'], kind: 'response' },
        ],
      },
      {
        title: 'Recap: own the catalog, swap the format',
        chapter: 'recap',
        body: 'React 19 renders, a zod catalog defines what the model may use, and OpenUI Lang carries the spec because fewer tokens means a faster screen. The catalog is the lasting asset. Wire formats stay swappable behind an adapter, and the sandbox handles the rest.',
        state: { catalog: { status: 'up', badge: 'core asset' }, openui: { status: 'up', badge: '~253 tok' }, sandbox: { badge: 'escape hatch' }, screen: { status: 'up' } },
        flows: [
          { path: ['user', 'app', 'model', 'openui', 'screen', 'user'], kind: 'request', label: 'screen in one pass' },
          { path: ['catalog', 'app'], kind: 'write', label: 'registry' },
        ],
        metrics: { arena: 253, vendor: 1362, system: 5031, validity: 96.9 },
      },
    ],
  },
  sources: [
    { claim: 'Arena screen, tokens = chars/4: OpenUI Lang ~253, json-render ~431, A2UI ~807', from: RESEARCH },
    { claim: 'Live Claude output kept the same order: ~349-451 (OpenUI Lang), ~465 (json-render), ~1,114 (A2UI)', from: RESEARCH },
    { claim: 'Vendor benchmark output tokens per screen: OpenUI Lang 1,362, A2UI 2,823, json-render 3,258; system prompt 5,031 / 12,610 / 7,651; structural validity 96.9% / 95.6% / 82.8%', from: TRACK },
    { claim: 'Vendor benchmark is 46 screens x 6 models, published by Thesys (maker of OpenUI); the arena checks the direction on one screen, not at scale', from: TRACK },
    { claim: 'At a fixed model speed, half the tokens renders in half the time; the arena streams all formats at the same token rate', from: 'labs/genui-lab/src/sections/Arena.tsx' },
    { claim: 'OpenUI Lang is a line DSL with positional args and forward references and paints earliest', from: TRACK },
    { claim: 'json-render applies a line only after its newline arrives', from: RESEARCH },
    { claim: 'Open-ended HTML reported at 5-10x the tokens of a declarative spec, off-brand, high run-to-run variance', from: TRACK },
    { claim: 'Pick: React 19, zod catalog as single source of truth, OpenUI Lang primary and json-render alternate behind a format adapter (medium), sandboxed iframe with CSP, no same-origin, postMessage, MCP Apps-compatible', from: ADR },
    { claim: 'json-render is the alternate when one spec must also render to email or PDF', from: TRACK },
  ],
}
