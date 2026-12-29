# 0016. GitHub and Actions for code and CI

- **Status:** Accepted (2026-11-17). The workflow is written; the remote is not added yet
- **Date:** 2026-11-17

## Context

Inform my stack's Stage 0 need `open-code` is "lab code public, with CI that runs the tests on every change". Open
lab code is part of the Stage 0 offer and of the reproducibility claim. Until now the repo has been local-only with no
CI (CLAUDE.md). Options and trade-offs are in `packages/inform/src/dogfood/to-be.ts` (pick `ci`).

## Options considered

1. **GitHub + Actions**: it's where AI engineers (the funnel) already are, and Actions minutes are free for public repos.
2. **GitLab + CI**: CI that's just as capable, but a smaller audience for open-source labs.
3. **Stay local and deploy from the laptop**: no new account, but no public code and no checks a contributor can see.

## Decision

GitHub + Actions. The repo goes **public at launch, not now**. The founder creates the repository and says when to
add the remote and push. Until then CLAUDE.md's local-only rule holds.

`.github/workflows/ci.yml` runs on every push and pull request:

- install with the telemetry opt-outs and `--frozen-lockfile`;
- `pnpm typecheck` and `pnpm test`;
- fetch the voice model (the script verifies its SHA-256);
- `pnpm build:site`, `pnpm check:site` (host limits, ADR 0017) and `pnpm audit:site` (WCAG gate, ADR 0014);
- upload `site/dist`, then deploy it (ADR 0017).

Node comes from `.nvmrc` (22). pnpm comes from the root `packageManager` field (`pnpm@9.15.9`).

## Consequences

- Each change shows its checks in public. The accessibility gate blocks a deploy, not just a local run.
- Forks get no secrets, so pull requests from forks run the checks but skip the preview deploy.
- Every action is pinned to a full commit SHA, with its tag in a comment, and Wrangler to an exact version
  (`4.164.0`). `.github/dependabot.yml` proposes updates weekly.
- Before going public, check the history for anything that shouldn't ship. The `.env` key never entered git,
  but run a scan anyway (e.g. `gitleaks`).
- The workflow doesn't run lint yet (it's per lab and has two known genUI warnings). Add it once those are fixed.

## Amendment, 2026-12-20: the audit runs beside the deploy

The browser audit was half of the time from push to live. It now runs in its own job on the site the deploy ships,
beside the deploy. The deploy waits only for typecheck, tests, the build and the site checks. What keeps a fault off
the live site is the local chain: `pnpm preflight` runs every step, the audit included, on the committed tree and
stamps its hash, and a pre-push hook refuses a push to main without that stamp. The cost accepted: a tree pushed past
the hook could go live with an audit fault, which the run then reports within minutes.
