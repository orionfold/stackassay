import { BOOKS_GEN } from '@stackassay/pages/books'
import type { MenuStory } from '@stackassay/tracks'
import { registerPublicSiteMenus } from './site-menus'
import storiesData from './stories/stories-lite.gen.json'
import type { StoriesLite } from './stories/types'

/**
 * The hub's top menus: the site's menus (site-menus.tsx, which every lab registers too) with every story the hub
 * has, each under its book's short title when it has one.
 */
export const hubMenuStories: MenuStory[] = (storiesData as StoriesLite).stories.map((s) => {
  const book = BOOKS_GEN.find((b) => b.story === s.slug)
  return { slug: s.slug, name: book?.title ?? s.title, headline: book?.subtitle ?? s.title, book: book?.slug }
})

registerPublicSiteMenus(hubMenuStories)
