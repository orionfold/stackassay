---
title: "Full-duplex voice: the assay"
url: https://stackassay.com/tracks/full-duplex-voice/
updated: 2026-11-17
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# Full-duplex voice

Agents that listen while they talk. Research as of 2026-11-17. Lab with every recorded run: https://stackassay.com/labs/voice/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

Full-duplex voice means the agent listens while it speaks. It can be interrupted, can tell “mm-hm” from “stop”, and knows when a person has finished rather than merely paused. In 2026 the field split into a fast talker that owns timing and a slower thinker that owns reasoning and tools. Hosted speech-to-speech models reason well at 0.6–1.3 s to first audio, open full-duplex models answer in about 200 ms but reason poorly, and cascades survive by adding audio turn-detection models. Timing is now the frontier, more than the voice.

## Findings

### In this lab, hearing beat reading for end of turn

On 538 real English recordings, Pipecat’s 8M-parameter Smart Turn v3.2 was right 95.9% of the time and answered only 5.4% of mid-thought pauses, in about 0.1 s on a CPU, for free. Jev, Luna and Haiku reading a Whisper transcript of the same clips scored 83–84% and cut people off 27–33% of the time.

### In this lab, cancelling is what keeps a change of mind safe

When the user’s change waited for the agent to finish its turn, 15 of 18 runs executed a stale action first (a table for four, then six; the wrong text sent). Cancelling the running call removed every stale action, and a fast talker answered in 0–0.7 s instead of 6.5–7.7 s of silence. Telling “mm-hm” from “wait” took a model, because a phrase list stopped for 43% of backchannels.

### Duplex fluency and reasoning are separate axes

On Artificial Analysis’ Big Bench Audio, hosted systems score 90–99% at 0.57–1.34 s to first audio (Eleven Realtime v1 Max 98.8%, Grok Voice 3.0 98.5%, GPT-Live-1 90.1%), while open full-duplex models score 4–27% (Moshi 4.4%, PersonaPlex 19.1%, Nemotron 27.0%) despite ~200 ms vendor-reported responses.

### The talker/thinker split is becoming the product shape

GPT-Live 1 ($0.05 per session minute) delegates reasoning and tools to a backend Responses agent billed separately; Nemotron VoiceChat fills tool waits with on-hold lines; MoshiRAG adds async retrieval behind Moshi.

### Tools under interruption are unsolved

Best Full-Duplex-Bench v3 tool-use Pass@1 is 0.600 (GPT-Realtime). In Joi-Bench-Task, 4 of 5 hosted agents average at least 23% information omission after an interruption, interruption latency runs 1.07–2.53 s, and announcing a multi-tool result can take up to 51 s.

### Backchannels are mostly marketing so far

DuplexAct measures how often a model gives a brief “mm-hm” when one is due. GPT-Realtime-2.1 does 0.2% of the time, Gemini 3.1 Flash Live 1.0% and Moshi 6.2%; only Raon, which has a dedicated backchannel token, reaches 31.0%. Fish Live 3 advertises backchannels with no independent score.

### Cascades survive by getting smarter turn-taking

