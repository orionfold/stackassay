# 0023. Hero: an isometric map of the tracks and their themes

- **Status:** Accepted (2026-11-18)
- **Date:** 2026-11-18

## Context

The home hero showed the tracks as plain blocks whose height was their experiment count, with no relationships
between them. The founder asked:

- whether isometric or 3D suits the hero, given the flows between tracks;
- what would grab attention and lead to a call to action;
- that the explainer improvements (ADR 0022) be applied.

## Options considered

1. **3D (three.js):** striking. But it puts about 600 KB of script and a WebGL context in front of the first page's
   first paint, slows the main content, costs battery on phones, and its interaction (orbiting) is something to
   explore rather than a call to action.
2. **Isometric SVG:** renders instantly and crisply, is accessible and auditable, and matches the explainers. Motion
   can carry meaning rather than decoration.

## Decision

Option 2: `apps/hub/src/HeroMap.tsx`.

**The map.**
- Each track is an iso glyph that signifies it, from the explainer glyph set (`isoGlyph`, `GLYPH_CSS` exported by
  `@stackassay/scenes`):
  - design systems: component cubes;
  - explorables: a document;
  - generative UI: a screen;
  - browser use: a browser;
  - agent harnesses: a sandbox;
  - agents and bots: an agent;
  - voice: a person;
  - System One: a model chip.
- Related tracks sit together, 30% wider than the explainers' spacing.
- Each glyph is a link to its assay page, labelled with its name and experiment count.

**Links.**
- Each cross-track theme (`THEMES`) links its tracks to the theme's best-connected track.
- Links are routed along the floor axes, and never turn on another track's cell: a free elbow is used, or else the
  lane between columns.
- A seventh theme, "Give the model a grammar, not a blank page", brings in design systems and explorables. Its numbers
  come from those tracks.

**Motion with meaning.**
- The themes cycle every 4.5 s. Each lights its tracks with flowing dashed arrows, dims the rest to 55%, and names
  itself in a caption with a link to the findings.
- Hovering or focusing a track pauses the cycle and shows that track's headline, its partner tracks and its own
  links, with "Read the assay" and "Open the lab".
- Accessibility (WCAG 2.2.2): a pager picks a theme, a pause button stops the cycle, and nothing moves under reduced
  motion.

**Removed:** the old block hover lift (catalogued tell T17).

## Consequences

- The hero tells the lab's story (findings that hold across tracks) and offers three ways in: the hero's buttons, a
  track's assay, and the findings page.
- The placement table (`PLACE`) needs an entry when a track is added. Until then the track lands in a fallback row
  below the others.
- Themes drive the links, so a track with no shared theme has no links. Every current track has at least one.
