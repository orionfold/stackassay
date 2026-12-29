# CLAUDE.md

Guidance for Claude Code (and any other coding agent) working in this repository.

## Project status

- **Stack Assay** (ADR 0008): an independent lab that measures AI stacks on real tasks before teams build on them.
  Package scope `@stackassay/*`. The business model is a proposal (hub, Business model section); the product
  stack is still undecided.
- **Public site vendors (Phase B):** GitHub + Actions (ADR 0016), Cloudflare Pages at https://stackassay.com (0017;
  DNS on Cloudflare, stackassay.pages.dev still serves), Cloudflare Web Analytics (0018) and Google Analytics 4
  (`VITE_GA_ID`; funnel events through lab-kit `track()`), an in-house newsletter on a Worker + D1 + Resend (0033, replaced Buttondown 0019), and one account at `/account/` for a reader's saved read on idea briefs, free, by emailed link (0042; Worker origin in `apps/hub/src/account-worker.ts`, `VITE_ACCOUNT_URL` overrides it and `off` builds without accounts). Nothing is sold since 2026-12-28: the research, every Stack and Assay Platform are free and open source under Apache 2.0, published by Orionfold LLC; checkout, prices, proposals, Terms of sale and Refunds are removed from the site and `/pricing/` is a short "Free and open source" page (ADRs 0030, 0037 and 0038 are history). The repo goes public at launch; the founder creates accounts and the remote.
