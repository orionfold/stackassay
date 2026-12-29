import type { Explainer } from './types'

/**
 * The factory lab's main result: a pipeline of roles against one agent on six ticket-style tasks, the model-per-stage
 * arms, agent-written tests against hidden checks, and review agents on planted bugs. Numbers are computed from the
 * traces the same way labs/factory-lab/src/lib/summary.ts does, and summarised in ADR 0025.
 */
export const softwareFactoriesExplainer: Explainer = {
  trackId: 'software-factories',
  scene: {
    title: 'What a factory pipeline adds',
    summary: 'Why the recommended factory starts as one agent per ticket with independent checks: on six tasks a pipeline of roles cost about 4× as much and passed no more.',
    entities: [
      { id: 'ticket', kind: 'user', label: 'Ticket', col: 0, row: 1 },
      { id: 'docs', kind: 'page', label: 'Repo docs', col: 0, row: 3 },
      { id: 'single', kind: 'agent', label: 'One agent', col: 2, row: 0 },
      { id: 'planner', kind: 'agent', label: 'Planner', col: 1, row: 2 },
      { id: 'builder', kind: 'agent', label: 'Builder', col: 2, row: 2 },
      { id: 'reviewer', kind: 'agent', label: 'Reviewer', col: 3, row: 3 },
      { id: 'tests', kind: 'tool', label: 'Agent’s own tests', col: 4, row: 1 },
      { id: 'check', kind: 'judge', label: 'Hidden check', col: 5, row: 3 },
    ],
    links: [
      { from: 'ticket', to: 'single' },
      { from: 'ticket', to: 'planner' },
      { from: 'docs', to: 'planner' },
      { from: 'docs', to: 'single' },
      { from: 'planner', to: 'builder', label: 'SPEC.md' },
      { from: 'builder', to: 'reviewer', label: 'diff' },
      { from: 'single', to: 'tests' },
      { from: 'builder', to: 'tests' },
      { from: 'reviewer', to: 'tests' },
      { from: 'tests', to: 'check' },
    ],
    metrics: [
      { key: 'passed', label: 'Runs passed' },
      { key: 'cost', label: 'Cost per pass', unit: '¢' },
      { key: 'time', label: 'Median time per run', unit: 's' },
    ],
    steps: [
      {
        title: 'Six tickets, hidden checks, one sandbox',
        chapter: 'setup',
        body: 'Each task is a small Python repo: a backlog ticket, docs that hold the rules, and starter tests. A hidden check the agents never see grades the final code in an offline container. Every agent is Claude Code in a locked-down sandbox, and costs come from OpenRouter’s records, not the agent’s own report.',
        state: { check: { badge: 'hidden from agents' } },
        flows: [{ path: ['tests', 'check'], kind: 'request', label: 'final code' }],
      },
      {
        title: 'One agent takes the ticket',
        chapter: 'technique',
        body: 'One Claude Code agent on Haiku 5.5 reads the ticket and the repo, implements the change and writes tests until they pass. On the normal tickets it passed all 18 runs (six tasks, three runs each), at 0.47¢ and a median 27 seconds a run.',
        state: { single: { status: 'busy', badge: 'Haiku 5.5' } },
        flows: [
          { path: ['ticket', 'single', 'tests'], kind: 'request', label: 'implement + test' },
          { path: ['tests', 'check'], kind: 'response', label: '18 of 18 pass' },
        ],
        metrics: { passed: '18 of 18', cost: 0.47, time: 27 },
      },
      {
        title: 'A pipeline of roles passes the same 18',
        chapter: 'technique',
        body: 'The pipeline splits the work: a planner writes SPEC.md from the ticket and docs, a builder implements it, a reviewer reads the diff and approves or asks for changes, and a fix round follows if it asks. Same model, same tickets: 18 of 18 again, but at 1.78¢ and 99 seconds a run. Planning was its largest cost line.',
        state: { planner: { status: 'busy', badge: 'writes SPEC.md' }, builder: { status: 'busy' }, reviewer: { status: 'busy', badge: 'approved 16 of 18' } },
        flows: [
          { path: ['ticket', 'planner', 'builder', 'reviewer'], kind: 'request', label: 'spec, build, review' },
          { path: ['tests', 'check'], kind: 'response', label: '18 of 18 pass' },
        ],
        metrics: { passed: '18 of 18', cost: 1.78, time: 99 },
      },
      {
        title: 'A strong model in one seat cost more, passed no more',
        chapter: 'tradeoff',
        body: 'Warp’s pattern puts a strong model on the build and cheap ones on planning and review. With Sonnet 5.5 building, every task passed at 8.73¢ per pass; Sonnet planning and reviewing cost 10.26¢, and one Sonnet agent 5.38¢. One run per task each, so small samples, but no seat needed the stronger model.',
        state: { planner: { badge: 'Haiku' }, builder: { status: 'busy', badge: 'Sonnet 5.5' }, reviewer: { badge: 'Haiku' } },
        flows: [{ path: ['planner', 'builder', 'reviewer'], kind: 'request', label: 'strong builder' }],
        metrics: { passed: '6 of 6', cost: 8.73, time: 100 },
      },
      {
        title: 'Green tests are not a verdict',
        chapter: 'problem',
        body: 'All 90 runs ended with the agent’s own tests green. Two were still wrong: from thin tickets that only named the interface, the agent accepted true/false/1/0 as booleans, missed yes/no/on/off in the docs, and wrote tests that agreed with it. Tickets that pointed to the docs passed 18 of 18.',
        state: { single: { status: 'busy', badge: 'thin ticket' }, tests: { status: 'up', badge: 'green in 90 of 90' }, check: { badge: '2 of 90 wrong' } },
        flows: [
          { path: ['single', 'tests'], kind: 'response', label: 'tests pass' },
          { path: ['tests', 'check'], kind: 'fail', label: 'booleans missed' },
        ],
        metrics: { passed: '16 of 18' },
      },
      {
        title: 'Review agents catch bugs and flag correct code',
        chapter: 'tradeoff',
        body: 'Shown only the ticket, the doc and a diff, Haiku 5.5 and Sonnet 5.5 each flagged all 54 diffs with a planted bug, and also 7 of 18 correct ones, mostly over code the diff did not show. Haiku cost 0.07¢ a review and Sonnet 1.18¢. A cheap reviewer is a useful filter, not a merge decision.',
        state: { reviewer: { status: 'busy', badge: '54 of 54 bugs flagged' }, check: { badge: '7 of 18 false alarms' } },
        flows: [
          { path: ['builder', 'reviewer'], kind: 'request', label: 'diff with a bug' },
          { path: ['reviewer', 'tests'], kind: 'fail', label: 'request changes' },
        ],
      },
      {
        title: 'Recap: one agent, docs in the ticket, independent checks',
        chapter: 'recap',
        body: 'On these tasks the pipeline machinery added cost and time but no passes. Start with one cheap agent per ticket, point the ticket at the docs, and gate merges on checks the agent did not write, with a cheap reviewer in front of a person. Add stages and stronger models where a measured failure calls for them.',
        state: { single: { status: 'up', badge: 'Haiku 5.5' }, planner: { badge: 'only if needed' }, reviewer: { badge: 'cheap filter' }, check: { status: 'up', badge: 'independent' } },
        flows: [
          { path: ['ticket', 'single', 'tests'], kind: 'request' },
          { path: ['tests', 'check'], kind: 'response' },
        ],
        metrics: { passed: '18 of 18', cost: 0.47, time: 27 },
      },
    ],
  },
  sources: [
    { claim: 'Six Python tasks with tickets at three levels, docs, starter tests, reference solutions, planted bugs and hidden checks; Claude Code 2.1.326 in the harness lab sandbox; costs from OpenRouter generation records', from: 'docs/decisions/0025-software-factories-recommended-stack.md' },
    { claim: 'One agent (Haiku 5.5, normal tickets): 18/18, 0.47¢ per run, median 27 s; pipeline: 18/18, 1.78¢, median 99 s; planning the largest cost; reviewers approved 16 of 18', from: 'labs/factory-lab/src/traces/pipelines.json' },
    { claim: 'Sonnet arms one run per task: Haiku/Sonnet/Haiku 8.73¢ per pass and median 100 s, Sonnet/Haiku/Sonnet 10.26¢, one Sonnet agent 5.38¢; all 6/6', from: 'labs/factory-lab/src/traces/pipelines.json' },
    { claim: 'Warp’s factory config picks a model per stage (strong builder, cheaper reviewer in its example)', from: 'docs/research/software-factories.md' },
    { claim: 'Own tests green in 90 of 90 runs; 2 failed the hidden check, both thin tickets on the config task, booleans yes/no/on/off missed; thin 16/18, normal 18/18', from: 'labs/factory-lab/src/traces/pipelines.json' },
    { claim: 'Review: 18 planted bugs and 6 clean changes, 3 runs; Haiku and Sonnet each flagged 54/54 bugged and 7/18 clean diffs; 0.07¢ and 1.18¢ per review', from: 'labs/factory-lab/src/traces/review.json' },
    { claim: 'Recommended factory shape, merge gate and model picks', from: 'packages/tracks/src/software-factories.ts' },
  ],
}