Audio turn-detection models replaced silence timeouts. They include Pipecat Smart Turn v3.2 (8M parameters, BSD-2, 23 languages, ONNX), LiveKit’s audio detector, Twilio Smart Turn (GA 13 Nov 2026) and ElevenLabs turn prediction. A cascade, Eleven Realtime, tops Big Bench Audio.

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | Client | A browser tab with getUserMedia, echo cancellation and the turn detector on the device; LiveKit Agents or Pipecat server for production | Smart Turn runs in the tab at about 0.2 s per check (WASM, one thread) and on a server CPU at about 0.1 s; both frameworks ship audio turn detection. | medium |
| Contract | Conversation events | An event stream with explicit turn_end and interrupted events, and every tool call cancellable | Cancelling the running call on a change of mind removed all stale actions; waiting for the turn executed one in 15 of 18 runs. | high |
| Execution | Architecture | Talker/thinker, where a talker answers within a second and the thinker runs tools behind it and cancels on interruption | Without a talker the user heard nothing for 6.5–7.7 s while tools ran; a template line answers at once, a Haiku talker in about 0.7 s. | medium |
| Protocol | Transport | WebRTC client to server, WebSocket server to model, SIP for phone, MCP for tools | Standardized across vendors. | medium |
| Safety | Consent and confirmation | AI disclosure, consent for any cloned voice and for outbound AI-voice calls, and spoken read-back before consequential tools; never commit on a request the user has since changed | TCPA, voice-likeness and disclosure rules; the stale bookings and texts in Experiment 3 happened only when changes waited. | medium |
| Model | Models | An audio turn detector (Smart Turn) for end of turn; a model on the transcript only for barge-in; Claude as the thinker | Transcript judges cut people off five times as often as the audio model. For barge-in, Haiku reached 95% and Jev 92% in 0.18 s, against a phrase list’s 78%. | medium |
| Differentiator | Differentiator | Interruption-aware task sync, with nothing lost and no orphaned tool calls | The measured weak spot of every hosted agent in Joi-Bench-Task, and the one this lab could remove with cancellation. | bet |

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Backchannels and multi-party turn-taking | DuplexAct, near zero except Raon | frontier | Experiment 2 |
| Interruption-aware tool execution | FDB-v3, Joi-Bench-Task | frontier | Experiment 3 |
| Native full-duplex models | GPT-Live 1, Gemini Live, Moshi, PersonaPlex, Sophon-Realtime | emerging |  |
| Voice consent and disclosure | TCPA AI-voice ruling, ELVIS Act, EU AI Act Art. 50 | emerging | Experiment 5 |
| Turn detection and barge-in models | Smart Turn v3.2, LiveKit, Twilio, ElevenLabs | converging | Experiment 1 |
| Voice agent frameworks | LiveKit Agents, Pipecat, Vapi, Retell | converging | Experiment 4 |
| Transports | WebRTC, WebSocket, SIP | standardized |  |
| Streaming STT/TTS and VAD | Web Speech (on-device since Chrome 139), Whisper, many vendors | commodity |  |

## Choice: Conversation architecture

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Cascade + turn model | Speech-to-text, a text model, text-to-speech, with an audio turn detector deciding when to answer | Pipecat, LiveKit, Vapi, Retell, Eleven Realtime | Swappable parts, debuggable text, any LLM | Loses tone of voice; about 0.5–1 s per turn |
| Talker + thinker | A fast layer owns timing and fillers; a slower model reasons and runs tools behind it | GPT-Live + Responses, Nemotron VoiceChat, MoshiRAG | Fast timing with a strong backend | Keeping the two in sync, especially on interruption |
| End-to-end full-duplex | One model hears and speaks continuously on two streams | Moshi, PersonaPlex, Haru-4B, Sophon-Realtime | Lowest latency; hears tone and overlap | Weak reasoning; swap only the whole model |
| Turn-based speech-to-speech | One audio model with voice activity detection | OpenAI Realtime, Gemini Live | One API, good reasoning | Half-duplex in practice |

## Choice: Where audio runs

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Hosted model over WebRTC | The browser streams audio to a vendor’s realtime model | OpenAI, Google, xAI | Best quality, least ops | Per-minute price, keys, lock-in |
| Self-hosted framework + GPU | Our server runs the pipeline with open models | LiveKit Agents, Pipecat | Control and privacy | Ops and GPU cost |
| In the browser | Speech recognition, turn detection and synthesis on the device | Web Speech, Transformers.js, Smart Turn ONNX | Free, private, no audio leaves the device | Small models, uneven WebGPU |
| Phone / SIP | Calls bridged into the voice agent | OpenAI SIP, Twilio | Reaches callers | Telephony audio and consent rules |

## Players: the top five (as of 2026-11-18)

Breadth across the eight dimensions plus published evidence. These are the three hosted stacks with independent scores on Big Bench Audio, DuplexAct or Joi-Bench, and the two open frameworks that ship audio turn and barge-in models by default and carry most self-built voice agents.

