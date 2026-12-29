/**
 * Lab stories as books: an EPUB and a PDF per Track to Stack story, with the Stack's spec and the track's research as
 * appendices. The public site gives them behind the newsletter form (/books/<slug>/); a licensed Assay Platform
 * downloads them from the fulfilment Worker with its licence file, no form. Book files never ship in the site build.
 *
 * `BOOKS` is the hand-written list; `books.gen.json` (written by the hub's gen:pages) adds what the build derives:
 * contents, word and figure counts, dates and version from the story.
 */
import gen from './books.gen.json'

export interface BookDef {
  /** The book's id and its landing page, /books/<slug>/: the Stack's id, or `assay-platform`. */
  slug: string
  /** The lab story it is made from (apps/hub/content/stories/<story>.md). */
  story: string
  /** The Stack's name, the book's title. */
  title: string
}

export const BOOKS: BookDef[] = [
  { slug: 'agent-harnesses', story: 'harness-bench-to-stack', title: 'Agent harnesses' },
  { slug: 'software-factories', story: 'factory-lab-to-stack', title: 'Software factories' },
  { slug: 'agent-simulation', story: 'simulated-customers-to-stack', title: 'Agent simulation' },
  { slug: 'assay-platform', story: 'lab-to-platform', title: 'Assay Platform' },
  { slug: 'model-migration', story: 'model-migration-to-stack', title: 'Model migration' },
]

export const BOOK_FORMATS = ['epub', 'pdf'] as const
export type BookFormat = (typeof BOOK_FORMATS)[number]

export interface BookChapter { title: string; appendix: boolean }

export interface Book extends BookDef {
  /** The story's title, the book's subtitle. */
  subtitle: string
  /** One or two sentences for the landing page and the card. */
  description: string
  abstract: string
  keyFindings: string[]
  date: string
  updated: string
  version: number
  contents: BookChapter[]
  words: number
  figures: number
  tables: number
  /** Public cover images under the site root. */
  cover: string
  cover3d: string
}

export const BOOKS_GEN = gen as Book[]

export const bookFile = (slug: string, format: BookFormat) => `${slug}.${format}`
export const bookPath = (slug: string) => `/books/${slug}/`

/** Small words stay lower case inside a title (Chicago style), unless they start it. */
const SMALL = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'nor', 'for', 'of', 'to', 'in', 'on', 'at', 'by', 'with', 'as', 'vs'])

/** A book title in title case, as the cover sets it: "Agent harnesses" becomes "Agent Harnesses". Pure. */
export const titleCase = (title: string) =>
  title
    .split(' ')
    .map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')

/** Product names keep their capitals inside a sentence (chapter headings stay sentence case). */
const PROPER = ['Assay Platform', 'Stack Assay']

/** A title as it reads mid-sentence: "agent harnesses", but "Assay Platform". Pure. */
export const inSentence = (title: string) => (PROPER.some((p) => title.startsWith(p)) ? title : title.charAt(0).toLowerCase() + title.slice(1))

/** The book's title wherever it appears (cover, card, page, email): title case, "The Agent Harnesses Lab Book". Pure. */
export const bookName = (title: string) => `The ${titleCase(title)} Lab Book`

/* The lab books' public copy (scored with the messaging check, business OS scorecards 2026-11-26), shared by the site
   and Assay Platform so the two pages read the same. */

export const BOOKS_TITLE = 'Lab books'
export const BOOKS_LEDE = 'Each Track to Stack story as a book to keep. What our lab measured, what won and what it cost per solved task, as an EPUB for Apple Books or Kindle and a PDF to print.'

export const bookHeadline = (b: Pick<Book, 'title'>) => bookName(b.title)

/** "the Stack's full spec" or, for a book on several Stacks, "every Stack's spec"; same for tracks. */
function appendixLine(b: Book): string {
  const apps = b.contents.filter((c) => c.appendix).map((c) => c.title)
  const stacks = apps.filter((t) => / Stack$/.test(t)).length
  const tracks = apps.filter((t) => / track$/.test(t)).length
  return `${stacks > 1 ? 'the spec of every Stack' : 'the Stack’s full spec'} and ${tracks > 1 ? `the research of ${tracks} tracks` : 'the track’s research'}`
}

export function bookLede(b: Book): string {
  return `Read the whole assay before you build on it yourself, with every figure and table, ${appendixLine(b)}, as an EPUB for Apple Books or Kindle and a PDF to print.`
}

