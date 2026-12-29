# The track playbook

How every research track (one agent or AI-app trend) is studied, demonstrated in a lab, and folded into the
recommended stack. Generalized from track 1 (generative UI) and applied to track 2 (browser use). Vocabulary:
[ADR 0004](../decisions/0004-project-vocabulary.md) and the hub's Project taxonomy section.

## The six steps

| # | Step | Output | Where |
| --- | --- | --- | --- |
| 1 | **Research** | Primary sources plus a landscape sweep. Flag vendor numbers. Build a dated timeline and list what is uncertain or conflicting. | `docs/research/<track>.md` |
| 2 | **Track data** | One typed `Track` object (contract in `packages/lab-kit/src/types.ts`). | `packages/tracks/src/<track>.ts` + register it in `TRACKS` |
| 3 | **Briefing** | Rendered from the data by `<Briefing track>`, with track-specific charts passed as children. | the track's lab, `src/sections/Overview.tsx` |
| 4 | **Lab and experiments** | One lab app with 4–5 experiments, each answering one question (`track.experiments[]`). | `labs/<track>-lab` |
| 5 | **Recommended stack** | `<RecommendedStack track adr>`: picks on the 7 shared dimensions, capability map, risks, open questions. Plus a proposed ADR. | `docs/decisions/NNNN-<track>-recommended-stack.md` |
| 6 | **Hub** | Registration is enough: the hub's combined stack, briefings, capability and timeline views read `TRACKS`. Update `apps/hub/src/shared.ts` only when the cross-track synthesis (themes, shared stack) changes. | `apps/hub` |

**Messaging check.** Before step 2 lands a track's public words (title, tagline, the first finding's title, the
headline result) and again before the hub page goes live, run `/messaging-lens` (business OS) on them so the track
says the same thing as the rest of the site: what the stack around the model changes, in a measured number, without
template words. Scores are recorded privately, never in this repo.

**Production layers.** When a track's subject is itself a test (a simulation, a benchmark, an eval, a migration
check), step 5's recommended stack also names what a team keeps running in production beside the test: the layer the
test proves, and what fixes it when the test says no. Each of those picks needs a lab result like any other, so the
track's experiments cover them and not only the test.

Before step 4 records anything that costs money, follow the **run budget** ([run-budget.md](run-budget.md), ADR 0032):
free evidence first (secondary research, public datasets and published runs), the Claude Code subscription for tool-free
roles, the cheapest model by effective price for the rest, and a dry run, budget check, pilot and watchdog on every run.

Alongside the six steps, outside advice (articles, papers, vendor benchmarks) is brought in through the **claims
ledger**: each testable claim gets a verdict from our own runs or becomes a candidate experiment for a track. See
[claim-intake.md](claim-intake.md).

## The data contract (`Track`)

- **Framing:** `framing` plus 5 `findings`. Each finding is a claim with evidence and numbers.
- **Stack layers:** `layers`, ordered top = least mature. Each has a `maturity` on the shared scale
  (frontier → emerging → converging → standardized → commodity) and an optional pointer to its experiment.
- **Key choices:** `choices`, usually two independent ones, each with 2–4 approaches (what, who, strengths, costs).
  - Generative UI: generation style × transport.
  - Browser use: interaction mode × where the browser runs.
- **Evidence:**
  - `players`: the landscape.
  - `comparison`: the top five players side by side on 6–8 dimensions that make up the track at today's state of
    the art, each player scored leads / yes / partly / no / unclear, plus Stack Assay's coverage of each dimension
    (measured / researched / not covered), named players outside the top five with a reason, the sources and the
    track's gaps. One file per track in `packages/tracks/src/players/`; `players.test.ts` checks the shape. The
    track page renders it as the Players section.
  - `benchmarks`: generic metrics × rows, with a `vendor` flag.
  - `timeline` and `sources`.
- **Synthesis:**
  - `capabilities`: each with a maturity and its evidence.
  - `stack`: picks mapped to `StackDimension` (runtime, contract, execution, protocol, safety, model,
    differentiator), so tracks line up in the hub matrix.
  - `risks` and `openQuestions`.
- **Experiments:** `experiments` (id, title, kicker, question, status). The hub lists them, and an experiment's
  header reads its question from here.