- **Never hardcode** absolute paths or the repo folder name in code, config, or docs — use relative paths.
- **Public vs founder-only (ADR 0024).** Strategy and operations (business model, pricing, rivals, naming, Inform my
  stack's dogfood, backlog, ops dashboard, session briefs) live in the private business OS app,
  `orionfold/stackassay-business-os`, checked out beside this one as `../stackassay-business-os` (`pnpm zero` there,
  http://127.0.0.1:5196/; it links this repo's packages). This repo has no founder pages; `check:site` still fails if
  founder material reaches `site/dist`. Never put strategy in this repo, public pages, track data or labs. Session briefs:
  start with `../stackassay-business-os/docs/session-briefs/next-session.md`.
- **Private remote until launch.** `orionfold/stackassay` is private; push only when the user asks.

## Tech stack

**Product stack not yet decided.** It is being derived one research *track* at a time (proposed ADRs 0002,
0003; combined view in `apps/hub`). Research labs use a pnpm workspace with React 19 + TypeScript + Vite.
Vocabulary (track, lab, experiment, option, briefing…) is defined in ADR 0004 and the hub's taxonomy section.
Do not pick a product language, framework, or service yourself. When a stack decision comes up:

1. Lay out 2–3 options with trade-offs and a recommendation.
2. Once the user decides, record it as an ADR in `docs/decisions/` (copy `0000-template.md`).
3. Update the **Commands** section below and `.gitignore` for the chosen stack.

## Commands

Research workspace (pnpm). Product commands TBD once the product stack is chosen. This is the short table: each row's
full description (flags, files written, what a test holds) is in `docs/patterns/commands.md`. Read the row there
before the first run in a session.

| Task          | Command |
| ------------- | ------- |
| Install deps  | `OPENUI_TELEMETRY_DISABLED=1 IBM_TELEMETRY_DISABLED=true pnpm install` (Carbon's postinstall phones home otherwise) |
| Run (dev)     | `pnpm dev` (hub :5170, labs :5173 to :5183, model bridge :8787; Public variant, forms post to the sandbox newsletter Worker); `pnpm dev:public` (the same, kept for old habits); `pnpm dev:hub:public` adds a second hub on :5190 |
| Test          | `pnpm test`; one file: `pnpm --filter <lab> exec vitest run <file>` |
| Lint, types   | `pnpm --filter <lab> lint`, `pnpm typecheck` |
| Build         | `pnpm build` (the hub's build ends with `scripts/prerender.tsx`; add a landing page to `PRERENDERED` there) |
| Public site   | `pnpm build:site`, `pnpm check:site`, `pnpm check:seo`, then `pnpm audit:site` (axe WCAG 2.2 A/AA and AI design tells; fails on either). ADR 0014, 0017, 0020 |
| Hub pages     | `pnpm --filter @stackassay/hub gen:pages` after adding a track or editing a story (HTML entries, stories, Markdown copies, feeds, `llms.txt`, sitemap, `/data/*.json`, idea sources and changes; a test checks them), then `og:cards` when a title or description changes; a new page needs a rule in `scripts/seo-sources.mjs`. After an idea file changes: `pnpm --filter @stackassay/tracks sync:idea-research`. The `*.gen.json` idea files are written by the business OS, never by hand |
| Roles         | `/roles/` data (`roles.gen.json`, `roles-lite.gen.json`) is written by the business OS (`pnpm roles:publish` there), never by hand; a new role needs a face in `ROLE_FACE`; then `gen:pages` and `og:cards` |
| Signal        | One read per trend in `packages/tracks/src/signals.ts` (`docs/patterns/claim-intake.md`), then `gen:pages` and `og:cards`; re-record the `/signal/` demo with `record:signal` in `../stackassay-stacks` after adding or changing a read (a test fails when a read has no recording) |
| Lab stories   | `apps/hub/content/stories/<slug>.md` (numbers only through `{{num key}}`; `docs/patterns/story-playbook.md`), then `gen:pages`; `stories:figures` after a figure changes; `stories:social` drafts the social kit; never our own spend or internal methods. ADR 0033, 0034, 0043 |
| Lab books     | `pnpm --filter @stackassay/hub build:books [slug…]`, then `upload:books -- --env sandbox\|live` (an account change, so the founder's yes); never in `site/dist`. ADR 0040 |
| Design tells  | Rules in `packages/lab-kit/tells`; `record:tells`, `record:slop`, `record:judge` in `design-systems-lab`. ADR 0020 |
| CI / deploy   | **`pnpm preflight` before every push to main** (the whole chain on the committed tree; a green run stamps it and the pre-push hook refuses main without the stamp). `.github/workflows/ci.yml` runs typecheck, tests, the build and the site checks, then deploys `site/dist` with Wrangler; the browser audit runs beside the deploy, not ahead of it. ADR 0016–0018, 0033 |
| Stack releases | After a Stack release: `pnpm --filter @stackassay/tracks sync:releases`, then `gen:pages` (`pnpm release <stack> --live` in `../stackassay-stacks` runs these; a test fails when they are stale) |
| Tokens, brand | Edit `packages/lab-kit/tokens/lab-kit.tokens.json`, then `build:tokens`; after changing `markSvg()`, `build:brand`, then `og:cards` and `stories:figures`. ADR 0036 |
| Explainers    | One scene per track in `packages/tracks/src/explainers/` (cite every number in `sources`); check with `scripts/check-explainer.ts`. ADR 0015, 0022 |
| Inform        | `record:inform` in `../stackassay-stacks` re-records the `/inform-my-stack/` examples (bridge running); `pnpm --filter @stackassay/inform scan` scans this repo. ADR 0011, 0029 |
| Lab recorders | Each lab's `record:*`, `build:*` and `import-*` scripts (harness, System One, design systems, explorables, factory, agent simulation, model migration): rows in `docs/patterns/commands.md`. Runs that cost money follow `docs/patterns/run-budget.md`. Harnesses run only in the Docker sandbox |
| Stations      | A Stack's screen on the site, `/stacks/<id>/station/` (`packages/station`): one typed spec per Stack (`src/station.tsx`), drawn from the Stack's own state document on the lab's files; the same screens run on a user's machine behind a host. A new station is registered in `src/copy.ts` (`STATIONS`), `src/recordings.ts` and `src/live-stations.ts`, with `station` on its Stack in `packages/tracks/src/stacks.ts`. Read the full row before any station work |
| Platform      | Assay Platform lives in the private Stacks monorepo (`../stackassay-stacks/packages/platform`); this repo keeps `/platform/` and the Inform demo. ADR 0028 |

## Repository layout

```
CLAUDE.md            agent instructions (this file)
CHANGELOG.md         code-complete features and fixes, by date merged
README.md            human-facing overview
docs/decisions/      architecture decision records (ADRs)
docs/research/       trend research notes, one per track
docs/patterns/       commands.md (every command in full); track-playbook.md (how every track is built); story-playbook.md (Track to Stack stories); claim-intake.md (outside advice → claims ledger)
docs/session-briefs/ per-lab session briefs (the next-session primer is in the business OS repo)
apps/hub/            master hub: links tracks, combined stack / briefings / capability views, taxonomy
labs/<track>-lab/    one lab app per track (its experiments live inside)
packages/lab-kit/    @stackassay/lab-kit: Track contract, Briefing/RecommendedStack, experiment primitives, model bridge
packages/tracks/     @stackassay/tracks: research data per track (register new tracks in TRACKS)
packages/inform/     @stackassay/inform: Inform, the scanner and gap engine (dogfood in the business OS repo; ADR 0011)
packages/scenes/     @stackassay/scenes: scene grammar, checker, renderer and 3D view for explainers (ADR 0013, 0015)
packages/pages/      @stackassay/pages: research page bodies (tracks, findings, stories, hero map) shared with Assay Platform; content manifest and profile prop (ADR 0039)
packages/station/    @stackassay/station: the station, a Stack's screen: the shell every Stack shares (journey, tiles, stepper) and each Stack's stages, played on the lab's recorded runs
.github/workflows/  CI and deploy (ADR 0016, 0017); wrangler.toml is the Pages project
.claude/settings.json  shared Claude Code permissions (committed)
.claude/settings.local.json  personal overrides (gitignored)
```

## Working agreements

- **Plan before large changes.** For anything touching more than a few files, outline the approach first.
- **Small, focused commits** with imperative-mood subjects (`Add X`, `Fix Y`). Commit only when asked.
- **Work on a branch** for features; keep `main` working.
- **Verify before claiming done.** Run the relevant tests/lint once they exist; report failures honestly.
- **Tests alongside code.** New behavior gets a test; bug fixes get a regression test.
- **No secrets in the repo.** Use `.env` (gitignored); name any variable it needs here or in the relevant ADR, never its value.
- **Prefer boring, well-known tools** and few dependencies; justify each new dependency.
- **New tracks follow `docs/patterns/track-playbook.md`** and reuse `@stackassay/lab-kit`; don't fork shared UI.
- **Local LLM calls use the Claude Code subscription** via the headless `claude` CLI model bridge in
  `packages/lab-kit/bridge/server.ts` — no API keys in the repo. Shipped code needs API credentials.
  Exception for model tests: the bridge calls allowlisted OpenRouter models (`bridge/openrouter.ts`) with
  `OPENROUTER_API_KEY` from the gitignored root `.env`; the key never reaches a browser or a commit.
- **Verify UIs with Claude in Chrome** (not chrome-devtools).
- **UIs are light mode only** unless asked otherwise.
- **Design follows `packages/lab-kit/DESIGN.md`** (fonts, colours, voice, IA, and the "Tells we don't ship" table);
  hand it to a model with any UI request. No one-edge accent stripes, eyebrow labels, glyph icons or arrows on buttons.
- **Keep the logs current, in the same commit.** A finished feature or fix gets a line in `CHANGELOG.md` (public-safe
  wording). The backlog of open features and issues (`../stackassay-business-os/src/backlog.ts`) and the founder's open
  actions (`src/operator-tasks.ts`) live in the business OS repo and show on its Today and Plan pages: add new work or bugs
  there, move status as it changes, and mark items done with the date.
- **Runs that cost money follow `docs/patterns/run-budget.md`** (ADR 0032): free evidence first, the subscription for
  tool-free roles (bridge route `/api/openai/v1/chat/completions`, token `BRIDGE_SANDBOX_TOKEN` in `.env`), cheapest model
  by effective price, and dry run + budget (`.spend/ledger.jsonl`) + pilot + watchdog in every recorder.
- **Messaging check upfront.** New or rewritten public copy (a story, a track, a Stack page, a home or product
  section, a release note or email headline) gets `/messaging-lens` (business OS) on its headline, lede and close
  **before** the body is written, and again before it ships; revise until its lead seats reach 80%. Never name the
  check's sources in public copy or this repo.
- **Record decisions.** Non-obvious architectural or product choices go in `docs/decisions/`.
- **Keep this file current.** When a convention is established or a command changes, update CLAUDE.md
  in the same change. Keep it short — link to docs rather than inlining them.
