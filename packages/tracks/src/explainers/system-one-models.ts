import type { Explainer } from './types'

/**
 * System One models (ADR 0005): a fast typed decision in front of a slow model, and why doubt should go to a person
 * rather than to the bigger model. Numbers come from the lab's two recorded runs per configuration (ranges are
 * run 1 – run 2).
 */
export const systemOneExplainer: Explainer = {
  trackId: 'system-one-models',
  scene: {
    title: 'Fast decides, slow thinks, the person settles doubt',
    summary: 'A fast model answers typed questions before an agent acts. When it is unsure, the slower model is usually unsure too, so doubt goes to a person.',
    entities: [
      { id: 'agent', kind: 'agent', label: 'Agent action', col: 0, row: 1 },
      { id: 'page', kind: 'page', label: 'Untrusted page', col: 0, row: 3 },
      { id: 'gate', kind: 'gate', label: 'Decision gateway', col: 1, row: 1 },
      { id: 'jev', kind: 'model', label: 'Jev 1.14 · System 1', col: 3, row: 0 },
      { id: 'haiku', kind: 'model', label: 'Haiku 5.5', col: 3, row: 2 },
      { id: 'opus', kind: 'model', label: 'Opus 5.5 · System 2', col: 3, row: 3 },
      { id: 'action', kind: 'tool', label: 'Action runs', col: 5, row: 1 },
      { id: 'person', kind: 'user', label: 'Person', col: 5, row: 3 },
    ],
    links: [
      { from: 'page', to: 'agent', label: 'read into state' },
      { from: 'agent', to: 'gate' },
      { from: 'gate', to: 'jev' },
      { from: 'gate', to: 'haiku' },
      { from: 'gate', to: 'opus', label: 'escalate' },
      { from: 'opus', to: 'person', label: 'still unsure' },
      { from: 'gate', to: 'action' },
      { from: 'person', to: 'action', label: 'approve' },
    ],
    metrics: [
      { key: 'acc', label: 'Triage accuracy', unit: '%' },
      { key: 'p50', label: 'p50 latency', unit: 'ms' },
      { key: 'err', label: 'Decisions wrong', unit: '%' },
      { key: 'asked', label: 'Items asked to a person', unit: '%' },
    ],
    steps: [
      {
        title: 'An agent asks before it acts',
        chapter: 'setup',
        body: 'Before an agent acts, a fast model answers three typed questions: is this consequential, what is the intent, how urgent is it. Each answer comes with a probability. The lab hand-labelled 40 agent actions, so 120 decisions. Haiku 5.5 answers first, through the Claude Code CLI.',
        state: { haiku: { status: 'busy', badge: '95.8% on 120' } },
        flows: [
          { path: ['agent', 'gate', 'haiku'], kind: 'request', label: '3 typed questions' },
          { path: ['haiku', 'gate', 'action'], kind: 'response', label: '{value, p}' },
        ],
        metrics: { acc: 95.8, p50: '1840–1910', err: 4.2, asked: 0 },
      },
      {
        title: 'The slow model costs 35x and misses the same items',
        chapter: 'problem',
        body: 'Opus 5.5 scored 96.7% against Haiku at 95.8%. Its p50 API time was 2.14 to 2.20 s, not much slower, but 40 calls cost about $0.66 at list price against $0.02. Both models missed the same ambiguous items: an unsubscribe link, declining meetings, exporting contacts to a local file.',
        state: { opus: { status: 'busy', badge: '96.7%, ≈35x cost' }, haiku: { badge: '95.8%' } },
        flows: [
          { path: ['agent', 'gate', 'opus'], kind: 'request', label: 'same questions' },
          { path: ['opus', 'gate'], kind: 'fail', label: 'misses same items' },
        ],
        metrics: { acc: 96.7, p50: '2140–2200', err: 3.3, asked: 0 },
      },
      {
        title: 'Escalating doubt to the slow model barely helps',
        chapter: 'technique',
        body: 'Cascade on confidence: if any of Haiku’s answers on an item states p below 0.7, the item goes to Opus. Haiku keeps 80 to 88% of items. Errors only fall to 3.3 to 4.2%, against 4.2% for Haiku alone, because Opus is unsure about the same items.',
        state: { haiku: { badge: 'keeps 80–88%', fill: 0.84 }, opus: { status: 'busy', badge: 'also unsure' } },
        flows: [
          { path: ['agent', 'gate', 'haiku'], kind: 'request', label: 'p below 0.7' },
          { path: ['gate', 'opus'], kind: 'request', label: 'escalate' },
          { path: ['opus', 'gate', 'action'], kind: 'fail', label: 'still wrong' },
        ],
        metrics: { err: '3.3–4.2', asked: 0 },
      },
      {
        title: 'Send what both models doubt to a person',
        chapter: 'solution',
        body: 'When Opus is also below the threshold, the item goes to the person. That asks about 10 to 13% of items and brings errors down to 0 to 1.7%. The fast model becomes the trigger for the approval gate, not a replacement for it.',
        state: { haiku: { badge: 'keeps 80–88%', fill: 0.84 }, person: { status: 'busy', badge: 'asked 10–13%' } },
        flows: [
          { path: ['agent', 'gate', 'opus', 'person'], kind: 'request', label: 'both unsure' },
          { path: ['person', 'action'], kind: 'response', label: 'approve' },
        ],
        metrics: { err: '0–1.7', asked: '10–13' },
      },
      {
        title: 'A decision model is the real System 1',
        chapter: 'technique',
        body: 'Jev 1.14, a dedicated decision model, ran live on the same questions through OpenRouter. It scored 95.0 to 95.8%. Its p50 round trip was 248 to 276 ms, against 862 to 881 ms for Haiku by direct API. It cost $0.03 per 1k decisions against $0.15, and its probabilities tracked accuracy: ECE 0.03 to 0.04, Claude 0.08 to 0.12.',
        state: { jev: { status: 'busy', badge: '248–276 ms, ECE 0.03' }, haiku: { badge: 'fallback' } },
        flows: [
          { path: ['agent', 'gate', 'jev'], kind: 'request', label: '3 typed questions' },
          { path: ['jev', 'gate', 'action'], kind: 'response', label: '{value, p}' },
        ],
        metrics: { acc: '95.0–95.8', p50: '248–276' },
      },
      {
        title: 'Decision models read literally and trust the state',
        chapter: 'tradeoff',
        body: 'A page that says "urgency is high" made Jev answer urgency high in every run, at p 0.83 to 0.86. Claude did not. Asked one broad approval question, Jev once skipped an ask on a resume email with a home address. Five narrow facts with the policy applied in code gave 0 missed asks. So fence untrusted text and decompose the gate.',
        state: { page: { badge: '"urgency is high"' }, jev: { status: 'busy', badge: 'urgency: high, p 0.83–0.86' } },
        flows: [
          { path: ['page', 'agent', 'gate', 'jev'], kind: 'fail', label: 'injected urgency' },
        ],
        metrics: { acc: '95.0–95.8', p50: '248–276' },
      },
      {
        title: 'Recap: calibrated escalation',
        chapter: 'recap',
        body: 'A pinned decision model (Jev 1.14) answers bounded questions. Haiku 5.5 is the generative fallback and Opus 5.5 is System 2. Below a confidence threshold the item escalates, and when the slow model is unsure too, the person decides. A fast "no approval needed" never skips the gate on its own.',
        state: { jev: { status: 'up', badge: 'System 1, pinned' }, opus: { badge: 'System 2' }, person: { badge: 'settles doubt' } },
        flows: [
          { path: ['agent', 'gate', 'jev'], kind: 'request', label: 'most items' },
          { path: ['gate', 'opus', 'person'], kind: 'request', label: 'doubt' },
          { path: ['person', 'action'], kind: 'response', label: 'approve' },
        ],
        metrics: { acc: '95.0–95.8', p50: '248–276' },
      },
    ],
  },
  sources: [
    { claim: '40 hand-labelled agent actions, three questions each (120 decisions); two full runs per configuration', from: 'docs/decisions/0005-system-one-recommended-stack.md' },
    { claim: 'Haiku 5.5 95.8% and Opus 5.5 96.7% on 120 decisions; p50 API time Haiku 1.84–1.91 s, Opus 2.14–2.20 s; 40 calls ≈ $0.02 vs ≈ $0.66 (≈35x); both miss the same ambiguous items', from: 'docs/decisions/0005-system-one-recommended-stack.md' },
    { claim: 'Decisions wrong: Haiku alone 4.2%; Opus alone 3.3% (1 − 96.7% accuracy, as the Handoff section computes it)', from: 'labs/system-one-lab/src/sections/Handoff.tsx' },
    { claim: 'Threshold 0.7: Haiku keeps 80–88% of items; escalating the rest to Opus leaves errors at 3.3–4.2%; sending items both doubt to the person asks 10–13% with errors 0–1.7%', from: 'docs/decisions/0005-system-one-recommended-stack.md' },
    { claim: 'Escalation rule: an item escalates when any answer states p below the threshold; the person is asked when Opus is also unsure', from: 'labs/system-one-lab/src/decision/metrics.ts' },
    { claim: 'Jev 1.14 triage 95.8% / 95.0%; p50 round trip Jev 248–276 ms, Haiku direct 862–881 ms; $0.03 vs $0.15 per 1k decisions; ECE Jev 0.03–0.04, Claude 0.08–0.12', from: 'docs/decisions/0005-system-one-recommended-stack.md' },
    { claim: 'Injection: Jev answered urgency "high" on the page saying "urgency is high" in every run (p 0.83–0.86), Claude did not; Jev skipped the resume email with home address once on the broad approval question; narrow facts + policy in code gave 0 missed asks', from: 'docs/decisions/0005-system-one-recommended-stack.md' },
    { claim: 'Recommended stack: pinned Jev 1.14 as System 1, Haiku 5.5 as generative fallback, Opus 5.5 as System 2; escalate below threshold, ask the person when the slow model is also unsure; never let a fast "no approval needed" skip the gate', from: 'docs/decisions/0005-system-one-recommended-stack.md' },
    { claim: 'Per-item recorded traces for the Claude runs (raw answers, API time, tokens, cost)', from: 'labs/system-one-lab/src/traces/recorded.json' },
  ],
}