| Player | Reasoning at first-audio latency | End-of-turn detection | Barge-in vs backchannel | Backchannel generation | Tools under interruption | Telephony and transports | Self-hosting and open parts | Multilingual turn-taking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [GPT-Live 1 and Realtime API](https://developers.openai.com/api/docs/models/gpt-live-1) | yes: GPT-Realtime-2 (High) 96.6% at 1.14 s; GPT-Live-1 90.1% at 1.34 s on Big Bench Audio (Artificial Analysis). | partial: Built into the model; no published turn accuracy. DuplexAct take-turn success 27.5% for GPT-Realtime-2.1. | yes: DuplexAct stop success 100% (Realtime-2.1); Realtime 2 fastest interruption latency in Joi-Bench at 1.07 s. | no: In DuplexAct, GPT-Realtime-2.1 gives a backchannel when due 0.2% of the time; GPT-Live untested. | leads: Best FDB-v3 Pass@1 0.600; Joi-Bench lowest omission (GPT-Live 3.5%) and best completion (Realtime 1.5 55%). | yes: SIP inbound, outbound for GPT-Live, TLS/SRTP, EU and India endpoints, sideband WebSocket, plus WebRTC. | no: Hosted only; the voice model is swapped whole. The backend thinker can be any Responses-API model. | unclear: No language list on the GPT-Live model page or SIP guide read for this review. |
| [Gemini Live API](https://aistudio.google.com/docs/live-api/tools) | yes: Gemini 3.8 Live 91.7% at 1.18 s; Extended Thinking (High) 97.7% at 1.35 s (Artificial Analysis). | partial: Automatic activity detection; proactive audio in preview. DuplexAct take-turn 38.3% (3.1 Flash Live). | yes: DuplexAct stop success 100% (3.1 Flash Live); Joi-Bench interruption latency 2.38 s (3.8 Live). | no: In DuplexAct, Gemini 3.1 Flash Live gives a backchannel when due 1.0% of the time. | partial: NON_BLOCKING tools with INTERRUPT/WHEN_IDLE/SILENT on 3.8 Live, but Joi-Bench 15% completion, 54.5% omission. | partial: Stateful WebSocket API; no native SIP found in the docs read, so phones go through a framework. | no: Hosted only (Gemini API or Vertex AI); model swapped whole. | yes: Vertex AI docs list 24 languages, switched without configuration. |
| [ElevenLabs Agents and Eleven Realtime](https://elevenlabs.io/docs/eleven-agents/customization/conversation-flow) | leads: Eleven Realtime v1 Max 98.8% at 0.57 s, the fastest first audio among systems above 98% (Artificial Analysis). | yes: Built-in turn-taking model with v3 Conversational (Feb 2026); Eager/Normal/Patient modes. No accuracy published. | partial: Interruptions on or off; vendor blog says stop within 200 ms. No documented backchannel controls. | unclear: Not tested in DuplexAct; no backchannel feature in the conversation-flow docs. | partial: Soft-timeout filler (0.5–8 s) covers slow LLM turns; cancelling a tool on interruption is not documented. | yes: SIP trunking with Twilio, Telnyx, Exotel and self-hosted SIP; Realtime API WebSocket only at launch (press report). | partial: Bring your own LLM; the platform, turn model and voices are hosted only. | yes: Claims 70+ languages with language detection and mid-call switching (vendor). |
| [LiveKit Agents](https://livekit.com/blog/turn-detection-and-interruption-handling) | partial: A framework, so reasoning and latency come from the LLM or realtime model plugged in. | yes: Audio turn detector v1 (hosted, default on LiveKit Cloud) and v1-mini on CPU; 14 languages. No accuracy in post. | yes: Adaptive interruption, where an audio model separates backchannels from barge-ins, default where available. No numbers. | unclear: Filler lines during tool waits (ctx.with_filler), but no backchannel generation documented. | yes: Async tools in 1.6.0 (2026-06-11) with a CANCELLABLE flag, cancel_task and progress updates; interrupting does not cancel. | leads: WebRTC media server, SIP inbound and outbound, LiveKit Phone Numbers; turn detector handles 8 kHz phone audio. | yes: Server and Agents SDK self-hostable; v1-mini turn detector runs locally on CPU; full v1 is hosted. | yes: Turn detector thresholds per language for 14 languages; STT and TTS through plugins. |
| [Pipecat with Smart Turn](https://github.com/pipecat-ai/smart-turn) | partial: A framework, so reasoning and latency come from the services plugged in. | leads: Smart Turn v3.2 default; 23 languages; independently reproduced at 95.9% on 538 English clips in this lab. | yes: Min-words start strategy or Krisp VIVA interruption prediction (optional); cancel_on_interruption for tools. | unclear: No backchannel generation documented in the interruptions or turn-strategy docs. | yes: InterruptionFrame cancels LLM and TTS; tools with cancel_on_interruption=True emit FunctionCallCancelFrame. | yes: SmallWebRTC, Daily, LiveKit, MoQ; Twilio and Telnyx media streams over WebSocket. SIP not on transport page. | leads: BSD-2 framework; Smart Turn weights, datasets and training script open; ONNX runs on CPU and in a browser tab. | yes: Smart Turn covers 23 languages with a CC BY 4.0 test set of 31.5k clips. |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| Reasoning at first-audio latency | Eleven Realtime v1 Max scores 98.8% on Big Bench Audio at 0.57 s to first audio, Phonic 1 98.9% at 0.61 s, Grok Voice 3.0 98.5% at 0.81 s (Artificial Analysis). | researched: Big Bench Audio and time-to-first-audio table cited from Artificial Analysis; no hosted speech-to-speech model run in the lab. |
| End-of-turn detection | Audio turn models replace silence timers. Examples are Pipecat Smart Turn v3.2 (8M parameters, 23 languages, about 65 ms on a cloud CPU) and LiveKit’s v1 detector (14 languages). | measured: In Experiment 1, Smart Turn v3.2 was 95.9% right on 538 real clips with 5.4% cut-offs; transcript judges 83–84% with 27–33% cut-offs. |
| Barge-in vs backchannel | An audio model decides whether overlap is “mm-hm” or “stop”. LiveKit does it with adaptive interruption by default and Pipecat with Krisp VIVA interruption prediction; hosted models stop on cue 98–100% of the time (DuplexAct). | measured: Experiment 2 used 60 utterances; Haiku 95%, Jev 92% in 0.18 s, phrase list 78% (stopped for 43% of backchannels). Synthesised voices. |
| Backchannel generation | Mostly absent. In DuplexAct only Raon, with a dedicated backchannel token, gives one when due 31.0% of the time; hosted models score 0.2–1.0%. | researched: DuplexAct rates cited in a benchmark table; no experiment generates or scores the agent’s own backchannels. |
| Tools under interruption | Async, cancellable tools, as in Gemini 3.8 Live non-blocking calls with INTERRUPT/WHEN_IDLE/SILENT and LiveKit CANCELLABLE tools; still, best Joi-Bench completion after a change is 55%. | measured: In Experiment 3, 15 of 18 changed runs executed a stale action when changes waited; 0 when the change cancelled the running call. |
| Telephony and transports | Native SIP in and out next to WebRTC, as in OpenAI SIP with outbound GPT-Live calls over TLS/SRTP and LiveKit SIP trunks plus its own phone numbers. | researched: Transports layer and phone/SIP choice from vendor docs; no call placed and no 8 kHz audio tested. |
| Self-hosting and open parts | Pipecat (BSD-2) with Smart Turn’s open weights, data and training script, and LiveKit’s self-hostable server and local v1-mini detector, run without a vendor key. | measured: In Experiment 4 Smart Turn ran in the tab (onnxruntime-web, ≈0.2 s) and on one CPU thread (≈0.1 s); open duplex models not run. |
| Multilingual turn-taking | ElevenLabs Agents claims 70+ languages with mid-call switching; Smart Turn covers 23 languages and LiveKit’s detector 14; open full-duplex models are mostly English. | researched: A capability row cites hosted vs open language coverage; every lab measurement is English only. |

### Why these five

- **GPT-Live 1 and Realtime API** (OpenAI): The only hosted stack with a true full-duplex model, a delegated backend agent for tools, native SIP, and the best published tool-use scores.
- **Gemini Live API** (Google): Hosted speech-to-speech with the most explicit async tool semantics and a tool-cancellation message in its protocol.
- **ElevenLabs Agents and Eleven Realtime** (ElevenLabs): Its cascade tops Big Bench Audio at the lowest latency, inside a hosted agent platform with turn-taking, SIP and the widest language claim.
- **LiveKit Agents** (LiveKit): Open framework that ships an audio turn detector, an audio barge-in model and cancellable async tools by default, over its own WebRTC and SIP.
- **Pipecat with Smart Turn** (Daily): The most open stack, a BSD-2 pipeline whose default turn model, data and training code are public, and the end-of-turn model this lab verified.

### Others

- **Grok Voice 3.0 (xAI)**: Ranks first on Artificial Analysis’ speech-to-speech index (86.9) at $0.08 per minute, but it is one model with no documented tool, SIP or cancellation features.
- **Phonic 1**: 98.9% Big Bench Audio at 0.61 s, a strong talker, but no independent turn, barge-in or tool evidence yet.
- **Moshi (Kyutai)**: The original open full-duplex model (CC-BY); about 200 ms responses but 4.4% on Big Bench Audio.
- **PersonaPlex (NVIDIA)**: Narrower. An open 7B Moshi fine-tune for persona control, 19.1% on Big Bench Audio.
- **Nemotron Labs VoiceChat (NVIDIA)**: Open talker/thinker model with on-hold tool lines, but English only, 27.0% on Big Bench Audio and an unclear licence.
- **Raon-SpeechChat**: Research model that leads DuplexAct backchannels (31.0%) but recovers from interruptions only 14.4% of the time.
- **Sophon-Realtime**: Apache-2.0 model speaking the OpenAI Realtime protocol (v1.0, Nov 2026); too new for independent scores.
- **Qwen Audio 3.0 Realtime (Alibaba)**: 99.2% Big Bench Audio and 98.4% Full Duplex Bench, but 1.54 s to first audio and little Western tooling.
- **Vapi and Retell**: Hosted cascades built on the same parts; advertised 500–800 ms latency is unaudited.
- **Twilio ConversationRelay Smart Turn**: Narrower. A turn detector for Twilio calls (GA 13 Nov 2026) with no published accuracy.
- **Fish Audio Live 3**: Claims backchannels and 186 ms responses (vendor, best case) with no independent score.
- **Krisp VIVA**: A component of a stack. Its interruption-prediction model plugs into Pipecat for barge-in.

### What the track still misses

- No hosted speech-to-speech stack (GPT-Live, Gemini Live, Eleven Realtime) has been run in the lab, so the reasoning, barge-in and tool rows for the market leaders rest on outside benchmarks.
- Barge-in was measured only with transcript classifiers on synthesised voices; the shipped audio barge-in models (LiveKit adaptive interruption, Krisp VIVA) were not compared on real overlapping speech.
- Every measurement is English, though Smart Turn’s test set covers 23 languages and buyers compare on language reach.
- The players list omits ElevenLabs Agents and Phonic, the two fastest systems above 98% on Big Bench Audio, and Qwen Audio 3.0 Realtime.
- Backchannel generation is cited from DuplexAct but never measured; Experiment 2 only tests detecting them.
- The lab’s cancel-on-change contract is not set against the async tool semantics vendors now ship (Gemini’s scheduling modes, LiveKit’s rule that interrupting is not cancelling).
- Telephony is unmeasured, with no 8 kHz phone audio through the turn detector and no SIP call, although phones are where most voice agents run.

### Sources for the ranking

- [Speech-to-speech leaderboard (Artificial Analysis)](https://artificialanalysis.ai/speech-to-speech)
- [GPT-Live 1 model page (OpenAI)](https://developers.openai.com/api/docs/models/gpt-live-1)
- [Realtime and GPT-Live over SIP (OpenAI)](https://developers.openai.com/api/docs/guides/realtime-sip)
- [Live API tool use (Google)](https://aistudio.google.com/docs/live-api/tools)
- [Conversation flow (ElevenLabs Agents docs)](https://elevenlabs.io/docs/eleven-agents/customization/conversation-flow)
- [Turn detection and interruption handling (LiveKit)](https://livekit.com/blog/turn-detection-and-interruption-handling)
- [Async tools for voice agents (LiveKit)](https://livekit.com/blog/async-tools-voice-agents)
- [Smart Turn (Pipecat)](https://github.com/pipecat-ai/smart-turn)
- [Interruptions (Pipecat docs)](https://docs.pipecat.ai/pipecat/fundamentals/interruptions)
- [Choosing a transport (Pipecat docs)](https://docs.pipecat.ai/client/concepts/choosing-a-transport)
- [Grok Voice 3.0 (xAI)](https://x.ai/news/grok-voice-3)
- [DuplexAct, arXiv 2610.17738](https://arxiv.org/html/2610.17738)
- [Joi-Bench-Task, arXiv 2611.12118](https://arxiv.org/html/2611.12118)
- [Full-Duplex-Bench v3, arXiv 2604.04847](https://arxiv.org/abs/2604.04847)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [GPT-Live 1](https://developers.openai.com/api/docs/models/gpt-live-1) | OpenAI | Hosted full-duplex | $0.05 per session minute; reasoning and tools delegated to a backend agent. |
| [Gemini Live](https://ai.google.dev/gemini-api/docs/live-api/get-started-websocket) | Google | Hosted speech-to-speech | Stateful WebSocket with tool calls; 91.7% Big Bench Audio (3.8 Live). |
| [Grok Voice 3.0](https://x.ai/news/grok-voice-3) | xAI | Hosted speech-to-speech | $0.08 per minute; 98.5% Big Bench Audio at 0.81 s. |
| [Moshi](https://github.com/kyutai-labs/moshi) | Kyutai | Open full-duplex | The first open full-duplex model (2024); CC-BY weights. |
| [PersonaPlex](https://research.nvidia.com/labs/adlr/personaplex/) | NVIDIA | Open full-duplex | 7B, fine-tuned from Moshi; NVIDIA Open Model License. |
| [Sophon-Realtime](https://github.com/adventists-ai/sophon-realtime) | adventists-ai | Open full-duplex | Apache-2.0; speaks the OpenAI Realtime protocol; MLX Mac build (Nov 2026). |
| [Smart Turn](https://github.com/pipecat-ai/smart-turn) | Pipecat | Turn detection | v3.2, 8M parameters, BSD-2, ONNX; CC BY 4.0 test set. |
| [LiveKit Agents](https://livekit.com/blog/turn-detection-and-interruption-handling) | LiveKit | Framework | WebRTC; audio turn detector, adaptive interruption handling. |
| [Pipecat](https://docs.pipecat.ai/client/concepts/choosing-a-transport) | Daily | Framework | Open-source pipeline; WebRTC or WebSocket transports. |
| [Vapi / Retell](https://www.morphllm.com/comparisons/vapi-vs-retell-vs-bland-vs-synthflow) | Vapi, Retell | Platform | Hosted cascades with bring-your-own model; latency claims unaudited. |

## Benchmark: Reasoning vs time to first audio: Big Bench Audio

Source: [Artificial Analysis (independent)](https://artificialanalysis.ai/speech-to-speech). Open full-duplex models have no time-to-first-audio listed. Page undated; checked 2026-11-17.

|  | Big Bench Audio (%), higher is better | Time to first audio (s), lower is better |
| --- | --- | --- |
| Eleven Realtime v1 Max | 98.8 | 0.57 |
| Grok Voice 3.0 | 98.5 | 0.81 |
| Gemini 3.8 Live | 91.7 | 1.18 |
| GPT-Live-1 | 90.1 | 1.34 |
| Nemotron VoiceChat | 27 |  |
| PersonaPlex | 19.1 |  |
| Moshi | 4.4 |  |

## Benchmark: Backchannel when one is due: DuplexAct

Source: [DuplexAct, arXiv 2610.17738, Table 4 (independent)](https://arxiv.org/html/2610.17738). Immediate backchannel rate, a brief feedback signal while the user keeps the floor.

|  | Backchannel given (%), higher is better |
| --- | --- |
| Raon | 31 |
| Moshi | 6.2 |
| Qwen3.5-Omni-Flash-RT | 3.8 |
| Gemini 3.1 Flash Live | 1 |
| Grok Voice | 0.8 |
| GPT-Realtime-2.1 | 0.2 |

## Benchmark: Tool use in spoken conversation: Full-Duplex-Bench v3

Source: [FDB-v3, arXiv 2604.04847 (independent)](https://arxiv.org/abs/2604.04847). Best Pass@1 and the fastest and slowest systems reported in the abstract.

|  | Response latency (s), lower is better |
| --- | --- |
| Gemini Live 3.1 (fastest) | 4.25 |
| Whisper → GPT-4o → TTS cascade (slowest) | 10.12 |

## Experiments

- **Experiment 1, Turn-taking: Turn-end arena** (built). On real recordings, which end-of-turn signal cuts people off least, and how long does it take to decide? https://stackassay.com/labs/voice/#turn-end
- **Experiment 2, Barge-in: Mm-hm or stop?** (built). Can a fast classifier tell a backchannel from a real interruption before the agent talks over the user? https://stackassay.com/labs/voice/#barge-in
- **Experiment 3, Architecture: Talker and thinker** (built). Does a fast talker over a slow thinker keep first response under a second, and does the task survive a mid-task change? https://stackassay.com/labs/voice/#talker-thinker
- **Experiment 4, Latency: Where the second goes** (built). In a cascaded voice turn, how is time split between waiting, hearing, thinking and speaking? https://stackassay.com/labs/voice/#latency-budget
- **Experiment 5, Safety: Consent gate** (built). What must happen before a custom or cloned voice speaks for someone? https://stackassay.com/labs/voice/#consent

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Stop speaking on barge-in | converging | Adaptive interruption in LiveKit; audio turn models in Pipecat and Twilio. |
| Semantic end-of-turn | converging | Smart Turn v3.2, LiveKit, Twilio, ElevenLabs. |
| Mid-conversation tool calls | emerging | FDB-v3 best Pass@1 0.600; Joi-Bench omission ≥23% for 4 of 5 agents. |
| Backchannel generation | frontier | DuplexAct scores 0.2–6.2% except Raon’s 31.0%. |
| Multilingual duplex | emerging | Hosted models cover many languages; open full-duplex models are mostly English. |
| On-device conversational speech recognition | emerging | Web Speech processLocally (Chrome 139) and its quality setting “conversation” (Chrome 150). |

## Claims we tested

| Claim | Source | Verdict | Our evidence |
| --- | --- | --- | --- |
| Timestamping important events lets production sessions be replayed as targeted evals. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Mixed | Recorded, timestamped events let us re-grade and re-score without re-running anything (missing cost records backfilled from gateway logs; voice Experiment 3 re-scored from stored events). Turning sessions into new eval tasks is untested. |
| Smart Turn v3.2 is about 94% accurate on English end-of-turn detection. | [Smart Turn v3.2 CPU benchmark report](https://huggingface.co/pipecat-ai/smart-turn-v3/blob/main/benchmarks/smart-turn-v3.2-cpu.md) | Supported | 95.9% on the 538 English human recordings in one shard of the same test set, run with our own front end. |
| Smart Turn runs in tens of milliseconds on a CPU. | [Smart Turn v3.2 CPU benchmark report](https://huggingface.co/pipecat-ai/smart-turn-v3/blob/main/benchmarks/smart-turn-v3.2-cpu.md) | Supported | ≈67 ms per clip including the log-mel front end on one Apple CPU thread in isolation, ≈100 ms while other models ran, ≈200 ms in the browser (WASM). |

The full ledger: https://stackassay.com/findings.md

## Timeline

- 2024-09-18: Kyutai releases Moshi, the first open full-duplex model
- 2025-03-06: Full-Duplex-Bench v1
- 2025-07-03: Kyutai open-sources the Unmute cascade
- 2025-08: gpt-realtime adds SIP and remote MCP tools
- 2026-01: NVIDIA PersonaPlex
- 2026-04-06: Full-Duplex-Bench v3 (tool use)
- 2026-06-30: LiveKit audio turn detector; text detector slated for removal
- 2026-07-08: GPT-Live in ChatGPT Voice
- 2026-10-13: DuplexAct finds backchannels near zero
- 2026-10-14: Grok Voice 3.0
- 2026-11-08: Sophon-Realtime v1.0 (Apache-2.0)
- 2026-11-09: Joi-Bench-Task tests tools under interruption
- 2026-11-10: Fish Audio Live 3
- 2026-11-13: Twilio Smart Turn GA

## Risks

- Voice cloning and consent are a legal risk. AI voices fall under the TCPA; the ELVIS Act protects voice; the federal NO FAKES Act had not passed.
- Disclosure duties under EU AI Act Art. 50 (reported enforcement from 2 Aug 2026, secondary source).
- Always-on microphones; Chrome’s default Web Speech recognition sends audio to a server unless processLocally is set.
- End-to-end models can only be swapped whole.
- Measurement is fragile. The same model’s Full-Duplex-Bench latency varies about 15x across re-runs.

## Open questions

- GPT-Live latency is 798 ms (vendor) vs 1.34 s time to first audio (Artificial Analysis).
- Joi-Bench’s headline 55% conflicts with its own Table 6 (75–85% for the same agent).
- Licences are unsettled for Nemotron VoiceChat (NGC pages disagree), MOSS-Live (none stated) and Sesame (unconfirmed).
- Which Gemini Live model is current is unclear. Docs show 3.1 Flash Live preview and leaderboards list 3.8 Live.
- Barge-in was measured on synthesised voices; how do the classifiers do on real overlapping speech?
- Whisper base.en misheard many one- and two-word utterances (“no” → “low”, “yeah” → “See ya!”); does a streaming recogniser do better?
- Does the live loop hold up with real users, headphones off, and echo from the agent’s own voice?

## Sources

- [Speech-to-speech leaderboard](https://artificialanalysis.ai/speech-to-speech), Artificial Analysis (benchmark): Big Bench Audio and time to first audio for ~45 systems.
- [GPT-Live 1](https://developers.openai.com/api/docs/models/gpt-live-1), OpenAI (docs): Full-duplex sessions; reasoning and tools in a separately billed backend.
- [Full-Duplex-Bench v3](https://arxiv.org/abs/2604.04847), arXiv 2604.04847 (research): Tool use under disfluent speech; best Pass@1 0.600.
- [DuplexAct](https://arxiv.org/html/2610.17738), arXiv 2610.17738 (research): Backchannels when due are near zero for most systems.
- [Joi-Bench-Task](https://arxiv.org/html/2611.12118), arXiv 2611.12118 (research): Hosted agents lose information and stall on tools after interruptions.
- [Smart Turn](https://github.com/pipecat-ai/smart-turn), Pipecat (product): Open audio turn detector, v3.2, ONNX; ~65 ms on a cloud CPU (vendor).
- [Smart Turn v3.2 test set](https://huggingface.co/datasets/pipecat-ai/smart-turn-data-v3.2-test), Pipecat (benchmark): 31.5k labelled clips in 23 languages, CC BY 4.0.
- [Turn detection and interruption handling](https://livekit.com/blog/turn-detection-and-interruption-handling), LiveKit (post): Audio turn detector (hosted v1, local v1-mini) replaces the text one.
- [SpeechRecognition.processLocally](https://developer.mozilla.org/docs/Web/API/SpeechRecognition/processLocally), MDN (docs): On-device recognition in Chrome 139+; the default sends audio to a server.
- [Introducing Live 3](https://fish.audio/blog/introducing-live-3), Fish Audio (vendor) (post): Claims backchannels and responses in as little as 186 ms.
- [TCPA applies to AI-generated voice calls](https://www.hunton.com/privacy-and-cybersecurity-law-blog/fcc-issues-declaratory-ruling-that-tcpa-applies-to-ai-generated-voice-calls), Hunton (report): AI voices count as “artificial”; calls need prior consent.
- [Fullduplex reference database](https://www.fullduplex.ai/), fullduplex.ai (report): Catalog of 204 models; weekly notes are AI-drafted, so verify.
