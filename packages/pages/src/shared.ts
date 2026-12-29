import type { Confidence, StackDimension } from '@stackassay/lab-kit'

/**
 * Hub-authored synthesis across tracks. Track data stays in @stackassay/tracks; this file holds
 * only what emerges from reading them side by side.
 */

export const THESIS =
  'Build agent products on typed contracts the model acts through, with execution sandboxed and consequential actions gated by a person, and compete on interaction and cost rather than raw capability, which is commoditizing in every track studied so far, and put a fast decider in front of slow models, with doubt routed to a person.'

export const THEMES: { title: string; body: string; tracks: string[] }[] = [
  {
    title: 'The agent-operable web',
    body: 'WebMCP shows up in both tracks. In generative UI it exposes components to agents (UI SDK registerTools); in browser use it lets sites declare tools instead of being scraped. Generated interfaces and browser agents are converging on the same surface.',
    tracks: ['generative-ui', 'browser-use'],
  },
  {
    title: 'Structure first, pixels last',
    body: 'Declarative catalogs beat open-ended HTML; accessibility refs beat screenshots; site tools beat both. Each track keeps the free-form mode, but only as a sandboxed fallback.',
    tracks: ['generative-ui', 'browser-use'],
  },
  {
    title: 'Sandbox + approval gate is the universal safety pattern',
    body: 'Sandboxed iframes with CSP and postMessage for generated UI; containers, allowlists and vaulted credentials for browsers. In both, consequential actions wait for a person (data-agent-confirm, require_confirmation) or a classifier that stands in for one. The harness lab ran four agent harnesses unmodified in containers whose only exit holds the key. Harness approvals are skipped or untested headless, so containment has to sit outside the agent. The same holds for checks. Agent-written tests were green in all 90 factory runs while 2 were wrong, so merges need checks the agent did not write.',
    tracks: ['generative-ui', 'browser-use', 'agent-harnesses', 'software-factories'],
  },
  {
    title: 'Tokens are latency and money',
    body: 'OpenUI Lang uses half the tokens of JSON formats; tree reads cost less than screenshots; replaying a cached path costs almost nothing. With the same model and the same pass rate, agent harnesses differed 5x in cost per task, mostly through prompt caching. The cheapest representation is a product advantage, more than an optimization. Folding a support desk’s six subagents into one loop cut cost per task by a third and latency by almost three times; tool search cut input tokens by 85% at 120 tools, but at some accuracy. A planner, builder and reviewer pipeline passed the same 18 of 18 coding tickets as one agent at 3.8 times the cost.',
    tracks: ['generative-ui', 'browser-use', 'agent-harnesses', 'agents-and-bots', 'software-factories'],
  },
  {
    title: 'Fast decides, slow thinks',
    body: 'Typed decision models answer in about 100 ms and hand off to slower models; the System One lab found that shared doubt should go to a person rather than a bigger model. The approval gate in browser use and the interaction model in generative UI both need a fast decider in front of the slow one. In voice, an 8M-parameter audio model decided end of turn better than LLMs reading the transcript, and a fast talker covered the thinker’s 6–8 s of tool time. For personal agents, Luna answering narrow facts gated approvals with no misses and caught every urgent event of a labelled day with no noise, while Haiku ran the loop.',
    tracks: ['system-one-models', 'browser-use', 'generative-ui', 'full-duplex-voice', 'agents-and-bots'],
  },
  {
    title: 'Turn-taking is dissolving',
    body: 'Intra-turn interaction (feedforward, leaving blanks), background agents that run for hours, and voice agents that must take a change of mind mid-task all break the request/response loop; in the voice lab, waiting for the turn executed a stale action in 15 of 18 runs, and cancelling removed them all. Products will differ on the interaction model more than on the model.',
    tracks: ['generative-ui', 'browser-use', 'full-duplex-voice'],
  },
  {
    title: 'Give the model a grammar, not a blank page',
    body: 'A closed grammar or a generated manifest beat free-form output in three tracks. Generated design-system context reached 81–94% clean answers against 19% with none; every page written in the explainer scene grammar worked and passed WCAG, while 2 bespoke pages crashed and 8 of 32 failed; specs composed from a catalog passed every accessibility audit, where raw model HTML failed 6–25% of the time.',
    tracks: ['design-systems', 'explorables', 'generative-ui'],
  },
  {
    title: 'Check the checker',
    body: 'A score is only as good as what produced it. In software factories, the agent’s own tests were green in 90 of 90 runs while 2 were still wrong, and review agents flagged 7 of 18 correct changes. In agent simulation, every agent won under some simulated user, by about the size of trial-to-trial noise, and 3 of 5 simulators failed a known-better check. In model migration, a retiring model and its successor passed the same share of trials while 8 cases were lost on every trial, and one run of each model showed 5 to 9 losses where four trials showed 2. Score against something independent, and test the scorer itself before trusting it.',
    tracks: ['software-factories', 'agent-simulation', 'model-migration'],
  },
  {
    title: 'A result holds for the model it was measured on',
    body: 'The typed triage decisions from the System One lab and the tool requests from the agents lab were replayed on six models with retirement dates and on the successors their vendors name. Three successors lost nothing. One changed 6 triage answers and 2 tool calls on every trial at the same pass rate, and another called a search tool first on the same two requests against both older models. A decision schema or a tool catalogue is tuned to a model, so it needs a kept baseline and a replay when the model is replaced.',
    tracks: ['system-one-models', 'agents-and-bots', 'model-migration'],
  },
]

/** The shared pick per stack dimension, synthesized from every track's picks. */
export const SHARED_STACK: Record<StackDimension, { pick: string; why: string; confidence: Confidence }> = {
  runtime: {
    pick: 'React 19 + TypeScript (Vite) front ends, Node/TypeScript services',
    why: 'Every track’s ecosystem ships TypeScript first; one language from catalog to executor.',
    confidence: 'high',
  },
  contract: {
    pick: 'One schema registry of zod catalogs and toolsets',
    why: 'Generative UI acts through a component catalog, browser use through a toolset, System One through a decision schema. All are typed contracts that generate prompts, validate output and become tools.',
    confidence: 'high',
  },
  execution: {
    pick: 'Sandboxed execution behind adapters',
    why: 'Renderers, browsers and agent harnesses all run model-directed work. Isolate it (iframe or container, with credentials held by a gateway outside) and keep the vendor (format, cloud browser, harness) swappable.',
    confidence: 'high',
  },
  protocol: {
    pick: 'The MCP family + AG-UI',
    why: 'MCP Apps sends UI out, WebMCP brings site tools in, Playwright MCP serves coding agents, and AG-UI streams into our own app.',
    confidence: 'medium',
  },
  safety: {
    pick: 'Shared approval gate + untrusted-content discipline',
    why: 'One primitive for asking a person, reused everywhere, with a fixed-rule floor and fast-model doubt as a trigger; all model-visible web or page content treated as untrusted input.',
    confidence: 'high',
  },
  model: {
    pick: 'Claude, through the Claude Code subscription locally and the API when shipped',
    why: 'Project convention; every experiment runs offline from traces and goes live through the local bridge.',
    confidence: 'high',
  },
  differentiator: {
    pick: 'Interaction beyond turns, plus agents that get cheaper with use',
    why: 'Feedforward, blanks and replayable paths are the two places where neither track has a commodity answer.',
    confidence: 'bet',
  },
}
