/** The one question every transcript judge gets in Experiment 1, worded identically. */
export const JUDGE_QUESTION =
  'Has the speaker finished their turn, meaning they have said what they wanted to say for now and a voice assistant should start replying? Answer no if they stopped mid-sentence or mid-thought and will probably keep talking.'

export function judgeState(transcript: string): string {
  return `Live speech-to-text of what a user has said to a voice assistant so far. The user has just paused.\nTranscript: "${transcript}"`
}

/** Haiku gets the same state and question and returns a percentage, so all three judges yield P(finished). */
export function haikuJudge(transcript: string): { system: string; prompt: string } {
  return {
    system: 'You judge turn-taking for a voice assistant. Reply with only an integer from 0 to 100: the probability, in percent, that the answer to the question is yes.',
    prompt: `${judgeState(transcript)}\n\nQuestion: ${JUDGE_QUESTION}`,
  }
}

/** First integer 0–100 in the reply, as a probability; null if none. */
export function parsePercent(text: string): number | null {
  const m = text.match(/\b(100|[1-9]?[0-9])\b/)
  return m ? Number(m[1]) / 100 : null
}
