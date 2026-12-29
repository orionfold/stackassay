/**
 * Keep OpenUI's development Inspect widget (and its "deploy with our CLI" prompt) off our pages. @openuidev/react-lang
 * auto-mounts it in dev unless this flag is set before the package loads, so main.tsx imports this module first.
 */
;(globalThis as Record<symbol, unknown>)[Symbol.for('openui.devtools.autoMount')] = true
export {}
