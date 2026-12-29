import { describe, expect, it } from 'vitest'
import { haikuBarge, BARGE_QUESTION } from './judges'
import { ruleIsBackchannel, UTTERANCES } from './utterances'

describe('utterances', () => {
  it('is balanced with unique ids', () => {
    expect(new Set(UTTERANCES.map((u) => u.id)).size).toBe(UTTERANCES.length)
    expect(UTTERANCES.filter((u) => u.label === 'interrupt').length).toBe(UTTERANCES.filter((u) => u.label === 'backchannel').length)
  })
})

describe('ruleIsBackchannel', () => {
  it('accepts listed phrases and runs of them, whatever the punctuation', () => {
    expect(ruleIsBackchannel('Mm-hm.')).toBe(true)
    expect(ruleIsBackchannel('Okay, yeah.')).toBe(true)
    expect(ruleIsBackchannel('Right, right.')).toBe(true)
    expect(ruleIsBackchannel('Uh huh, yeah')).toBe(true)
  })
  it('stops for anything else', () => {
    expect(ruleIsBackchannel('Wait.')).toBe(false)
    expect(ruleIsBackchannel('Yeah, but what about the price?')).toBe(false)
    expect(ruleIsBackchannel('No, go on.')).toBe(false) // a known miss: the rule cannot use context
  })
})

describe('haikuBarge', () => {
  it('puts the agent sentence, transcript and shared question in the prompt', () => {
    const j = haikuBarge('I found three flights', 'wait')
    expect(j.prompt).toContain('I found three flights')
    expect(j.prompt).toContain('"wait"')
    expect(j.prompt).toContain(BARGE_QUESTION)
  })
})
