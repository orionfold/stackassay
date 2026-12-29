/**
 * The scene grammar and its renderer (explorables track, ADR 0013): a model or an author writes a Scene as JSON, and
 * renderScene draws it as one self-contained, accessible HTML document in four views. The 3D view is a React
 * component on its own entry (`@stackassay/scenes/3d`) so three.js loads only where it is used.
 */
export * from './grammar'
export * from './check'
export * from './render'
export * from './blueprint'
export { renderSceneV1 } from './render-v1'
export { REFERENCE_SCENE } from './reference'
