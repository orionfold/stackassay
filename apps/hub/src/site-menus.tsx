import { registerSiteMenus, siteUrl } from '@stackassay/lab-kit'
import { bookStories, siteMenuArt } from '@stackassay/pages'
import { BOOKS_GEN } from '@stackassay/pages/books'
import { buildSiteMenus, type MenuStory } from '@stackassay/tracks'

/**
 * The public site's top menus, whole: the research data's menus (`@stackassay/tracks` site-menu) with the stories and
 * one real picture per card (`@stackassay/pages` site-menu-art). The hub and every lab register these
 * (`registerPublicSiteMenus`), so the header is the same on every page of the site. Nothing here loads a story's
 * text: a lab pays only for the menus.
 */

const pictures = siteMenuArt()

/**
 * Register the site's menus in this app. `stories` is the list under Stories: the stories that have a book by
 * default (all of them today; a hub test fails when the hub's own list differs, so the labs never fall behind).
 */
export function registerPublicSiteMenus(stories: MenuStory[] = bookStories()): void {
  registerSiteMenus(
    () => buildSiteMenus({ stories }),
    (menu, key) => {
      // A book's cover is a file on the hub; a lab in dev runs on another port.
      const book = menu === 'stories' ? BOOKS_GEN.find((b) => b.slug === key) : undefined
      if (book) return <img src={siteUrl(`http://localhost:5170${book.cover3d}`)} alt="" loading="lazy" className="mx-auto h-40 w-auto" />
      return pictures(menu, key)
    },
  )
}
