// @vitest-environment happy-dom
import { storyOutline, storyOutlineFromText } from '@stackassay/pages'
import { describe, expect, it } from 'vitest'
import { entries } from '../src/entries'

describe('a story’s outline', () => {
  it('reads the same from the article’s text (the build, no DOM) as from the DOM (the browser), for every story', () => {
    const stories = entries().filter((e) => e.page === 'story')
    expect(stories.length).toBeGreaterThanOrEqual(3)
    for (const e of stories) expect(storyOutlineFromText(e.body!), e.file).toEqual(storyOutline(e.body!))
  })
})
