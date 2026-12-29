import type { Scene } from '@stackassay/scenes'

/**
 * One stepped explainer per track, written in the explorables scene grammar (ADR 0013) and drawn by
 * @stackassay/scenes. The hub shows it in every view. Numbers in a scene must come from this repo's measured or cited
 * data: each one is listed in `sources` with the file it comes from, so a reader (and a test) can trace it.
 */
export interface Explainer {
  trackId: string
  scene: Scene
  /** Every number or factual claim in the scene, and the repo file (ADR, trace, track data) it comes from. */
  sources: { claim: string; from: string }[]
}
