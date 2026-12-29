import { describe, expect, it } from 'vitest'
import { joinPath, validFile, matchOptions, optionPrice, rangeAt, rangeText, rangeZone, type ModelOption } from './controls'
import { activeWords, listWords, monthWords, spendMoney } from './spend'

describe('the shared spend line', () => {
  const cap = { capUsd: 20, isDefault: true, countedUsd: 0.15, state: 'ok' as const }
  it('says the month against the one cap and names the providers the spend went to, or those with a key when nothing is counted', () => {
    expect(monthWords({ cap, providers: [{ id: 'a', label: 'OpenRouter', countedUsd: 0.14 }, { id: 'b', label: 'OpenAI API', countedUsd: 0 }, { id: 'c', label: 'Anthropic API', countedUsd: 0.01 }] })).toBe('$0.15 of $20.00 on OpenRouter and Anthropic API')
    expect(monthWords({ cap, providers: [{ id: 'a', label: 'OpenRouter', countedUsd: 0, hasKey: true }] })).toBe('$0.15 of $20.00 on OpenRouter')
    // A provider with a key and nothing counted is not named beside one the month's spend went to.
    expect(monthWords({ cap, providers: [{ id: 'a', label: 'OpenRouter', countedUsd: 0.15, hasKey: true }, { id: 'g', label: 'Gemini API', countedUsd: 0, hasKey: true }] })).toBe('$0.15 of $20.00 on OpenRouter')
    expect(monthWords({ cap, providers: [{ id: 'a', label: 'OpenRouter', countedUsd: 0 }] })).toBeNull()
    expect(listWords(['A', 'B', 'C'])).toBe('A, B and C')
  })
  it('names the model answering now, a sign-in as not counted, and keeps an amount under a cent visible', () => {
    expect(activeWords({ label: 'OpenRouter', model: 'x/y', counted: true })).toBe('OpenRouter, x/y')
    expect(activeWords({ label: 'Codex', model: '', counted: false })).toBe('Codex, not counted')
    expect(spendMoney(0.0005)).toBe('$0.0005')
    expect(spendMoney(1.239)).toBe('$1.24')
  })
})

describe('a number with a range', () => {
  it('places a value on the track and under one of the three guide lines', () => {
    expect(rangeAt(4, 1, 20)).toBeCloseTo(15.79, 1)
    expect(rangeAt(99, 1, 20)).toBe(100)
    expect(rangeAt(5, 5, 5)).toBe(0)
    expect([rangeZone(2, 4), rangeZone(4, 4), rangeZone(9, 4)]).toEqual(['low', 'mid', 'high'])
    expect(rangeText(4000)).toBe('4,000')
    expect(rangeText(0.5)).toBe('0.5')
  })
})

describe('the model selector', () => {
  const options: ModelOption[] = [
    { value: 'old', name: 'old', group: 'Roles in this repo', detail: 'gpt-5-mini at OpenAI API', inPerM: 0.25, outPerM: 2 },
    ...Array.from({ length: 9 }, (_, i) => ({ value: `openai/m-${i}`, name: `openai/m-${i}`, group: 'OpenRouter', inPerM: 0.1, outPerM: 0.6 })),
    { value: 'anthropic/claude-haiku-5.5', name: 'anthropic/claude-haiku-5.5', group: 'OpenRouter' },
  ]
  it('shows a few of each group until something is typed, then every option holding each word', () => {
    expect(matchOptions(options, '').map((o) => o.value)).toEqual(['old', 'openai/m-0', 'openai/m-1', 'openai/m-2', 'openai/m-3', 'openai/m-4', 'openai/m-5'])
    expect(matchOptions(options, 'haiku').map((o) => o.value)).toEqual(['anthropic/claude-haiku-5.5'])
    expect(matchOptions(options, 'openai api').map((o) => o.value)).toEqual(['old'])
    expect(matchOptions(options, 'no such model')).toEqual([])
    expect(matchOptions(options, 'openai', 3)).toHaveLength(3)
  })
  it('states a list price to the cent, and nothing when none is known', () => {
    expect(optionPrice(options[1])).toBe('$0.10 in, $0.60 out')
    expect(optionPrice({ inPerM: 0.825, outPerM: 4.125 })).toBe('$0.825 in, $4.125 out')
    expect(optionPrice(options[10])).toBe('')
  })
})

describe('the folder picker', () => {
  it('joins a name to a path from the root', () => {
    expect(joinPath('', 'conf')).toBe('conf')
    expect(joinPath('conf', 'cases')).toBe('conf/cases')
  })
  it('marks the files a setting reads by their ending, and no file when it names none', () => {
    expect(validFile('tools.json', ['.json'])).toBe(true)
    expect(validFile('Tools.JSON', ['.json'])).toBe(true)
    expect(validFile('notes.md', ['.json', '.jsonl'])).toBe(false)
    expect(validFile('a.jsonl', ['.json', '.jsonl'])).toBe(true)
    expect(validFile('tools.json')).toBe(false)
  })
})
