import { describe, expect, it } from 'vitest'
import { haikuJudge, JUDGE_QUESTION, parsePercent } from './judges'

describe('parsePercent', () => {
  it('reads the first 0–100 integer', () => {
    expect(parsePercent('85')).toBe(0.85)
    expect(parsePercent('100')).toBe(1)
    expect(parsePercent('0')).toBe(0)
    expect(parsePercent('About 7%.')).toBe(0.07)
    expect(parsePercent('no idea')).toBeNull()
  })
})

describe('haikuJudge', () => {
  it('asks the shared question about the transcript', () => {
    const j = haikuJudge('so I was thinking')
    expect(j.prompt).toContain(JUDGE_QUESTION)
    expect(j.prompt).toContain('"so I was thinking"')
  })
})
