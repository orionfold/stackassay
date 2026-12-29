# 0028. Assay Platform variant: BYOK and BYOS model access, customer-facing Inform my stack

- **Status:** Accepted 2026-11-23 (Ask the lab folded into Inform my stack by ADR 0029)
- **Date:** 2026-11-18

## Context

Assay Platform is Stack Assay running in a customer's own environment, on their own projects and their own model
access. Two features carry over from the lab: **Ask the lab** (a stack recommendation composed from the tracks'
measured picks) and **Inform my stack** (ADR 0011: scan a project, read the business, find the gaps, recommend a TO-BE
stack). In the lab both run on the founder's Claude Code subscription through the dev-only model bridge
(`packages/lab-kit/bridge`), and Inform my stack is founder-only dogfood (ADR 0024).

A customer instance needs:

- model access the customer brings: an API key (OpenRouter, OpenAI, Anthropic) or a subscription they already pay
  for (Claude Code or Codex CLI);
- an Inform my stack that takes their project (a local folder, a GitHub repo or a website) and their business model
  as input, with no founder data in it;
- a way to run it locally beside the existing `strategy` and `public` dev variants.

## Options considered

1. **Keys: instance `.env` only** — simplest and safest; customers must edit a file to change a key.
2. **Keys: entered on a Models page** — friendlier; adds key handling to secure.
3. **Keys: both, `.env` wins** — chosen by the founder. The Models page shows which providers are ready, never a key
   (last four characters at most).

For the server:

1. **Extend the dev bridge** — less code, but mixes founder tooling (allowlisted models, the founder's plan) with code
   customers will run.
2. **A new platform server** — chosen. `packages/platform`, port 8788, same guards as the bridge.

For customer recommendations:

1. **Fixed stage template, model writes picks** — predictable, less tailored.
2. **Model drafts stages, needs and picks; code checks** — chosen. `validateToBe` (ADR 0011) plus extra rules
   (known areas and signal ids, every non-keep pick cites a track) reject anything not backed by the track data; the
   model gets one correction round with the problems listed, and any left are shown to the customer.

## Decision

- `VITE_STACKASSAY_VARIANT=platform` (`pnpm dev:platform`) runs the hub with **Inform my stack** (customer-facing) and
  **Models** in the nav, plus the platform server. Founder-only pages stay out of this variant.
- **`packages/platform`** (Hono, `127.0.0.1:8788`, proxied by the hub at `/platform-api`):
  - providers: OpenRouter and OpenAI (chat completions over `fetch`), Anthropic (the official `@anthropic-ai/sdk`,
    streaming, adaptive thinking defaults, server-side refusal fallback on models that offer it), Claude Code
    (`claude -p`, tools off) and Codex (`codex exec`, read-only sandbox, empty folder, ephemeral);
  - keys: environment or repo-root `.env` first, then `PLATFORM_DATA_DIR/keys.json` (default `.platform/`,
    gitignored; folder 0700, files 0600); the selection lives beside it in `settings.json`;
  - guards: Host and Origin allowlists (the hub's port, `PLATFORM_HUB_PORT`, default 5170), JSON-only writes;
  - sources: a folder (git checkouts read tracked files only; plain folders skip dependencies, build output and
    secret-looking files), a public GitHub repo (shallow clone to a temp folder, hooks off, deleted after), or a
    website (page, up to 12 scripts and headers). Website requests go through `node:http(s)` with a lookup hook that
    refuses private addresses (a `net.BlockList` per family, including IPv4-mapped, IPv4-compatible and NAT64 forms),
    so the address checked is the address connected to; every redirect hop is re-checked; timeouts and size caps. Website signatures were added to `@stackassay/inform`.
- **Ask the lab** in the platform variant streams from the selected model instead of the dev bridge.
- Platform-only HTML entries carry `data-platform` and are built only in the platform variant; the public site is
  unchanged.

## Consequences

- The scanner and engine are shared by the founder's dogfood and the customer's Inform my stack; new signatures
  help both.
- A new dependency, `@anthropic-ai/sdk`, for the Anthropic provider (the official client, per the Claude API guidance).
- Decided at acceptance (2026-11-23), before an instance leaves localhost:
  - **Authentication:** one admin login set at install (password hashed on disk, an HttpOnly session cookie); the
    server binds to loopback by default and to a LAN address only by opt-in, with a password set. SSO is for
    Enterprise.
  - **Packaging:** Docker Compose first (the Platform server, with the Stacks' sandbox containers started through the
    host's Docker); Helm later.
  - **Private GitHub repos:** a fine-grained, read-only token, held like the model keys and never shown back.
  - The Platform code moves out of this repo to the private Stacks monorepo and ships through the Stack registry like
    the Stacks; this repo keeps the `/platform/` page and the public Inform my stack demo.
- BYOS depends on the customer's CLI being installed and logged in; the server checks `--version` at start-up and
  reports login problems on the first run.
