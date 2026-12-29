import { ActionLink, BookForm, bookEndpoint } from '@stackassay/lab-kit'
import { STACKS } from '@stackassay/tracks'
import { BookOpen, Download } from 'lucide-react'
import { BOOKS_GEN, bookName, bookPath, type Book } from './books'
import { hubUrl } from './links'

/**
 * The Track to Stack story and its book, linked from the body of the Stack's page and its track's page (the launch
 * entry points list asks for both). A book's slug is its Stack's id, so the list of books is the map.
 */

/** The book made from a Stack's story, if it has one. Pure. */
export const bookForStack = (stackId: string): Book | undefined => BOOKS_GEN.find((b) => b.slug === stackId)

/** The book for a track: its Stack's. Pure. */
export const bookForTrack = (trackId: string): Book | undefined => {
  const stack = STACKS.find((s) => s.track === trackId)
  return stack && bookForStack(stack.id)
}

const HEADING = { stack: 'The story behind this Stack', track: 'The story of this track' }

export function StoryAndBook({ book, on, headingClass }: { book: Book; on: 'stack' | 'track'; headingClass: string }) {
  // Where the build has the newsletter Worker (the public site), the book is asked for here, by email; an app without
  // it (Assay Platform) links the book's page.
  const byEmail = Boolean(bookEndpoint())
  return (
    <div className={`grid ${on === 'stack' ? 'max-w-6xl ' : ''}items-center gap-x-8 gap-y-4 rounded-md border border-line bg-surface px-6 py-6 sm:grid-cols-[7rem_minmax(0,1fr)]`}>
      {/* The standing cover: the one image of a book that Assay Platform carries too. */}
      <img src={book.cover3d} alt={`The cover of ${bookName(book.title)}`} width={900} height={1000} loading="lazy" className="hidden w-28 sm:block" />
      <div>
        <h2 className={headingClass}>{HEADING[on]}</h2>
        <p className="mt-2 max-w-3xl text-[17px] leading-snug text-ink">{book.subtitle}</p>
        <p className="mt-2 max-w-3xl text-[16px] text-ink-2">
          The long read covers the trend, who makes what, what the research says and what each experiment found, so you can see how the Stack’s defaults were set. It is also a book to keep, as an EPUB and a PDF.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <ActionLink href={hubUrl(`stories/${book.story}/`)} icon={BookOpen}>
            Read the story
          </ActionLink>
          {!byEmail && (
            <ActionLink href={hubUrl(bookPath(book.slug).slice(1))} icon={Download}>
              Get the book
            </ActionLink>
          )}
        </div>
        {byEmail && (
          <div className="mt-4 max-w-md">
            <p className="mb-2 text-[15px] text-ink-2">
              Or get {bookName(book.title)}, free by email. <a href={hubUrl(bookPath(book.slug).slice(1))} className="text-accent underline underline-offset-2">See what is inside</a>.
            </p>
            <BookForm book={book.slug} title={bookName(book.title)} idPrefix={`story-links-${book.slug}`} place={`${on}-page`} />
          </div>
        )}
      </div>
    </div>
  )
}
