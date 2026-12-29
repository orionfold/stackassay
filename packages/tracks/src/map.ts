/**
 * Where each track sits on the isometric track map (grid column, row) and the glyph that signifies it (ADR 0023).
 * Related tracks sit together. The hub's hero and Assay Platform's Home draw the same map from this table.
 */
export const TRACK_PLACE: Record<string, { c: number; r: number; kind: string }> = {
  'design-systems': { c: 0, r: 0, kind: 'queue' },
  explorables: { c: 1, r: 0, kind: 'page' },
  'agent-harnesses': { c: 2, r: 0, kind: 'sandbox' },
  'generative-ui': { c: 1, r: 1, kind: 'client' },
  'browser-use': { c: 2, r: 1, kind: 'browser' },
  'agents-and-bots': { c: 3, r: 1, kind: 'agent' },
  'full-duplex-voice': { c: 1, r: 2, kind: 'user' },
  'system-one-models': { c: 2, r: 2, kind: 'model' },
  'software-factories': { c: 0, r: 1, kind: 'worker' },
  'agent-simulation': { c: 0, r: 2, kind: 'simulator' },
  'model-migration': { c: 3, r: 2, kind: 'gate' },
}

/** A track's place, or a spare cell below the map for a track not yet placed (the `i`th track in research order). */
export function trackPlace(id: string, i: number): { c: number; r: number; kind: string } {
  return TRACK_PLACE[id] ?? { c: i % 4, r: 3 + Math.floor(i / 4), kind: 'service' }
}
