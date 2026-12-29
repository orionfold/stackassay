import './no-devtools'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
// The site's whole top menus (stories, card pictures, Pricing), as the hub shows them.
import '@stackassay/hub/site-menus'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
