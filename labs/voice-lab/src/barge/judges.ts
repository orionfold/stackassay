/** The one question every judge gets in Experiment 2, worded identically. */
export const BARGE_QUESTION =
  'Does the user want the assistant to stop talking now, to object, correct it, ask something or take over? Answer no if they are only showing they are listening or agree (like "mm-hm", "right", "go on") and the assistant should keep talking.'

export function bargeState(agent: string, transcript: string): string {
  return `A voice assistant is speaking. While it was saying: "${agent}…", the user said (live speech-to-text): "${transcript}"`
}

export function haikuBarge(agent: string, transcript: string): { system: string; prompt: string } {
  return {
    system: 'You judge turn-taking for a voice assistant. Reply with only an integer from 0 to 100: the probability, in percent, that the answer to the question is yes.',
    prompt: `${bargeState(agent, transcript)}\n\nQuestion: ${BARGE_QUESTION}`,
  }
}
