import data from './idea-sources.gen.json'
import type { IdeaPages } from './ideas'

/**
 * The pages the lab read for each brief's claims, by brief. Kept out of the package's index on purpose: only the
 * site's build reads it (the file per brief, the Markdown copies, the dataset), so no page's script carries it.
 */
export const IDEA_SOURCES = data as Record<string, IdeaPages>
export const ideaPages = (slug: string): IdeaPages => IDEA_SOURCES[slug] ?? {}
