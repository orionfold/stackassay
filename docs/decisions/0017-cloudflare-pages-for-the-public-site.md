# 0017. Cloudflare Pages for the public site

- **Status:** Accepted (2026-11-17). Config is written; the account, project, token and DNS are the founder's to create
- **Date:** 2026-11-17

## Context

`pnpm build:site` (ADR 0014) produces one static site: the hub at `/` and each lab under `/labs/<slug>/`, all in
Scripted mode, with no model calls. It needs a host at stackassay.com, which the founder owns (ADR 0008). Options are
in `packages/inform/src/dogfood/to-be.ts` (pick `site`).

## Options considered

1. **Cloudflare Pages**: free static hosting on a global CDN, with Workers and R2 next door for Stage 1. It ties
   any small server code to Cloudflare's runtime.
2. **Vercel**: the smoothest Vite deploys and preview URLs, but usage-based pricing grows with traffic and seats.
3. **GitHub Pages**: free and next to the code, but static only, so Stage 1 needs a second platform.

## Decision

Cloudflare Pages, project `stackassay` (`wrangler.toml`, output `site/dist`). CI deploys the site with
`cloudflare/wrangler-action` (Wrangler 4). Pushes to `main` go to production. Pull requests from branches in the repo
get preview URLs. The deploy needs `secrets.CLOUDFLARE_API_TOKEN` (Pages: Edit) and `secrets.CLOUDFLARE_ACCOUNT_ID`.

**Per-file limit.** Pages rejects files over 25 MiB. The voice lab shipped two ONNX Runtime WASM builds: a WebGPU
(jsep) build from our `onnxruntime-web` import (29.5 MB) and an asyncify build from the copy bundled with
transformers.js (26.9 MB). Both were over the limit. The lab now:

- imports `onnxruntime-web/wasm`;
- aliases transformers' `onnxruntime-web/webgpu` to that build, with `dedupe` in `labs/voice-lab/vite.config.ts`.
  The lab only uses transformers' Whisper feature extractor, never its sessions.

Sharing one runtime has a catch. On import, transformers sets `env.wasm.wasmPaths` to cdn.jsdelivr.net whenever it's
unset, so the lab would fetch the runtime from a third party. `loadSmartTurn` now pins `wasmPaths` to the bundled
file (`?url` import). A probe page built from the production bundle confirmed it: the WASM, the model and the script
all came from the site, results matched the earlier build exactly, and inference was faster. `audit:site` can't catch
a regression here because it never starts Smart Turn.

The site now ships one 14.8 MB WASM file, and the voice bundle fell from 1.8 MB to 1.37 MB. `pnpm check:site` fails
the build if any file goes over 25 MiB or the site goes over 20,000 files.

## Consequences

- The founder creates the Cloudflare account and the Pages project, then points stackassay.com at it in DNS.
- Stage 1 downloads (trace bundles) can go to R2 on the same account. That choice is still open.
- If a lab adds GPU inference later, the WebGPU runtime is over the limit. Serve it from R2 or split it.
- Security headers (`_headers`, CSP) aren't set yet. Add them before launch, and check them against the sandboxed
  srcdoc frames in genUI and design systems.
