import type { Explainer } from './types'

/**
 * How a Signal read works, stepped: a post, the owner's model, the references it may cite, the check in code, and the
 * four calls. The numbers are one recorded read from the public demo (apps/hub/src/signal/recorded.json, the
 * Situational Awareness letter read for the support bot business); a test there fails when a re-recording changes them.
 * Signal is not a track, so this explainer is exported on its own and is not in EXPLAINERS.
 */
export const signalExplainer: Explainer = {
  trackId: 'signal',
  scene: {
    title: 'How a read works',
    summary: 'A post goes in, your own model writes the claims, code checks them against recorded runs, and each claim leaves with a call.',
    entities: [
      { id: 'post', kind: 'page', label: 'The post', col: 0, row: 1 },
      { id: 'refs', kind: 'store', label: 'Recorded runs', col: 1, row: 3 },
      { id: 'model', kind: 'model', label: 'Your model', col: 2, row: 1 },
      { id: 'check', kind: 'gate', label: 'The check', col: 3, row: 2 },
      { id: 'decide', kind: 'service', label: 'Decide', col: 5, row: 0 },
      { id: 'test', kind: 'worker', label: 'Test', col: 5, row: 1 },
      { id: 'watch', kind: 'queue', label: 'Watch', col: 5, row: 2 },
      { id: 'ignore', kind: 'origin', label: 'Ignore', col: 5, row: 3 },
    ],
    links: [
      { from: 'post', to: 'model' },
      { from: 'refs', to: 'model', label: 'references' },
      { from: 'model', to: 'check', label: 'claims' },
      { from: 'check', to: 'decide' },
      { from: 'check', to: 'test' },
      { from: 'check', to: 'watch' },
      { from: 'check', to: 'ignore' },
    ],
    metrics: [
      { key: 'refs', label: 'References it may cite' },
      { key: 'refused', label: 'Refused by the check' },
      { key: 'time', label: 'Time so far', unit: 's' },
    ],
    steps: [
      {
        title: 'A post lands, and a business has to react',
        chapter: 'setup',
        body: 'Seventeen public sources about one investor letter, the posts and the reports and studies beside them, 696 words as the lab summarised them. The business is a support bot for a live store. The question is what, if anything, it should change.',
        state: { post: { badge: '696 words' } },
        flows: [{ path: ['post', 'model'], kind: 'request', label: 'the source' }],
      },
      {
        title: 'The model may cite recorded runs and nothing else',
        chapter: 'technique',
        body: 'Before the model reads a word, code gathers what a verdict may rest on: the claims ledger, the lab’s recorded numbers and its reads of other trends. In your own instance your suites and re-runs join them. This read had 47 references.',
        state: { refs: { badge: '47 references' } },
        flows: [{ path: ['refs', 'model'], kind: 'request', label: 'numbered' }],
        metrics: { refs: 39 },
      },
      {
        title: 'The first reply fails the check',
        chapter: 'problem',
        body: 'The model writes eight claims. Code then checks them. One claim cites a reference that does not exist, and one number in the reply appears in no source and no cited reference. Two problems, so nothing is shown.',
        state: { model: { status: 'busy' }, check: { status: 'closed', badge: '2 refused' } },
        flows: [{ path: ['model', 'check'], kind: 'fail', label: 'first reply' }],
        metrics: { refs: 47, refused: 2 },
      },
      {
        title: 'The model gets the list and tries once more',
        chapter: 'solution',
        body: 'The two problems go back to the model with its own reply. The second reply passes: every settled verdict cites a reference, and every number was found where the rules say. A read that fails twice is withheld.',
        state: { check: { status: 'open', badge: 'passed' } },
        flows: [{ path: ['model', 'check'], kind: 'request', label: 'second reply' }],
        metrics: { refs: 47, refused: 0, time: 30 },
      },
      {
        title: 'Every claim leaves with a call',
        chapter: 'solution',
        body: 'Four claims are answered by recorded runs, so each is a default to decide. Two can be settled on the store’s own tasks this week. One can only be watched. One changes nothing a support bot would build, and is ignored.',
        state: { decide: { badge: '4' }, test: { badge: '2' }, watch: { badge: '1' }, ignore: { badge: '1' } },
        flows: [
          { path: ['check', 'decide'], kind: 'response' },
          { path: ['check', 'test'], kind: 'response' },
          { path: ['check', 'watch'], kind: 'response' },
          { path: ['check', 'ignore'], kind: 'response' },
        ],
        metrics: { refs: 47, refused: 0, time: 30 },
      },
      {
        title: 'What the check cannot see',
        chapter: 'tradeoff',
        body: 'Code can check that a verdict cites a run and that a number has a source. It cannot check judgment: which call a claim deserves is still the model’s view, shown with its reason so you can disagree. The same post got different calls for a different business.',
        state: { check: { badge: 'citations and numbers' } },
        flows: [{ path: ['model', 'check'], kind: 'request' }],
        metrics: { refs: 47, refused: 0, time: 30 },
      },
    ],
  },
  sources: [
    { claim: 'Seventeen sources, 696 words; 47 references; eight claims; two problems in the first reply; passed on the second; 30 seconds', from: 'apps/hub/src/signal/recorded.json' },
    { claim: 'Calls for the support bot business: decide 4, test 2, watch 1, ignore 1', from: 'apps/hub/src/signal/recorded.json' },
    { claim: 'What a verdict may cite: the claims ledger and the lab’s reads', from: 'packages/tracks/src/claims.ts' },
    { claim: 'The posts the read cites and how each is summarised', from: 'packages/tracks/src/signals.ts' },
  ],
}
