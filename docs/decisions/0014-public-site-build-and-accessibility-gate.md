# 0014. Public site build, accessibility gate and design tokens

- **Status:** Accepted for the local work (Phase A, 2026-11-17). Vendors adopted in Phase B: CI ADR 0016, hosting
  ADR 0017, analytics ADR 0018, email ADR 0019
- **Date:** 2026-11-17

## Context

Inform my stack (ADR 0011), run on this repo, put the Stage 0 gaps first: no public site, no accessibility check on
our own pages, no email list, no analytics, no CI. The founder approved applying its recommendations, starting with
the work that needs no accounts or vendors. Models stay on the Claude Code subscription through the local bridge; the
public site makes no model calls (labs run Scripted from recorded traces).

## Options considered

1. **One static site, labs under paths** (`/`, `/labs/<slug>/`): one domain, one deploy, relative links; each lab
   needs a build `base`.
2. **One subdomain per lab**: no base paths; nine deploys and DNS records, and links still need mapping.
3. **Accessibility: axe-core in a real browser on the built site** vs axe in Vitest (jsdom has no layout, so it
   skips contrast, which was 99% of what we found) vs manual checks only.

## Decision

- **Site:** option 1. `pnpm build:site` builds every app and assembles `site/dist`. Track data keeps dev URLs;
  `siteUrl()` in the lab kit maps `http://localhost:<port>/…` to the site path in production builds.
- **Gate:** `pnpm audit:site` serves `site/dist`, opens each page in full Chromium (headless; the headless shell
  crashes on the voice lab's WebAssembly runtime) with the network blocked and reduced motion, runs axe-core 4.14
  WCAG 2.2 A/AA including iframes, and exits 1 on any violation.
- **Tokens:** the lab kit's colours and fonts move to `packages/lab-kit/tokens/lab-kit.tokens.json` (DTCG 2025.10),
  generated to `tokens.css` by a small dependency-free script; a test checks the CSS is current and that every text
  colour meets 4.5:1 on every surface.
- **Growth slots:** a sign-up form and an analytics loader in the lab kit, inert until the build sets
  `VITE_NEWSLETTER_URL` (ADR 0033, formerly `VITE_SIGNUP_URL`) or `VITE_ANALYTICS_SRC` + `VITE_ANALYTICS_TOKEN`; the repo names no provider.

## What the first audit found

All 9 pages failed. About 2,000 nodes failed colour contrast, nearly all from one token: tertiary text `ink-3`
(#8a867e, 3.1–3.6:1). The `ai` green, `you` blue and `warn` orange also failed on their own tints. Also: list
markup inside a tablist, dots with `aria-label` and no role, two unlabelled selects and two textareas, nine
scrollable regions without keyboard access, and faint (50% opacity) bars in the genui lab.

Fixes: `ink-3` #6d6a63, `ai` #0c6e56, `you` #1251cd, `warn` #a3370a (each the smallest darkening in its own hue that
clears 4.5:1 on its darkest tint), `tabIndex={0}` on scrollable regions (including the lab kit's `Code` block),
labels, `role="img"`, and dashed outlines for faint bars. All 9 pages now pass.

## Consequences

- Every new lab must set its base, register its path and pass the audit (track playbook).
- The voice lab is 64 MB (ONNX runtime and model) and its model file is gitignored, so a CI build must fetch it;
  check the host's per-file limit before deploying.
- An automated audit catches a third to half of issues; keep the manual Chrome check.
- Pending decisions (Phase B, need accounts): Git host and CI, static host and domain, analytics, email list.
  Inform's recommendations are GitHub + Actions, Cloudflare Pages, Cloudflare Web Analytics and Buttondown.
- Deferred: assay explainers (Inform pick `explainers`) wait for the explorables track's computed-numbers experiment.
