import data from './idea-words.gen.json'

/**
 * What the sources on a brief's rows found, in a few lines per brief: the words under "Can today's AI do this work?"
 * on a brief's page. An AI model wrote each line from the sources behind the brief's rows; a program checked every
 * number, name and quote in it against the source it cites; a second AI model read each line against those sources.
 * A line that stops passing is left out until it is written again, and no line is edited by hand. Data written from
 * the lab's own record; never edited here. A brief no row was matched to has no lines.
 */
export interface IdeaWordsLine {
  /** The line as written and checked. */
  says: string
  /** The rows of What AI can do whose sources the line rests on, in the order it cites them. */
  rows: string[]
  /** The parts of the brief's machine the line names. */
  parts: string[]
}
const WORDS = data as { recordedAt: string; briefs: Record<string, IdeaWordsLine[]> }
export const IDEA_WORDS_RECORDED = WORDS.recordedAt
export const ideaWords = (slug: string): IdeaWordsLine[] => WORDS.briefs[slug] ?? []
