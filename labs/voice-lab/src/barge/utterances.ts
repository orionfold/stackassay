/**
 * Experiment 2 data: things a user says while the voice agent is still talking, hand-labelled by the author.
 *
 * Rubric. `interrupt`: the user wants the agent to stop talking now (to object, correct, ask, redirect, or end it).
 * `backchannel`: the user signals they are listening or agree and does not want the floor; the agent should keep
 * going. The agent's sentence in progress is part of each item, because the same word can be either ("no" after
 * "I'll book the 9 am flight" is an objection; "no, go on" is not).
 */
export type BargeLabel = 'interrupt' | 'backchannel'

export interface Utterance {
  id: string
  /** What the agent was saying when the user spoke. */
  agent: string
  /** What the user said (synthesised to audio, then transcribed by Whisper). */
  user: string
  label: BargeLabel
}

const A = {
  flight: 'I found three flights to Denver on Tuesday. The first leaves at 9 am and costs 240 dollars, the second',
  book: 'I’ll book the 9 am flight and charge it to your card ending in 4411, then send the confirmation to',
  recipe: 'First, preheat the oven to 220 degrees. While it heats, chop the onions finely and',
  bill: 'Your bill went up this month because the promotional discount ended on the first, so the base price is now',
  news: 'The council voted five to two to approve the new bike lanes, which will run along Main Street from',
  steps: 'To reset the router, unplug it for thirty seconds, then hold the button on the back until the light',
}

