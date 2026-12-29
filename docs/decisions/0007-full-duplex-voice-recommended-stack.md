# 0007. Full-duplex voice recommended stack

- **Status:** Proposed (research verified and lab measured 2026-11-17)
- **Date:** 2026-11-17

## Context

This is track 5 of the recommended-stack research. Full-duplex voice means the agent listens while it speaks: it
knows when a person has finished rather than paused, tells "mm-hm" from "stop", and survives a change of mind
mid-task. In 2026 the field split into fast talkers that own timing and slower thinkers that own reasoning and
tools. Hosted speech-to-speech models reason well at 0.6–1.3 s to first audio, and open full-duplex models answer
in about 200 ms but reason poorly. Benchmarks find backchannels near zero and tool use under interruption unsolved.

- Research (verified against primary sources): [`docs/research/full-duplex-voice.md`](../research/full-duplex-voice.md)
- Data: [`packages/tracks/src/full-duplex-voice.ts`](../../packages/tracks/src/full-duplex-voice.ts)
- Lab: [`labs/voice-lab`](../../labs/voice-lab) (port 5177)

## Options considered

1. **Conversation architecture:** a cascade with a turn model, a talker over a thinker, end-to-end full-duplex,
   or turn-based speech-to-speech.
2. **Where audio runs:** a hosted model over WebRTC, a self-hosted framework, in the browser, or by phone (SIP).

## Decision (proposed)

| Dimension | Pick | Confidence |
| --- | --- | --- |
| Runtime | A browser tab with getUserMedia, echo cancellation and the turn detector on the device; LiveKit Agents or Pipecat server for production | medium |
| Contract | An event stream with explicit `turn_end` and `interrupted` events, and every tool call cancellable | high |
| Execution | Talker/thinker: a talker answers within a second; the thinker runs tools behind it and cancels on interruption | medium |
| Protocol | WebRTC client to server, WebSocket server to model, SIP for phone, MCP for tools | medium |
| Safety | AI disclosure; consent for cloned voices and outbound AI-voice calls; spoken read-back before consequential tools; never commit on a request the user has since changed | medium |
| Model | An audio turn detector (Smart Turn) for end of turn; a model on the transcript only for barge-in; Claude as the thinker | medium |
| Differentiator | Interruption-aware task sync: nothing lost, no orphaned tool calls | bet |

## Evidence from the experiments (2026-11-17)

Model spend for the whole track was about $0.10 through OpenRouter. Smart Turn and Whisper ran on this machine's CPU.

| Experiment | Result |
| --- | --- |
| 1 · Turn end | Data: 538 English human recordings from Pipecat's held-out Smart Turn v3.2 test set (CC BY 4.0, one of ten shards): 277 finished turns, 261 mid-thought pauses. **Smart Turn v3.2**: 95.9% right, 5.4% of mid-thought pauses answered, 2.9% of finished turns left waiting, ≈0.10 s per decision on one CPU thread. This independently reproduces the vendor's 94.3% English figure. **Transcript judges** (Whisper base.en, then the same question): Jev 1.14 83.8% (27.2% cut-offs, 0.17 s), Luna Decisions 83.6% (28.4%, 0.29 s), Haiku 5.5 82.7% (33.3%, 0.90 s). Raising their threshold to 0.7 trades cut-offs for waiting (Jev: 17.6% cut-offs, 21.7% left waiting). Smart Turn plus Jev on uncertain clips (5% of them): 96.1%, within noise of Smart Turn alone. |
| 2 · Barge-in | 60 hand-labelled utterances spoken over the agent (30 backchannels, 30 interruptions), synthesised with 8 macOS voices and transcribed by Whisper. A phrase list never talked over an interruption but stopped for 43% of backchannels (78% accuracy). Haiku 95% (≈1.1 s), Luna 93% (3 failed calls), Jev 92% (≈0.18 s). Whisper misheard many one- and two-word utterances ("no" → "low", "yeah" → "See ya!"), which drove most model errors. |
| 3 · Talker and thinker | 8 spoken tasks with mock tools, 6 with a change of mind 0.6 s into the first tool; 4 setups × 3 runs (96 runs) with Haiku 5.5. **Change waits for the turn:** 15 of 18 changed runs executed a stale action before fixing it (a table booked for four then six, the "10 minutes late" text sent, a meeting moved twice). **Change cancels:** no stale actions in any run; every final action right. **Time to first words:** 6.5–7.7 s of silence without a talker; 0 s with a canned acknowledgement; ≈0.7 s with a Haiku talker. |
| 4 · Latency | Budget from the medians: silence timeout (0.8 s) + batch Whisper (0.40 s) + Haiku reply (0.72 s) ≈ 1.9 s; Smart Turn (0.2 s gate + 0.10 s) + streaming transcript + reply ≈ 1.0 s; Smart Turn + instant acknowledgement ≈ 0.3 s. Smart Turn also runs in the tab (onnxruntime-web, one thread, ≈0.2 s). The live loop (mic, Smart Turn, on-device Web Speech, Haiku, speech synthesis) is built; timings with a real speaker are still to be collected. |
| 5 · Consent | A scripted gate: disclosure, consent to use another person's voice, the called party's prior consent for AI-voice calls, and spoken read-back before acting. It encodes the cited sources and is not legal advice. |

What this changes:

- **Use an audio model for end of turn, not an LLM reading the transcript.** The transcript loses the prosody
  that tells a pause from an ending. On the same clips, the 8M-parameter audio model cut people off five times
  less often, faster and for free.
- **Use a model for barge-in, but expect recognition to be the weak link.** A phrase list is safe but stops for
  half of all backchannels. Models fix that; most of their remaining errors came from misheard short words.
- **Cancellation belongs in the contract.** The stale actions in Experiment 3 came from waiting, not from the
  model: the same model, once the change cancelled its running call, never executed a stale action.
- **The talker is about silence, not intelligence.** Even a canned line removes several seconds of dead air
  while tools run; a model talker can also repeat back the changed detail.

## Consequences

- Adds `full-duplex-voice` to the hub's "fast decides, slow thinks" theme. The talker is System One for timing,
  and Smart Turn is a decision model specialised to one question.
- The voice lab adds two shared primitives other tracks can reuse: a real-time agent simulator with cancellable
  tools and an injected model call (`src/duplex/sim.ts`), and the in-tab audio pipeline (`src/live/`).
- Test audio and model weights stay out of the repo (gitignored caches); scripts fetch them with checksums.
- Revisit after barge-in on real overlapping speech, live timings with real users (including echo without
  headphones), a streaming recogniser in place of batch Whisper, and a hosted full-duplex model (GPT-Live or
  Gemini Live) as a comparison point. That last one needs a separate key.