## The experiment pattern (`@stackassay/lab-kit` → `lab.tsx`)

Each experiment follows the same shape: Question → Controls → Options → Activity log.

| Primitive | Role |
| --- | --- |
| `ExperimentSection` | Kicker, title, **the question**, short intro. |
| `SourceToggle` + `useLiveAvailable` | **Scripted** (reference traces, deterministic, offline, free) or **Live** (model bridge, your Claude plan). |
| `replay(text, tps, onChunk)` / `live(format, prompt, onChunk, onError, system)` | One streaming interface for both modes. |
| `turn({ system, prompt, model?, effort? })` | One non-streaming step; pick the model per request; returns API time (without CLI start-up) and usage. |
| `decisions({ model, state, questions })`, `orTurn(...)` | Model tests through OpenRouter (Decisions API, or a direct chat call), allowlisted in `bridge/openrouter.ts`; key from the root `.env`. |
| `OptionPanel` | One option in a side-by-side comparison: accent stripe, UI/Raw toggle, metrics (`Stat`). |
| `ActivityLog` + `useActivityLog` | What flows back to the model: UI actions, tool results, approvals. |
| `useApprovalGate` + `ApprovalPrompt` | An in-page human-in-the-loop gate (never a native dialog). |
| `SandboxFrame` | Untrusted HTML (model widgets, simulated websites) in `sandbox="allow-scripts"` + strict CSP; postMessage-only I/O. |

Rules every experiment follows:

- **Scripted first.** Every experiment works offline from reference traces, and traces are validated by tests with the real
  library's own parser or validator.
- **Real libraries only.** Never re-implement the thing being evaluated. If a dependency is unavailable, say so in
  the experiment.
- **Show the raw output.** Every rendered result has a "Raw" view of the model output or protocol trace.
- **Measure.** Tokens (≈ chars ÷ 4, labelled), time to first useful output, completion time, and success or failure
  counts.
- **Light mode only.** Shared tokens come from `@stackassay/lab-kit/theme.css`.

## Ports and commands

| App | Port |
| --- | --- |
| Hub (`apps/hub`) | 5170 |
| Generative UI (`labs/genui-lab`) | 5173 |
| Browser use (`labs/browser-use-lab`) | 5174 |
| System One models (`labs/system-one-lab`) | 5175 |
| Agent harnesses (`labs/harness-lab`) | 5176 |
| Full-duplex voice (`labs/voice-lab`) | 5177 |
| Agents and bots (`labs/agents-lab`) | 5178 |
| Design systems (`labs/design-systems-lab`) | 5179 (plus one page per system under `/systems/`) |
| Explorables (`labs/explorables-lab`) | 5180 |
| Software factories (`labs/factory-lab`) | 5181 |
| Agent simulation (`labs/sim-lab`) | 5182 |
| Model migration (`labs/migration-lab`) | 5183 |
| Model bridge (`packages/lab-kit/bridge`) | 8787 |

`pnpm dev` at the root runs the hub, every lab and one model bridge.

On the public site (ADR 0014) each lab lives under `/labs/<slug>/`: a new lab sets
`base: command === 'build' ? '/labs/<slug>/' : '/'` in its `vite.config.ts`, adds its port to `SITE_PATHS` in
`packages/lab-kit/src/site.ts` (a test checks they agree), builds asset URLs from `import.meta.env.BASE_URL`, registers the site's top menus (`import '@stackassay/hub/site-menus'`
in `main.tsx`, `@import "@stackassay/hub/site-menus.css";` in `index.css`, `@stackassay/hub` in its dependencies; a hub
test checks every lab), and must pass `pnpm audit:site`.

Every track also gets an explainer for the hub (ADR 0015): one Scene in `packages/tracks/src/explainers/<track>.ts`,
registered in its `index.ts`, telling the main finding in 5–8 steps with every number cited to a repo file in
`sources`. `explainers.test.ts` fails until it exists. Write UI copy and visuals to `packages/lab-kit/DESIGN.md`,
including its "Tells we don't ship" table: `pnpm audit:site` fails on a blocking tell (ADR 0020). Run
`pnpm --filter @stackassay/hub gen:pages` so the track gets its assay page at `/tracks/<slug>/` (ADR 0021).
