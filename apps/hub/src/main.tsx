import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { isLinkPage, loadLinkPage, Page, type PageId } from './pages'

// Each HTML entry (index.html, tracks/<slug>/index.html, findings/index.html…) names its page on #root.
const root = document.getElementById('root')!
// Lab stories arrive pre-rendered inside #root (ADR 0034); keep that HTML so the page renders it inside the shell.
// The build writes the whole page around the article (scripts/prerender.tsx), so there it is read out of the shell.
const prerendered = (root.querySelector('.story-root') ?? root).innerHTML.trim() || undefined
const id = (root.dataset.page ?? 'home') as PageId
const draw = () =>
  createRoot(root).render(
    <StrictMode>
      <Page id={id} slug={root.dataset.slug} prerendered={prerendered} />
    </StrictMode>,
  )
// A role's page needs every line, quote and source of its role. They load here, apart from every other page's script,
// and the page is drawn once they are in, so the markup the build wrote stays up until then.
if (root.dataset.page === 'role')
  void Promise.all([import('@stackassay/tracks'), import('@stackassay/tracks/roles-full')]).then(([t, full]) => t.registerRoleDocs(full.ROLE_DOCS)).finally(draw)
// Account and email read the visitor's link: their code is in before anything is drawn (see loadLinkPage).
else if (isLinkPage(id)) void loadLinkPage(id).then(draw)
else draw()
