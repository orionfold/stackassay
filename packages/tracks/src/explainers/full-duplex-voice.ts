import type { Explainer } from './types'

/**
 * Experiment 3 of the voice lab (talker and thinker), told through one recorded run: "a table for four", then
 * "make that six" 0.6 s into the first tool. Aggregate numbers are medians over the trace's 24 runs per setup
 * (silence) or its 18 changed runs per setup (stale actions, time to finish).
 */
export const voiceExplainer: Explainer = {
  trackId: 'full-duplex-voice',
  scene: {
    title: 'Change of mind mid-task',
    summary: 'Why a voice agent needs cancellable tool calls and a fast talker over a slow thinker: waiting for the turn books the wrong table, and silence fills the gap.',
    entities: [
      { id: 'user', kind: 'user', label: 'Caller', col: 0, row: 1 },
      { id: 'tab', kind: 'browser', label: 'Browser tab', col: 1, row: 1 },
      { id: 'events', kind: 'queue', label: 'Event stream', col: 2, row: 1 },
      { id: 'talker', kind: 'agent', label: 'Talker', col: 3, row: 0 },
      { id: 'thinker', kind: 'model', label: 'Thinker: Haiku 5.5', col: 3, row: 2 },
      { id: 'search', kind: 'tool', label: 'search_restaurants', col: 5, row: 1 },
      { id: 'book', kind: 'tool', label: 'book_table', col: 5, row: 2 },
    ],
    links: [
      { from: 'user', to: 'tab', label: 'speech' },
      { from: 'tab', to: 'events' },
      { from: 'events', to: 'talker' },
      { from: 'events', to: 'thinker' },
      { from: 'talker', to: 'tab', label: 'voice' },
      { from: 'thinker', to: 'search' },
      { from: 'thinker', to: 'book' },
    ],
    metrics: [
      { key: 'stale', label: 'Stale actions (of 18 runs)' },
      { key: 'silence', label: 'Silence before first words', unit: 's' },
      { key: 'finish', label: 'Time to finish (median)', unit: 's' },
    ],
    steps: [
      {
        title: 'A spoken task that needs tools',
        chapter: 'setup',
        body: 'The caller asks for an Italian table for four at 7 tonight. The thinker, Claude Haiku 5.5, starts search_restaurants, a mock tool that takes 2.5 s. The lab ran 8 such tasks, 6 of them with a change of mind 0.6 s into the first tool, in 4 setups, 3 runs each.',
        state: { thinker: { status: 'busy', badge: 'party of 4' }, search: { status: 'busy', badge: 'running: 4 people' } },
        flows: [
          { path: ['user', 'tab', 'events', 'thinker'], kind: 'request', label: 'table for four' },
          { path: ['thinker', 'search'], kind: 'request', label: 'search, 4 people' },
        ],
      },
      {
        title: 'The change waits for the turn',
        chapter: 'problem',
        body: '"Oh wait, make that six." In a turn-based agent the change is heard only after the agent finishes. So it books four, says so, then books six. The recorded run left the caller holding two bookings. 15 of 18 changed runs executed a stale action like this before fixing it.',
        state: { events: { status: 'closed', badge: 'change queued' }, book: { badge: 'booked 4, then 6' }, thinker: { status: 'busy', badge: 'still on 4' } },
        flows: [
          { path: ['user', 'tab', 'events'], kind: 'request', label: 'make that six' },
          { path: ['thinker', 'book'], kind: 'fail', label: 'stale: table for 4' },
          { path: ['thinker', 'events', 'tab', 'user'], kind: 'response', label: 'booked for four' },
        ],
        metrics: { stale: 15, silence: 6.5, finish: 10.5 },
      },
      {
        title: 'Interrupted cancels the running call',
        chapter: 'technique',
        body: 'Make the change an interrupted event that aborts the running tool call. Same model, same tasks: the search for four is cancelled within milliseconds and the thinker starts over with six. No stale action in any run, and every final action was right.',
        state: { events: { status: 'open', badge: 'interrupted' }, search: { badge: 'cancelled, then 6' }, thinker: { status: 'busy', badge: 'party of 6' }, book: { badge: 'booked 6' } },
        flows: [
          { path: ['user', 'tab', 'events', 'thinker'], kind: 'request', label: 'make that six' },
          { path: ['thinker', 'search'], kind: 'fail', label: 'cancel search for 4' },
          { path: ['thinker', 'book'], kind: 'write', label: 'book 6' },
        ],
        metrics: { stale: 0, silence: 7.7, finish: 8.1 },
      },
      {
        title: 'But the caller hears nothing',
        chapter: 'problem',
        body: 'The thinker speaks only when its tools are done. Without a talker the caller heard nothing for a median 6.5 to 7.7 s across setups. Cancelling made the task right, not the wait shorter.',
        state: { talker: { status: 'down', badge: 'no talker' }, thinker: { status: 'busy', badge: 'tools running' }, search: { status: 'busy' }, tab: { badge: 'silence' } },
        flows: [
          { path: ['thinker', 'search'], kind: 'request', label: 'search, 6 people' },
          { path: ['thinker', 'book'], kind: 'write', label: 'book 6' },
        ],
        metrics: { stale: 0, silence: 7.7, finish: 8.1 },
      },
      {
        title: 'A talker answers while the thinker works',
        chapter: 'solution',
        body: 'A second, fast Haiku call answers the moment the caller speaks while the thinker keeps working. It replied in a median 0.7 s and repeated the change back: "Got it, updating the table to six people at 7 tonight." Still no stale actions.',
        state: { talker: { status: 'up', badge: 'replies in 0.7 s' }, thinker: { status: 'busy', badge: 'party of 6' }, events: { status: 'open', badge: 'interrupted' }, book: { badge: 'booked 6' } },
        flows: [
          { path: ['user', 'tab', 'events', 'talker'], kind: 'request', label: 'make that six' },
          { path: ['talker', 'tab', 'user'], kind: 'response', label: 'updating to six' },
          { path: ['thinker', 'book'], kind: 'write', label: 'book 6' },
        ],
        metrics: { stale: 0, silence: 0.7, finish: 8.0 },
      },
      {
        title: 'Canned line or model talker',
        chapter: 'tradeoff',
        body: 'A canned line ("Sure, one moment") answers at 0 s but cannot repeat the detail back. The model talker costs a second call and 0.7 s. Neither makes the task faster: the thinker still needs about 8 s. Telling "mm-hm" from "stop" also needs a model: a phrase list stopped for 43% of backchannels, while Haiku sorted 95% of utterances right.',
        state: { talker: { status: 'up', badge: 'canned: 0 s' }, thinker: { status: 'busy', badge: 'about 8 s' }, book: { badge: 'booked 6' } },
        flows: [
          { path: ['talker', 'tab', 'user'], kind: 'response', label: 'one moment' },
          { path: ['thinker', 'book'], kind: 'write', label: 'book 6' },
        ],
        metrics: { stale: 0, silence: 0, finish: 8.0 },
      },
      {
        title: 'Recap: cancel in the contract, talk in front',
        chapter: 'recap',
        body: 'The stale actions came from waiting, not from the model. Put turn_end and interrupted events in the contract and make every tool call cancellable. Put a talker in front for timing and a thinker behind it for tools, with an audio turn detector (Smart Turn) in the tab deciding when the caller is done.',
        state: { tab: { badge: 'Smart Turn on device' }, events: { status: 'open', badge: 'turn_end, interrupted' }, talker: { status: 'up', badge: 'timing' }, thinker: { status: 'up', badge: 'tools' }, book: { badge: 'booked 6' } },
        flows: [
          { path: ['user', 'tab', 'events', 'thinker'], kind: 'request' },
          { path: ['talker', 'tab', 'user'], kind: 'response' },
          { path: ['thinker', 'book'], kind: 'write' },
        ],
        metrics: { stale: 0, silence: 0.7, finish: 8.0 },
      },
    ],
  },
  sources: [
    { claim: '8 spoken tasks with mock tools, 6 with a change of mind 0.6 s into the first tool; 4 setups × 3 runs; Haiku 5.5', from: 'docs/decisions/0007-full-duplex-voice-recommended-stack.md' },
    { claim: 'Change waits for the turn: 15 of 18 changed runs executed a stale action; change cancels: no stale actions, every final action right', from: 'docs/decisions/0007-full-duplex-voice-recommended-stack.md' },
    { claim: 'Time to first words: 6.5–7.7 s without a talker, 0 s with a canned acknowledgement, ≈0.7 s with a Haiku talker', from: 'docs/decisions/0007-full-duplex-voice-recommended-stack.md' },
    { claim: 'Recorded table-party run: search_restaurants (2.5 s) for four, change "Oh wait, make that six people" at 1393 ms, booked for four then six; cancel run cancels the search within ms; model talker says "Got it, updating the table to six people at 7 tonight."; canned line "Sure, one moment while I look into that."', from: 'labs/voice-lab/src/traces/duplex.json' },
    { claim: 'Medians computed with summarizeArch: silence 6.5 s (waits), 7.7 s (cancels), 0 s (canned), 0.7 s (model talker) over 24 runs each; time to finish on the 18 changed runs 10.5 s, 8.1 s, 8.0 s, 8.0 s', from: 'labs/voice-lab/src/traces/duplex.json' },
    { claim: 'The four setups: change waits, change cancels, cancel + instant acknowledgement, cancel + model talker (a second Haiku call)', from: 'labs/voice-lab/src/lib/duplex-summary.ts' },
    { claim: 'Barge-in: a phrase list stopped for 43% of backchannels; Haiku 95% right', from: 'docs/decisions/0007-full-duplex-voice-recommended-stack.md' },
    { claim: 'Contract: turn_end and interrupted events, every tool call cancellable; talker/thinker; Smart Turn on the device', from: 'packages/tracks/src/full-duplex-voice.ts' },
  ],
}
