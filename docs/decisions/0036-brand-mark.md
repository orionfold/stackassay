# 0036. The brand mark: a measured stack with an origami star

- **Status:** Accepted
- **Date:** 2026-11-20

## Context

The site launched with an interim mark (three bars on a dark square), no favicon on the hub, a violet favicon in every
lab (against DESIGN.md's T2), and no assets for social profiles. The X account is live and the share cards
(ADR 0035) needed a mark worth putting on every link preview.

## Options considered

The founder compared the options on a page of SVG marks, each in colour and greyscale, at 512 to 16 px, as favicons
and as X, LinkedIn and app icons:

1. **Gauge** (layers with a measuring bracket), **Hallmark** (an assay stamp with an SA monogram) and **Plates**
   (dimetric plates), then combinations with an isometric gauge (dimension line, caliper, rod, ring).
2. **Plates with a cut** through the top plate (star, check, core sample), showing the plate below.
3. **Plates with an origami star** lying on the top plate, after the Orionfold mark; in Google's primary colours or in
   colours drawn from our own tokens; point up or turned 45 degrees.

Google's exact colours were set aside: they would read as a Google product, wrong for an independent lab.

## Decision

Four plates in the site's 2:1 dimetric projection, stacked into a cube, top to bottom accent blue `#0b63b6`, teal
`#13876d`, ochre `#d4961f` and brick `#b8420f` (tokens `brand-plate-1` to `-4`, from `accent`, `ai` and `warn`), with
a flat white origami star on the top plate turned 45 degrees clockwise, its top arm along the plate's north-east edge.

- One source of truth: `markSvg()` in `packages/lab-kit/src/brand.ts`, plain SVG paths with no fonts or ids.
- `pnpm --filter @stackassay/lab-kit build:brand` writes the favicons (SVG, ICO), Apple touch and PWA icons, the web
  manifest, the press kit at `/brand/` (marks, lockups, greyscale) and the social avatars and banners.
- Every page links the icons and manifest; `check:seo` fails without them; a test fails when the favicons are stale.
- Share cards carry the mark, and tracks show their explainer (ADR 0035, `CARD_VERSION` 2).

## Consequences

- The four plate colours are for the mark only; DESIGN.md says so. The site's one-accent rule stands.
- At 16 px the mark reads as a striped cube; the star needs 32 px or more.
- Changing the mark means editing `brand.ts`, then `build:brand`, `og:cards` and `stories:figures`.
