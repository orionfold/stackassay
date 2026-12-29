import { emptyRead, markStory } from '@stackassay/lab-kit'
import { describe, expect, it } from 'vitest'
import { ACCOUNT_STORIES_COPY, yourStories } from './AccountStories'

describe('Your stories, on the account', () => {
  it('lists every story opened, the newest first, and says where the reader stopped', () => {
    const r = markStory(markStory(emptyRead(), 'old', 'p2', 'p1', 1, 4), 'new', 'p1', undefined, 2, 3)
    expect(yourStories(r).map((s) => s.slug)).toEqual(['new', 'old'])
    expect(ACCOUNT_STORIES_COPY.stopped('Part 3. The players', '8 December 2026')).toBe('You stopped in “Part 3. The players” on 8 December 2026.')
    expect(ACCOUNT_STORIES_COPY.card(2, 1)).toBe('2 stories opened, 1 read to the end.')
    expect(ACCOUNT_STORIES_COPY.card(1, 0)).toBe('One story opened.')
  })
})
