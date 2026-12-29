import { emptyRead, toggleField } from '@stackassay/lab-kit'
import { IDEAS, matchIdea } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { browserRows, matchField } from './Ideas'

describe('Match on the Ideas listing', () => {
  it('opens the reader’s own field where they named one, and every field where they named more or none we list', () => {
    expect(matchField(['tax'])).toBe('tax')
    expect(matchField(['tax', 'legal-paralegal'])).toBe('all')
    expect(matchField(['no-such-field'])).toBe('all')
  })

  it('puts the briefs for the reader’s field first, and leaves the list alone for a reader who named no field', () => {
    const read = toggleField(emptyRead(), 'tax')
    const rows = browserRows('all', 12, read, false, true)
    const groups = rows.map((i) => matchIdea(i, { fields: ['tax'] }).group)
    expect(groups[0]).not.toBe('outside')
    expect(groups.indexOf('outside')).toBeGreaterThanOrEqual(groups.filter((g) => g !== 'outside').length)
    expect(browserRows('all', 12, emptyRead(), false, true)).toEqual(IDEAS.slice(0, 12))
  })
})
