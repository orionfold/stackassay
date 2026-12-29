import data from './stories.gen.json'

/**
 * The lab stories as Assay Platform shows them (founder, 2026-11-25): the list and each story's body, pre-rendered by
 * the hub's gen:pages (ADR 0034) and written here by its data build, so Platform reads them offline. Import it lazily;
 * it is the stories' full text.
 */
export interface PlatformStory {
  slug: string
  title: string
  description: string
  body: string
}
export const STORIES: { index: { body: string }; stories: PlatformStory[] } = data
