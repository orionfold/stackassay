import { BRIDGE_ROWS, bridgeTwoPublishers } from '@stackassay/tracks'

/**
 * The title, contents and lede of What AI can do, row by row. Kept apart from the page's body (Bridge.tsx), which
 * carries every citation and is loaded only on that page.
 */
export const BRIDGE_TITLE = 'Can today’s AI do the work? Twelve capabilities, sourced row by row'
export const BRIDGE_CRUMB = 'What AI can do'
export const BRIDGE_NAV = [
  { id: 'how', label: 'How it works' },
  { id: 'map', label: 'The map' },
  { id: 'rows', label: 'Row by row' },
  { id: 'around', label: 'Built around a model' },
  { id: 'demand', label: 'By field' },
  { id: 'sources', label: 'Sources' },
  { id: 'reading', label: 'How to read it' },
]


/** The page's lede, counted from the data. */
export function BridgeLede() {
  const t = bridgeTwoPublishers()
  return (
    <>
      Every idea brief claims that today’s AI can do its core task. This page is where you can check that. It lists {BRIDGE_ROWS.length} things a model does by itself. Each row says how well models do it, where they stop, what gets built around a model to close the gap, and how much that changed the result where someone measured it. Every cell names its sources, and a cell with none stays empty. {t.two} of {t.of} cells have two or more publishers behind them so far.
    </>
  )
}

