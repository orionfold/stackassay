/** The pre-rendered stories (ADR 0034), written by `gen:pages` from content/stories into stories.gen.json. */
export interface StoryPage { slug: string; title: string; description: string; head: string; body: string }
export interface StoriesGen {
  stories: StoryPage[]
  index: { head: string; body: string }
}

/**
 * The part of the stories every page's script carries (stories-lite.gen.json): names for the menu and the list the home
 * page's cards are read from. The bodies stay out of it. They are in each story's own HTML, and importing
 * stories.gen.json from a page put all of them, 850 KB, into the script of every page on the site.
 */
export interface StoriesLite {
  stories: Pick<StoryPage, 'slug' | 'title'>[]
  index: Pick<StoriesGen['index'], 'body'>
}

export const storiesLite = (gen: StoriesGen): StoriesLite => ({ stories: gen.stories.map(({ slug, title }) => ({ slug, title })), index: { body: gen.index.body } })
