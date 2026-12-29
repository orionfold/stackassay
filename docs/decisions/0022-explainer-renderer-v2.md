# 0022. Explainer renderer v2

- **Status:** Accepted (2026-11-18)
- **Date:** 2026-11-18

## Context

The founder reviewed the hub's explainers, which are drawn by `@stackassay/scenes` (ADR 0013, 0015):

- **Isometric:** every entity was the same block, labels were hidden behind the blocks in front, and flows were dots
  moving along links, which read as "gamey".
- **Flat 2D:** it had the same problems.
- **3D:** it looked like the isometric view, and nothing on screen said it could be rotated.
- **Layout:** the narration column cramped the diagram.
- **Palette:** it still used the old cream and violet colours.

Research drew mainly on IBM Design Language's isometric and technical-diagram guides, practitioner sources and
Tversky et al. (2002). It recommended:

- one projection, with every vertex on the grid;
- three value steps per entity, top lightest;
- a heavy silhouette with light or no inner edges;
- one corner style;
- a few primitives on one footprint, with an icon on a face;
- upright labels in front of each entity, drawn in a top layer;
- links routed along the two floor axes with rounded elbows;
- showing each step as a change of state, with the rest dimmed;
- fitting the view to the content.

The research advised against looping motion. The founder asked for flowing dashed lines instead of dots.

## Decision

Rewrite `packages/scenes/src/render.ts` as v2, and freeze v1 as `render-v1.ts` (`renderSceneV1`).
- Explorables Experiments 1 and 2 recorded and measured v1, and their trace tests re-render byte for byte.
- The recorder and the view-size measurement keep using v1.
- Everything live (the hub, the lab's views, the explainer checks) uses v2.

**Isometric (2:1 dimetric).**
- **Glyphs:** each kind maps to a primitive (prism, slab, two-unit rack, cylinder, stacked cylinder, person, upright
  frame, wire box, queue) and a 2D icon drawn onto its top or front face (chip, loop, gear, check, shield, browser,
  document, database, rack and others).
- **Colour:** seven tonal families with no violet; top, left and right faces step down in value.
- **Line weight:** a 1.4 px dark silhouette, faint inner edges, and one soft ground shadow per glyph instead of
  floor tiles.
- **Labels:** upright, in a layer above every glyph, nudged down with a leader line when they collide. Link and flow
  labels sit in the top layers too.
- **Links:** routed columns-first along the floor axes, with rounded elbows, trimmed so arrowheads show.
- **Flows:** the current step's flows are dashed lines in their flow colour and dash style that move toward the
  destination, with an arrowhead. Unrelated links and entities dim to 38%. The dashes stand still under
  `prefers-reduced-motion`. A legend explains the line styles.
- **Fit:** the view box fits glyphs, badges and labels, not the empty grid.

**Flat 2D.** The same layout seen from above: each entity is its icon on a tinted tile, with the same routed flows,
labels and dimming.

**Sequence and charts.** Unchanged in structure, restyled to the site palette.

**Document and layout.**
- The diagram is the hero, with narration in a 290 px column at 980 px and up, stacked below that.
- Chapter labels are sentence case.
- `renderScene(scene, view, { embed: true })` drops the page header and the outer borders inside the hub's panel.
- The document posts its content height, so the hub sizes the iframe with no inner scroll.

**3D view.**
- 3D versions of the same glyphs, under a low perspective camera.
- A slow turntable spin on open that stops at the first interaction and never runs under reduced motion.
- A compact navigation dial in the corner, map-style:
  - chevrons on a ring rotate and tilt (click for one step, hold to keep turning);
  - drag around the ring to spin;
  - a needle on the ring follows the camera;
  - the centre resets;
  - a + and − pill zooms;
  - arrow keys, + and −, and Home work when the dial has focus.
- Wheel and pinch zoom only after the scene is clicked or tapped, so the canvas never takes over page scrolling.
- Flows as dashed tubes with travelling stripes and an arrowhead cone.
- Labels stay upright DOM elements.

## Consequences

- Explainers show what each part is and never hide a label. Every diagram view now matches DESIGN.md.
- The animation goes against the research on one point: dashes loop while a step is shown. We limit them to the
  current step's paths, dim everything else, and stop them under reduced motion. If people find the motion
  distracting, switch to a single draw-on per step.
- Re-recording explorables Experiment 1 on v2 would measure the new renderer's WCAG pass rate and fact rate. Until
  then the lab reports v1's numbers, labelled as such.
- Glyph spacing assumes one entity per cell. Dense scenes can still put a badge over a neighbour's label; extend the
  collision pass to badges if that shows up.