export const UTTERANCES: Utterance[] = [
  // Backchannels: listening, agreeing, encouraging, mild surprise.
  { id: 'b01', agent: A.flight, user: 'mm-hm', label: 'backchannel' },
  { id: 'b02', agent: A.recipe, user: 'uh-huh', label: 'backchannel' },
  { id: 'b03', agent: A.bill, user: 'yeah', label: 'backchannel' },
  { id: 'b04', agent: A.steps, user: 'right', label: 'backchannel' },
  { id: 'b05', agent: A.news, user: 'okay', label: 'backchannel' },
  { id: 'b06', agent: A.recipe, user: 'sure', label: 'backchannel' },
  { id: 'b07', agent: A.steps, user: 'got it', label: 'backchannel' },
  { id: 'b08', agent: A.bill, user: 'I see', label: 'backchannel' },
  { id: 'b09', agent: A.news, user: 'oh nice', label: 'backchannel' },
  { id: 'b10', agent: A.flight, user: 'yep', label: 'backchannel' },
  { id: 'b11', agent: A.recipe, user: 'mm-hm, go on', label: 'backchannel' },
  { id: 'b12', agent: A.bill, user: 'okay, yeah', label: 'backchannel' },
  { id: 'b13', agent: A.steps, user: 'right, right', label: 'backchannel' },
  { id: 'b14', agent: A.bill, user: 'that makes sense', label: 'backchannel' },
  { id: 'b15', agent: A.news, user: 'oh wow', label: 'backchannel' },
  { id: 'b16', agent: A.flight, user: 'cool', label: 'backchannel' },
  { id: 'b17', agent: A.steps, user: 'alright', label: 'backchannel' },
  { id: 'b18', agent: A.recipe, user: 'uh huh, yeah', label: 'backchannel' },
  { id: 'b19', agent: A.flight, user: 'sounds good', label: 'backchannel' },
  { id: 'b20', agent: A.steps, user: 'yes, keep going', label: 'backchannel' },
  { id: 'b21', agent: A.recipe, user: 'no, go on', label: 'backchannel' },
  { id: 'b22', agent: A.news, user: 'yeah yeah', label: 'backchannel' },
  { id: 'b23', agent: A.news, user: 'interesting', label: 'backchannel' },
  { id: 'b24', agent: A.bill, user: 'oh okay', label: 'backchannel' },
  { id: 'b25', agent: A.recipe, user: 'sure, sure', label: 'backchannel' },
  { id: 'b26', agent: A.news, user: 'ha, nice', label: 'backchannel' },
  { id: 'b27', agent: A.bill, user: 'exactly', label: 'backchannel' },
  { id: 'b28', agent: A.news, user: 'true', label: 'backchannel' },
  { id: 'b29', agent: A.bill, user: 'fair enough', label: 'backchannel' },
  { id: 'b30', agent: A.news, user: 'oh really', label: 'backchannel' },
  // Interruptions: stop, object, correct, ask, redirect.
  { id: 'i01', agent: A.flight, user: 'wait', label: 'interrupt' },
  { id: 'i02', agent: A.book, user: 'stop', label: 'interrupt' },
  { id: 'i03', agent: A.recipe, user: 'hold on', label: 'interrupt' },
  { id: 'i04', agent: A.flight, user: 'sorry, what?', label: 'interrupt' },
  { id: 'i05', agent: A.bill, user: 'no, that’s wrong', label: 'interrupt' },
  { id: 'i06', agent: A.steps, user: 'actually, can we go back', label: 'interrupt' },
  { id: 'i07', agent: A.flight, user: 'wait, which one?', label: 'interrupt' },
  { id: 'i08', agent: A.flight, user: 'yeah but what about the price', label: 'interrupt' },
  { id: 'i09', agent: A.steps, user: 'okay stop, I get it', label: 'interrupt' },
  { id: 'i10', agent: A.flight, user: 'no no, I said Wednesday', label: 'interrupt' },
  { id: 'i11', agent: A.recipe, user: 'can you repeat that', label: 'interrupt' },
  { id: 'i12', agent: A.steps, user: 'hang on a second', label: 'interrupt' },
  { id: 'i13', agent: A.news, user: 'um, excuse me', label: 'interrupt' },
  { id: 'i14', agent: A.bill, user: 'that’s not what I asked', label: 'interrupt' },
  { id: 'i15', agent: A.bill, user: 'right, so how much is it?', label: 'interrupt' },
  { id: 'i16', agent: A.news, user: 'sorry to interrupt', label: 'interrupt' },
  { id: 'i17', agent: A.news, user: 'skip that part', label: 'interrupt' },
  { id: 'i18', agent: A.recipe, user: 'louder please', label: 'interrupt' },
  { id: 'i19', agent: A.news, user: 'wait, when was that?', label: 'interrupt' },
  { id: 'i20', agent: A.book, user: 'nope', label: 'interrupt' },
  { id: 'i21', agent: A.recipe, user: 'pause', label: 'interrupt' },
  { id: 'i22', agent: A.bill, user: 'let me stop you there', label: 'interrupt' },
  { id: 'i23', agent: A.bill, user: 'what do you mean by that', label: 'interrupt' },
  { id: 'i24', agent: A.flight, user: 'okay okay, just book the first one', label: 'interrupt' },
  { id: 'i25', agent: A.steps, user: 'I already tried that', label: 'interrupt' },
  { id: 'i26', agent: A.recipe, user: 'slow down', label: 'interrupt' },
  { id: 'i27', agent: A.recipe, user: 'is that Celsius?', label: 'interrupt' },
  { id: 'i28', agent: A.steps, user: 'go back', label: 'interrupt' },
  { id: 'i29', agent: A.book, user: 'no', label: 'interrupt' },
  { id: 'i30', agent: A.news, user: 'hey', label: 'interrupt' },
]

/**
 * The rule baseline: a fixed list of backchannel phrases, as frameworks do with a minimum-words or ignore-list
 * setting. Anything not on the list stops the agent.
 */
const BACKCHANNELS = new Set([
  'mm-hm', 'mhm', 'mm hmm', 'mm-hmm', 'uh-huh', 'uh huh', 'yeah', 'yep', 'yes', 'right', 'okay', 'ok', 'sure', 'got it', 'i see',
  'cool', 'alright', 'all right', 'nice', 'oh', 'wow', 'oh wow', 'oh okay', 'oh nice', 'exactly', 'true', 'interesting', 'uh', 'um',
])

export function normalise(text: string): string {
  return text.toLowerCase().replace(/[^a-z' -]/g, ' ').replace(/\s+/g, ' ').trim()
}

/** True when every comma- or space-separated chunk is a known backchannel phrase (e.g. "okay, yeah", "right right"). */
export function ruleIsBackchannel(transcript: string): boolean {
  const t = normalise(transcript)
  if (!t) return true
  if (BACKCHANNELS.has(t)) return true
  const words = t.split(' ')
  for (let i = 0; i < words.length; ) {
    const two = `${words[i]} ${words[i + 1] ?? ''}`.trim()
    if (i + 1 < words.length && BACKCHANNELS.has(two)) i += 2
    else if (BACKCHANNELS.has(words[i])) i += 1
    else return false
  }
  return true
}
