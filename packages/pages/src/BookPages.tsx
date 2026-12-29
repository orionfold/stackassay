/**
 * Lab books as page bodies (ADR 0039): the list at /books/ and a page per book at /books/<slug>/, shared by the site and
 * Assay Platform so the two cannot drift. The app fills `get`, the box that hands the book over: on the site the
 * newsletter form (or the download links after the confirmation email), in Platform the licence downloads.
 * Cover images are site paths under /books/; Platform copies them into its build.
 */
import type { ReactNode } from 'react'
import { BOOKS_GEN, BOOKS_LEDE, BOOKS_TITLE, bookHeadline, bookLede, bookPath, titleCase, type Book } from './books'
import { hubUrl } from './links'

export function BookBody({ book, get }: { book: Book; get: ReactNode }) {
  const story = book.contents.filter((c) => !c.appendix && c.title !== titleCase(book.title) && c.title !== 'Sources')
  const appendices = book.contents.filter((c) => c.appendix)
  return (
    <article className="pb-10">
      <div className="grid items-center gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <img src={book.cover3d} alt={`The cover of ${bookHeadline(book)}: ${book.subtitle}`} width={900} height={1000} className="mx-auto w-full max-w-xs md:max-w-sm" />
        <div>
          <h1 className="font-display text-4xl font-medium leading-tight text-ink sm:text-5xl">{bookHeadline(book)}</h1>
          <p className="mt-4 text-lg text-ink">{book.subtitle}</p>
          <p className="mt-3 text-ink-2">{bookLede(book)}</p>
          <div id="get" className="mt-6 rounded-md border border-line bg-surface p-5">
            {get}
          </div>
        </div>
      </div>

      <section aria-labelledby="inside" className="mt-12 grid gap-8 md:grid-cols-2">
        <div>
          <h2 id="inside" className="font-display text-2xl font-medium text-ink">What is inside</h2>
          <dl className="mt-4 grid grid-cols-3 gap-4">
            <div><dt className="text-sm text-ink-2">Words</dt><dd className="font-mono text-xl text-ink">{book.words.toLocaleString('en-US')}</dd></div>
            <div><dt className="text-sm text-ink-2">Figures</dt><dd className="font-mono text-xl text-ink">{book.figures}</dd></div>
            <div><dt className="text-sm text-ink-2">Tables</dt><dd className="font-mono text-xl text-ink">{book.tables}</dd></div>
          </dl>
          <h3 className="mt-6 font-semibold text-ink">Contents</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-ink-2">
            {story.map((c) => <li key={c.title}>{c.title}</li>)}
          </ol>
          <ol className="mt-2 space-y-1 text-ink-2">
            {appendices.map((c) => <li key={c.title}>{c.title}</li>)}
          </ol>
        </div>
        <div>
          <h2 className="font-display text-2xl font-medium text-ink">Key findings</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-2">
            {book.keyFindings.map((k) => <li key={k}>{k}</li>)}
          </ul>
          <p className="mt-6 text-sm text-ink-2">
            Version {book.version}, updated {book.updated}. Text under CC BY 4.0. Read <a className="text-accent underline" href={hubUrl(`stories/${book.story}/`)}>the story online</a>, or <a className="text-accent underline" href="#get">get the book</a>.
          </p>
        </div>
      </section>
    </article>
  )
}

/** The list of books. `heading` false when the app's shell already shows the page title; `note` follows the lede. */
export function BooksIndexBody({ heading = true, note }: { heading?: boolean; note?: string }) {
  return (
    <div className="pb-10">
      {heading && <h1 className="font-display text-4xl font-medium text-ink sm:text-5xl">{BOOKS_TITLE}</h1>}
      <p className={`${heading ? 'mt-3' : ''} max-w-3xl text-lg text-ink-2`}>{BOOKS_LEDE}{note ? ` ${note}` : ''}</p>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {BOOKS_GEN.map((b) => (
          <li key={b.slug} className="rounded-md border border-line bg-surface p-4">
            <a href={hubUrl(bookPath(b.slug).slice(1))} className="block">
              <img src={b.cover3d} alt="" width={900} height={1000} loading="lazy" className="mx-auto w-full max-w-[14rem]" />
              <h2 className="mt-3 font-semibold text-ink">{bookHeadline(b)}</h2>
            </a>
            <p className="mt-1 text-sm text-ink-2">{b.subtitle}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
