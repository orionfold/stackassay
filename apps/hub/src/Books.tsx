/**
 * Lab books on the site: the shared bodies from @stackassay/pages (BookPages.tsx, also used by Assay Platform) with the
 * site's way to get a book. The EPUB and PDF never ship with the site; the form asks the newsletter Worker to email a
 * link after the double opt-in. Copy scored with the messaging check (business OS scorecards, 2026-11-26).
 */
import { BookForm, BookReady, takeBookClaim } from '@stackassay/lab-kit'
import { useState } from 'react'
import { BookBody, BooksIndexBody } from '@stackassay/pages'
import { bookHeadline, type Book } from '@stackassay/pages/books'
export { bookHeadline }

export function BookPage({ book }: { book: Book }) {
  // Arriving from the confirmation email: swap the form for the download links (the code leaves the URL at once)
  const [claim] = useState(takeBookClaim)
  return (
    <BookBody
      book={book}
      get={
        claim ? (
          <BookReady code={claim} />
        ) : (
          <>
            <h2 className="font-semibold text-ink">Free, by email</h2>
            <p className="mt-1 text-sm text-ink-2">Confirm your address and the link arrives by email. After that, one email per lab story, and you can unsubscribe in one click.</p>
            <div className="mt-3"><BookForm book={book.slug} title={bookHeadline(book)} /></div>
          </>
        )
      }
    />
  )
}

export function BooksIndex() {
  return <BooksIndexBody />
}
