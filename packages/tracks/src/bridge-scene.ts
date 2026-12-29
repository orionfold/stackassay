import type { Scene } from '@stackassay/scenes'
import data from './bridge-scene.gen.json'

/**
 * How a brief's claim gets checked, as a stepped scene (ADR 0013 grammar): a source to a brief, a brief to what a
 * model does by itself, and from there to what the lab publishes and ships. Every number in it is counted from the
 * data behind What AI can do. Written from the lab's own record; never edited by hand.
 */
export const BRIDGE_SCENE = data as unknown as Scene
