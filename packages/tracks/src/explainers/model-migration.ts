import type { Explainer } from './types'

/**
 * The migration lab's main result: six retiring models and the successors their vendors name, on the same 100 calls,
 * four trials a side. Numbers come from the Model migration Stack's reports on the lab's records
 * (labs/migration-lab/reports) and are summarised in ADR 0041.
 */
export const modelMigrationExplainer: Explainer = {
  trackId: 'model-migration',
  scene: {
    title: 'Is it safe to switch models?',
    summary: 'The recommended check keeps the old model’s answers and runs both models four times. On 100 calls, one pass rate hid 8 lost cases and one run blamed the successor for noise.',
    entities: [
      { id: 'calls', kind: 'page', label: 'Your 100 calls', col: 0, row: 1 },
      { id: 'old', kind: 'model', label: 'Model being retired', col: 2, row: 0 },
      { id: 'new', kind: 'model', label: 'Named successor', col: 2, row: 2 },
      { id: 'kept', kind: 'database', label: 'Kept answers', col: 4, row: 0 },
      { id: 'checks', kind: 'gate', label: 'Typed checks', col: 4, row: 2 },
      { id: 'report', kind: 'page', label: 'Go or no-go report', col: 5, row: 1 },
    ],
    links: [
      { from: 'calls', to: 'old' },
      { from: 'calls', to: 'new' },
      { from: 'old', to: 'kept', label: 'answers' },
      { from: 'kept', to: 'checks' },
      { from: 'new', to: 'checks', label: 'answers' },
      { from: 'checks', to: 'report' },
    ],
    metrics: [
      { key: 'pass', label: 'Trials passed', unit: '%' },
      { key: 'lost', label: 'Lost on every trial' },
    ],
    steps: [
      {
        title: 'A model with a retirement date',
        chapter: 'setup',
        body: 'Six models that their vendors retire between 30 November 2026 and 14 January 2027 each have a named successor. The lab sent both models of each pair the same 100 calls: 40 agent actions to triage in one JSON answer, and 60 requests with one correct tool among 30. Typed checks grade every answer, with no judge model.',
        state: { old: { badge: 'retires on a date' }, checks: { badge: 'no judge model' } },
        flows: [
          { path: ['calls', 'old'], kind: 'request' },
          { path: ['calls', 'new'], kind: 'request' },
        ],
      },
      {
        title: 'The same pass rate, and 8 cases lost',
        chapter: 'problem',
        body: 'Gemini 2.5 Flash passed 79.5% of its trials and its named successor, Gemini 3.5 Flash-Lite, 80.0%. Under that average, 8 cases the old model passed on all four trials failed on all four with the new one, and 7 others were fixed. A team that compared one pass rate would have switched.',
        state: { new: { status: 'busy', badge: '8 lost, 7 fixed' } },
        flows: [
          { path: ['new', 'checks'], kind: 'fail', label: '8 lost' },
          { path: ['checks', 'report'], kind: 'response', label: 'same average' },
        ],
        metrics: { pass: '79.5 to 80.0', lost: 8 },
      },
      {
        title: 'One run blames the wrong model',
        chapter: 'problem',
        body: 'GPT-5 nano passed only some of its four trials on 16 of the 100 cases. One run of it beside one run of GPT-6 Luna showed 5 to 9 cases apparently lost, depending on which two runs were paired. Four trials a side left 2. The other losses were the old model’s own flicker.',
        state: { old: { status: 'half-open', badge: 'unsteady on 16' } },
        flows: [
          { path: ['old', 'kept'], kind: 'fail', label: 'flickers' },
          { path: ['new', 'checks'], kind: 'response' },
        ],
        metrics: { lost: '5 to 9, then 2' },
      },
      {
        title: 'Keep the old answers, run both four times',
        chapter: 'technique',
        body: 'Record the retiring model’s answers while it still gives them, four trials a case, stored as text. Run the successor on the same cases four times. A case counts as lost only when the old model passed every trial and the new one failed every trial. Cases the old model passed only sometimes are named as its noise.',
        state: { kept: { status: 'up', badge: '4 trials a case' }, new: { status: 'busy', badge: '4 trials a case' } },
        flows: [
          { path: ['calls', 'old', 'kept'], kind: 'write', label: 'before the date' },
          { path: ['calls', 'new', 'checks'], kind: 'request' },
          { path: ['kept', 'checks'], kind: 'response' },
        ],
      },
      {
        title: 'Better overall still broke two calls',
        chapter: 'tradeoff',
        body: 'GPT-6 Luna passed 90.8% of trials against GPT-4o mini’s 72.3% and fixed 20 cases. It still lost two on every trial, the same two it lost against GPT-5 nano. Given a file by its id, it searched for the file before acting on it. The report names both cases, and the fix belongs in the tool descriptions.',
        state: { new: { status: 'busy', badge: 'searches first' }, report: { badge: 'no-go, 2 named' } },
        flows: [
          { path: ['new', 'checks'], kind: 'fail', label: 'wrong tool' },
          { path: ['checks', 'report'], kind: 'response', label: 'no-go' },
        ],
        metrics: { pass: '72.3 to 90.8', lost: 2 },
      },
      {
        title: 'The answer’s shape moves too',
        chapter: 'tradeoff',
        body: 'Claude Sonnet 4.5 and Gemini 2.5 Pro wrapped every JSON answer in a code fence, 160 of 160, though the prompt asked for no other text. Sonnet 5.5 sent 142 bare and 18 inside prose; Gemini 3.8 Flash fenced 12. The checks passed either way. A parser written around the fence would break on the better model.',
        state: { kept: { badge: '160 of 160 fenced' }, new: { badge: 'mostly bare JSON' } },
        flows: [
          { path: ['old', 'kept'], kind: 'write', label: 'fenced' },
          { path: ['new', 'checks'], kind: 'response', label: 'bare' },
        ],
      },
      {
        title: 'Three go, three no-go',
        chapter: 'solution',
        body: 'Of the six successors, Gemini 3.8 Flash, GPT-6.1 Terra and Claude Sonnet 5.5 got a go, with nothing lost and 5 to 8 cases fixed. Gemini 3.5 Flash-Lite and GPT-6 Luna, twice, got a no-go. All 4,400 calls cost $8.60 by the provider’s records, little next to a release that breaks.',
        state: { report: { status: 'up', badge: '3 go, 3 no-go' } },
        flows: [
          { path: ['kept', 'checks'], kind: 'response' },
          { path: ['new', 'checks'], kind: 'response' },
          { path: ['checks', 'report'], kind: 'response', label: 'verdict' },
        ],
        metrics: { lost: '0, 0, 0, 2, 2, 8' },
      },
      {
        title: 'Recap: the baseline first, then the verdict',
        chapter: 'recap',
        body: 'Record the old model’s answers before its retirement date, because afterwards they cannot be recorded. Grade with typed checks, several trials a side. Call a case lost only when it fails every trial, read the answer’s shape, cost and speed beside the pass rate, and switch on a go.',
        state: { kept: { status: 'up', badge: 'recorded in time' }, checks: { status: 'up', badge: 'typed checks' }, report: { status: 'up', badge: 'go or no-go' } },
        flows: [
          { path: ['calls', 'old', 'kept'], kind: 'write' },
          { path: ['calls', 'new', 'checks'], kind: 'request' },
          { path: ['kept', 'checks', 'report'], kind: 'response' },
        ],
      },
    ],
  },
  sources: [
    { claim: 'Six retiring models, their retirement dates (30 November 2026 to 14 January 2027) and the successors their vendors name', from: 'docs/research/model-migration.md' },
    { claim: 'The suite: 40 triage actions (one JSON answer, three typed fields) and 60 tool requests (one correct tool among 30), 100 cases, four trials a side', from: 'labs/migration-lab/scripts/build-cases.ts' },
    { claim: 'Gemini 2.5 Flash to 3.5 Flash-Lite: 79.5% and 80.0% of trials passed, 8 cases lost on every trial, 7 fixed, no-go', from: 'labs/migration-lab/reports/gemini-2.5-flash--gemini-3.5-flash-lite.json' },
    { claim: 'GPT-5 nano to GPT-6 Luna: 16 cases unsteady on the old model, 2 lost on every trial, no-go', from: 'labs/migration-lab/reports/gpt-5-nano--gpt-6-luna.json' },
    { claim: 'One run of each model: 5 to 9 cases apparently lost for GPT-5 nano to GPT-6 Luna across the 16 pairings of runs', from: 'labs/migration-lab/reports/single-run.json' },
    { claim: 'GPT-4o mini to GPT-6 Luna: 72.3% to 90.8% of trials passed, 20 fixed, 2 lost on every trial (file_search called in place of doc_summarize and pdf_sign), no-go', from: 'labs/migration-lab/reports/gpt-4o-mini--gpt-6-luna.json' },
    { claim: 'Claude Sonnet 4.5: 160 of 160 JSON answers fenced; Sonnet 5.5: 142 bare, 18 in prose; go with 8 fixed', from: 'labs/migration-lab/reports/claude-sonnet-4.5--claude-sonnet-5.5.json' },
    { claim: 'Gemini 2.5 Pro: 160 of 160 fenced; Gemini 3.8 Flash: 12 fenced; go with 6 fixed', from: 'labs/migration-lab/reports/gemini-2.5-pro--gemini-3.8-flash.json' },
    { claim: 'GPT-5 mini to GPT-6.1 Terra: go with 5 fixed', from: 'labs/migration-lab/reports/gpt-5-mini--gpt-6.1-terra.json' },
    { claim: '4,400 calls, $8.60 by the provider’s records; the recommended check', from: 'docs/decisions/0041-model-migration-recommended-stack.md' },
  ],
}
