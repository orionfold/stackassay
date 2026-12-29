/** What a captured story figure was drawn from, so a test can tell when a scene or the renderer changed (ADR 0034). */
import { renderScene, type View } from '@stackassay/scenes'
import { EXPLAINERS } from '@stackassay/tracks'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CONTENT } from './compile'
import { REPO } from './refs'

export const FIGURES_MANIFEST = join(CONTENT, 'figures.json')

/** The 3D view is a React component (packages/scenes/src/Scene3D.tsx): its key is the scene plus the component's source. */
export const SCENE3D_SOURCE = join(REPO, 'packages/scenes/src/Scene3D.tsx')

export function figureKey(scene: string, view: string, step: number): string {
  const doc = view === '3d' ? JSON.stringify(EXPLAINERS[scene].scene) + readFileSync(SCENE3D_SOURCE, 'utf8') : renderScene(EXPLAINERS[scene].scene, view as View, { embed: true })
  return createHash('sha256').update(`${step}\n${doc}`).digest('hex').slice(0, 16)
}
