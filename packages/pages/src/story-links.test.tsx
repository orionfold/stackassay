import { STACKS } from '@stackassay/tracks'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BOOKS } from './books'
import { bookForStack, bookForTrack, StoryAndBook } from './StoryLinks'

describe('the story and book block on Stack and track pages', () => {
  it('finds a book for every Stack, from its own page and from its track', () => {
    for (const s of STACKS) {
      const def = BOOKS.find((b) => b.slug === s.id)
      expect(def, `${s.id} has no book in BOOKS`).toBeDefined()
      expect(bookForStack(s.id)?.story, s.id).toBe(def!.story)
      expect(bookForTrack(s.track)?.slug, s.track).toBe(s.id)
    }
  })
  it('links the story and the book', () => {
    for (const s of STACKS) {
      const book = bookForStack(s.id)!
      const html = renderToStaticMarkup(<StoryAndBook book={book} on="stack" headingClass="" />)
      expect(html, s.id).toContain(`/stories/${book.story}/"`)
      expect(html, s.id).toContain(`/books/${book.slug}/"`)
    }
  })
  it('has no book for a track without a Stack', () => {
    expect(bookForTrack('no-such-track')).toBeUndefined()
  })
})
