import type { Entry } from '../../src/entries'
import { isPublic, pagePath } from '../../src/seo'

/** The public pages' paths for the sitemap: not founder-only, not Platform-only, not the 404 page. */
export function publicPaths(list: Entry[]): string[] {
  return list.filter(isPublic).map((e) => pagePath(e.file))
}
