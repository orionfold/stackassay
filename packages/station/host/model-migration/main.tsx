// The page `swap station` serves on the buyer's machine. Built into the Stack's package (vite.host.config.ts).
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LiveStation } from '../../src/model-migration/live'
import '../host.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LiveStation />
  </StrictMode>,
)
