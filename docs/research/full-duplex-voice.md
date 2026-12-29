# Research: Full-duplex voice AI (briefing, November 2026)

Compiled 2026-11-16; verified against primary sources and updated 2026-11-17 (see *Verification* below). Structured
data: `packages/tracks/src/full-duplex-voice.ts`.

Much of the landscape comes from vendor pages and from fullduplex.ai, whose weekly reports say they are drafted by AI
agents and published without human review ([W47](https://www.fullduplex.ai/signals/2026-W47)). Numbers marked
**(vendor)** are self-reported; treat them as directional.

## Primary sources studied

| Source | Takeaway |
| --- | --- |
| [Fullduplex](https://www.fullduplex.ai/) (seed) | A reference database: 204 models, 8 hosted APIs, 126 datasets, 93 benchmarks as of 2026-11-16. Splits systems into full-duplex, cascade and half-duplex ([explainer](https://www.fullduplex.ai/knowledge/full-duplex-vs-cascade)). Its [hosted API table](https://www.fullduplex.ai/models/apis) does not define "faithfulness" or "response time". |
| [OpenAI GPT-Live 1](https://developers.openai.com/api/docs/models/gpt-live-1) | Full-duplex model on `v1/live/sessions`, $0.05 per session minute. Reasoning and tools are delegated to a backend agent (Responses API) billed separately. No image or video input. |
| [Artificial Analysis S2S](https://artificialanalysis.ai/speech-to-speech) | Independent Big Bench Audio reasoning scores and time to first audio (TTFA) for ~45 speech-to-speech systems. |
| [Full-Duplex-Bench v1](https://arxiv.org/abs/2503.04721) and [v3](https://arxiv.org/abs/2604.04847) | The academic reference benchmark: pauses, backchannels, turn-taking, interruptions (v1); tool use under real disfluent speech (v3). |
| [NVIDIA PersonaPlex](https://research.nvidia.com/labs/adlr/personaplex/) | Open 7B full-duplex model fine-tuned from Kyutai's Moshi; NVIDIA Open Model License ([summary](https://www.fullduplex.ai/models/personaplex)). |

## Landscape highlights

- **Hosted native speech-to-speech:** GPT-Live 1 (ChatGPT Voice from 2026-07-08, API GA 2026-09-10 per
  [fullduplex](https://www.fullduplex.ai/models/gpt-live-1)); OpenAI Realtime `gpt-realtime-2.1`; Gemini 3.8 Live; Grok
  Voice 3.0 at $0.08/min ([xAI](https://x.ai/news/grok-voice-3)); Amazon Nova Sonic; Qwen-Audio Realtime; StepAudio 3
  ([table](https://www.fullduplex.ai/models/apis)). Fish Audio Live 3 (10 Nov) claims backchannels
  ([blog](https://fish.audio/blog/introducing-live-3)).
- **Open full-duplex models:** Moshi (Kyutai, Sep 2024, CC-BY weights) ([repo](https://github.com/kyutai-labs/moshi));
  PersonaPlex 7B (Jan 2026); NVIDIA Nemotron Labs VoiceChat 11B, tool calls on a separate output channel with "on-hold"
  lines, English only ([NGC](https://catalog.ngc.nvidia.com/orgs/nim/nvidia/models/nemotron-labs-voicechat)); Haru-4B
  base model, Apache-2.0, 133 ms frames ([HF](https://huggingface.co/higurashi-ai/Haru-4B)); Sophon-Realtime, Apache-2.0,
  speaks the OpenAI Realtime protocol, 4B builds and an MLX Mac build in mid-November ([repo](https://github.com/adventists-ai/sophon-realtime));
  MOSS-Live (OpenMOSS), full-duplex with video and background tools, no weights or licence stated ([repo](https://github.com/OpenMOSS/MOSS-Live)). Kyutai shipped no new speech-to-speech model
  in 2026 that I could find; its 2026 voice release is Pocket TTS, which clones voices ([kyutai](https://kyutai.org/tts/)).
- **Consumer:** Sesame launched an iOS app on 2026-05-28 and a new voice model in Oct 2026; no public API and
  conflicting reports on open weights (secondary: [TestingCatalog](https://testingcatalog.com/sesame-updates-voice-agents-with-their-own-computers), [Contrary](https://research.contrary.com/reports/sesame-ai)).
- **Agent frameworks and platforms:** LiveKit Agents (WebRTC, audio turn detector v1 default, adaptive interruption
  handling) ([blog](https://livekit.com/blog/turn-detection-and-interruption-handling)); Pipecat (Daily or peer-to-peer
  SmallWebRTC; WebSocket for server-to-server) ([docs](https://docs.pipecat.ai/client/concepts/choosing-a-transport));
  Vapi, Retell, ElevenLabs Agents and AssemblyAI's Voice Agent API are cascaded orchestration with bring-your-own LLM
  ([morphllm](https://www.morphllm.com/comparisons/vapi-vs-retell-vs-bland-vs-synthflow), [Cekura](https://www.cekura.ai/blogs/best-voice-ai-apis-real-time-audio-processing)).
- **Turn detection** has moved from silence timeouts to models: Pipecat Smart Turn v3.2 (8M params, Whisper-tiny base,
  BSD-2, 23 languages, ONNX on Hugging Face; CC BY 4.0 test set of 31.5k clips) ([repo](https://github.com/pipecat-ai/smart-turn)); LiveKit v1 / v1-mini; Twilio Smart Turn
  GA 13 Nov ([changelog](https://www.twilio.com/en-us/changelog/general-availability--smart-turn-detection-for-conversationrelay));
  ElevenLabs `turn_prediction` (Oct, [W43](https://www.fullduplex.ai/signals/2026-W43)).
- **Transports:** WebRTC for browsers, WebSocket server-side, SIP for phones; OpenAI Realtime added SIP and remote MCP
  tools in Aug 2025 ([OpenAI](https://openai.com/index/introducing-gpt-realtime/), [SIP guide](https://developers.openai.com/api/docs/guides/realtime-sip.md)).
  Gemini Live is a stateful WebSocket with `toolCall` messages ([docs](https://ai.google.dev/gemini-api/docs/live-api/get-started-websocket)).
- **In-browser:** Web Speech `processLocally` forces on-device recognition (shipped in Chrome 139; Chrome's default sends audio to
  a server) ([MDN](https://developer.mozilla.org/docs/Web/API/SpeechRecognition/processLocally)); a quality option
  including `conversation` shipped in Chrome 150 ([compat data](https://github.com/mdn/browser-compat-data/blob/main/api/SpeechRecognition.json)).
  Transformers.js Whisper + Kokoro cascades run on WebGPU but chunk audio and need echo cancellation
  ([LogRocket](https://blog.logrocket.com/how-to-build-a-real-time-voice-ai-agent-in-the-browser)).

## Benchmarks and numbers

| Metric | Result | Flag |
| --- | --- | --- |
| Big Bench Audio / TTFA ([AA](https://artificialanalysis.ai/speech-to-speech)) | Eleven Realtime v1 Max 98.8% / 0.57 s; Grok Voice 3.0 98.5% / 0.81 s; Gemini 3.8 Live 91.7% / 1.18 s; GPT-Live-1 (Astra) 90.1% / 1.34 s. Open full-duplex: Nemotron 27.0%, PersonaPlex 19.1%, Moshi 4.4%. | independent |
| FDB-v3 tool use ([arXiv](https://arxiv.org/abs/2604.04847)) | GPT-Realtime best Pass@1 0.600; Gemini Live 3.1 fastest at 4.25 s; cascaded Whisper→GPT-4o→TTS slowest at 10.12 s. | independent |
| DuplexAct ([arXiv](https://arxiv.org/html/2610.17738), Table 4) | Immediate backchannel rate when one is due: Raon 31.0% (has a dedicated backchannel token), Moshi 6.2%, Qwen3.5-Omni-Flash-RT 3.8%, Gemini 3.1 Flash Live 1.0%, Grok Voice 0.8%, GPT-Realtime-2.1 0.2%. | independent |
| Joi-Bench-Task ([arXiv](https://arxiv.org/html/2611.12118)) | "Only 55%" completion when the user changes the request (the paper's own tables disagree: 55.0 vs 75–85% for Realtime 1.5); 4 of 5 agents average ≥23% information omission; interruption latency 1.07–2.53 s, tool start 1.19–3.91 s (single tool), announcement 3.89–51 s. Agents: GPT Live 1.0, Realtime 1.5 and 2, Grok Voice 3.0, Gemini 3.8 Live. | independent |
| FDB v1 re-runs ([PersonaPlex](https://www.fullduplex.ai/models/personaplex)) | PersonaPlex turn-taking latency 0.07 s (benchmark authors), 0.17 s (model authors), 1.10 s (Raon re-run). | mixed; protocols differ |
| First response | Moshi 160 ms theoretical, ~200 ms on L4 ([fullduplex](https://www.fullduplex.ai/models/moshi)); PersonaPlex ~170 ms; Fish Live 3 "as little as 186 ms" (best case); Nemotron 448 ms; Sophon-Realtime 0.2–0.4 s ([NGC](https://catalog.ngc.nvidia.com/orgs/nim/nvidia/models/nemotron-labs-voicechat)). | (vendor) |
| Grok Voice 3.0 ([xAI](https://x.ai/news/grok-voice-3)) | 97.0% "Full Duplex Bench"; τ-Voice 71.6% vs GPT-Live-1 74.5%. | (vendor) |
| Platform latency ([morphllm](https://www.morphllm.com/best-ai-voice-agent-platforms)) | Retell ~600 ms, Vapi ~500–800 ms advertised, none audited. | (vendor) |
| Smart Turn v3.2 ([repo](https://github.com/pipecat-ai/smart-turn)) | ~65 ms on a Pipecat Cloud instance; "as little as 10ms on some CPUs". | (vendor) |

## Timeline

- 2024-09-18 Moshi released ([Kyutai](https://kyutai.org/blog/2024-09-18-moshi-release/)). 2025-03-06 Full-Duplex-Bench v1 ([arXiv](https://arxiv.org/abs/2503.04721)).
- 2025-07-03 Kyutai open-sources Unmute cascade + TTS ([Kyutai](https://kyutai.org/2025/07/03/tts-unmute-open-source.html)). 2025-08 gpt-realtime with SIP and MCP ([OpenAI](https://openai.com/index/introducing-gpt-realtime/)).
- 2026-01 PersonaPlex ([arXiv](https://arxiv.org/abs/2602.06053)). 2026-04-06 FDB-v3 ([arXiv](https://arxiv.org/abs/2604.04847)). 2026-05-28 Sesame iOS app (secondary, above).
- 2026-06-30 LiveKit blog: audio turn detector (v1 hosted, v1-mini local on CPU); the text detector is slated for removal in Agents SDK 2.0 ([LiveKit](https://livekit.com/blog/turn-detection-and-interruption-handling)).
- 2026-07-08 GPT-Live in ChatGPT; 2026-09-10 API GA ([fullduplex](https://www.fullduplex.ai/models/gpt-live-1)). 2026-10-14 Grok Voice 3.0 ([xAI](https://x.ai/news/grok-voice-3)).
- 2026-10 DuplexAct; 2026-10-16 OpenAI prompt-to-voice custom voices ([OpenAI](https://developers.openai.com/api/docs/guides/custom-voices)). 2026-11-08 Sophon-Realtime v1.0 ([repo](https://github.com/adventists-ai/sophon-realtime)). 2026-11-09 Joi-Bench-Task ([arXiv](https://arxiv.org/abs/2611.12118)). 2026-11-10 Fish Live 3 ([blog](https://fish.audio/blog/introducing-live-3)); 2026-11-13 Twilio Smart Turn GA ([changelog](https://www.twilio.com/en-us/changelog/general-availability--smart-turn-detection-for-conversationrelay)).

## Candidate framing and findings

**Framing:** full-duplex voice is splitting into a fast *talker* that owns timing (listen, yield, backchannel) and a
slower *thinker* that owns reasoning and tools. Timing is the frontier; the thinker can be any text model.

1. **Duplex fluency and reasoning are separate axes.** Open full-duplex models respond in ~200 ms (vendor) yet score
   4–27% on Big Bench Audio, while hosted systems score 90–99% at 0.6–1.3 s TTFA ([AA](https://artificialanalysis.ai/speech-to-speech)).
2. **The talker/thinker split is becoming the product shape.** GPT-Live delegates reasoning and tools to a backend
   ([OpenAI](https://developers.openai.com/api/docs/models/gpt-live-1)); Nemotron fills tool waits with on-hold lines
   ([NGC](https://catalog.ngc.nvidia.com/orgs/nim/nvidia/models/nemotron-labs-voicechat)); MoshiRAG adds async retrieval
   behind Moshi ([fullduplex](https://www.fullduplex.ai/models/moshi)).
3. **Tools under interruption are unsolved.** Best FDB-v3 Pass@1 is 0.600 ([arXiv](https://arxiv.org/abs/2604.04847));
   the best Joi-Bench completion after a changed request is 55% ([W47](https://www.fullduplex.ai/signals/2026-W47)); interrupting GPT-Live does not stop running backend work ([fullduplex](https://www.fullduplex.ai/models/gpt-live-1)).
4. **Backchannels are mostly marketing so far.** DuplexAct finds immediate backchannels when due at 0.2–6.2% for every
   system except Raon (31.0%, which has a dedicated backchannel token) ([arXiv](https://arxiv.org/html/2610.17738)), even as Fish Live 3 advertises them.
5. **Cascades survive by getting smarter turn-taking.** Audio turn models are now defaults in LiveKit and Pipecat and GA in
   Twilio ([LiveKit](https://livekit.com/blog/turn-detection-and-interruption-handling), [Pipecat](https://github.com/pipecat-ai/smart-turn), [Twilio](https://www.twilio.com/en-us/changelog/general-availability--smart-turn-detection-for-conversationrelay)), and a cascade (Eleven Realtime) tops Big Bench Audio at 0.57 s.

## Stack layers (top = least mature)

| Layer | Maturity | Evidence |
| --- | --- | --- |
| Backchannels, multi-party turn-taking | frontier | DuplexAct near zero; multi-party interruption accuracy 46.9–54.7% ([W43](https://www.fullduplex.ai/signals/2026-W43)) |
| Interruption-aware tool execution | frontier | FDB-v3, Joi-Bench above |
| Native full-duplex models | emerging | Hosted GA; open models weak at reasoning ([AA](https://artificialanalysis.ai/speech-to-speech)) |
| Turn detection and barge-in models | converging | LiveKit, Pipecat, Twilio, ElevenLabs all ship one |
| Voice agent frameworks | converging | LiveKit Agents, Pipecat, Vapi, Retell |
| Transports (WebRTC, WebSocket, SIP) | standardized | OpenAI, Pipecat docs above |
| Streaming STT/TTS, VAD | commodity | Many vendors; browser Web Speech ([MDN](https://developer.mozilla.org/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)) |

## Key choices

**A. Conversation architecture**
- *Cascade + turn model* (Vapi, Retell, Pipecat, LiveKit): swappable parts, debuggable text; loses prosody, ~0.5–1 s.
- *Talker + thinker* (GPT-Live + backend, Nemotron, MoshiRAG): fast timing with a strong backend; sync between the two is hard.
- *End-to-end full-duplex* (Moshi, PersonaPlex, Haru): lowest latency, hears tone; weak reasoning, swap only the whole model.
- *Turn-based speech-to-speech* (Realtime with VAD): one API, but half-duplex in practice ([explainer](https://www.fullduplex.ai/knowledge/full-duplex-vs-cascade)).

**B. Where audio runs**
- *Hosted model over WebRTC* (OpenAI, Gemini, Grok): best quality; per-minute cost, keys, lock-in.
- *Self-hosted framework + GPU* (LiveKit, Pipecat with open models): control and privacy; ops and GPU cost.
- *In-browser* (Web Speech `processLocally`, Transformers.js, Smart Turn ONNX): free, private; small models, uneven WebGPU.
- *Phone / SIP* (OpenAI SIP, Twilio): reaches callers; telephony audio and TCPA rules.

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Stop speaking on barge-in | converging | Adaptive interruption in LiveKit; Smart Turn default in Pipecat |
| Semantic end-of-turn | converging | Smart Turn, LiveKit v1, Twilio |
| Mid-conversation tool calls | emerging | FDB-v3 0.600 best; Nemotron max 5 tools |
| Backchannel generation | frontier | DuplexAct |
| Multilingual duplex | emerging | Gemini 99 languages vs English-only open models ([table](https://www.fullduplex.ai/models/apis)) |
| On-device conversational STT | emerging | Web Speech `processLocally` (Chrome 139) and `quality: conversation` (Chrome 150) shipped |

## Candidate stack picks

| Dimension | Pick |
| --- | --- |
| runtime | Chrome tab with getUserMedia + echo cancellation; LiveKit Agents or Pipecat server for production |
| contract | Event stream of audio/text frames with explicit `interrupted` / `turn_end` events and cancellable tool calls |
| execution | Talker/thinker: timing layer up front, async reasoning + tools behind, with cancel and resume |
| protocol | WebRTC client↔server, WebSocket server↔model, SIP for phone, MCP for tools |
| safety | AI disclosure, consent for any cloned voice, spoken confirmation before consequential tools |
| model | Hosted full-duplex for production; Claude text as the thinker; open PersonaPlex/Moshi for research |
| differentiator | Interruption-aware task sync: no lost info, no orphaned tool calls |

## Risks

- **Voice cloning and consent:** prompt-to-voice and cloning ship broadly ([OpenAI](https://developers.openai.com/api/docs/guides/custom-voices), [Kyutai](https://kyutai.org/tts/)). FCC treats AI voices as "artificial" under the TCPA, needing prior consent ([Hunton](https://www.hunton.com/privacy-and-cybersecurity-law-blog/fcc-issues-declaratory-ruling-that-tcpa-applies-to-ai-generated-voice-calls)); Tennessee's ELVIS Act protects voice; the federal NO FAKES Act had not passed as of June 2026 ([summary](https://www.resemble.ai/learn/laws-and-regulations)).
- **Disclosure:** EU AI Act Art. 50 transparency reportedly enforced from 2 Aug 2026 (secondary source, [Resemble](https://www.resemble.ai/learn/laws-and-regulations)).
- **Privacy:** always-on mics; Chrome's default Web Speech sends audio to a server ([MDN](https://developer.mozilla.org/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)).
- **Lock-in:** end-to-end models can only be swapped whole ([explainer](https://www.fullduplex.ai/knowledge/full-duplex-vs-cascade)).
- **Measurement:** the same model's FDB numbers vary 15x across re-runs ([PersonaPlex](https://www.fullduplex.ai/models/personaplex)).

## Open questions / uncertain or conflicting

- GPT-Live latency: 798 ms (vendor, via [fullduplex](https://www.fullduplex.ai/models/gpt-live-1)) vs 1.34 s TTFA ([AA](https://artificialanalysis.ai/speech-to-speech)).
- fullduplex.ai's "faithfulness" and "response time" are undefined; its weekly entries are AI-drafted.
- Newest Gemini Live id: docs show `gemini-3.1-flash-live-preview`, AA lists Gemini 3.8 Live.
- A reported 2027-01-20 shutdown of `gpt-realtime` in favour of 2.1 could not be confirmed on OpenAI's site.
- Nemotron VoiceChat licence: NGC pages disagree. Sesame open weights and API: unconfirmed.
- LiveKit turn detector v1 release date; Twilio gave no accuracy figures. Grok's "Full Duplex Bench" version is unstated.
- Joi-Bench's headline 55% conflicts with its own Table 6 (75–85% for the same agent).
- MOSS-Live release date (Nov 2, 11 or 12 in secondary sources) and licence.

## Verification (2026-11-17)

Load-bearing claims re-checked against primary pages. Confirmed: Artificial Analysis S2S scores and TTFA (page undated
except "As of July 2026" on its cascade table), FDB-v3 numbers, GPT-Live 1 pricing and delegation (billed per second),
Fish Live 3 claims (vendor), Twilio GA. Corrected: DuplexAct's metric is the *immediate* backchannel rate; Joi-Bench's
1.07–2.53 s is interruption latency only; Smart Turn is v3.2; Web Speech `processLocally` and `quality` have shipped;
Haru-4B's "~65 ms on a MacBook" is not on its model card (removed). Unverifiable: LiveKit's switch-over date (only the
blog date); FDB-v3 author affiliations; GPT-Live GA dates (only fullduplex.ai).

## Candidate lab experiments

1. **Turn-end arena:** *Which end-of-turn strategy cuts users off least for the latency it costs?* Silence timeout vs
   Claude judging transcript completeness vs Smart Turn v3 ONNX in-browser. Scripted traces; Live with Web Speech + Claude;
   Smart Turn runs locally (open source).
2. **Barge-in or backchannel:** *Can the agent tell "mm-hm" from a real interruption fast enough to stop speaking?*
   speechSynthesis output, Web Speech partials, Claude or Smart Turn classifier; logs stop latency. Live via browser APIs + Claude.
3. **Talker/thinker:** *Does a fast filler layer over a slow Claude backend keep perceived latency under 1 s while mock
   tools run, and what is lost on interruption?* Live via browser speech + Claude bridge; Joi-Bench-style scoring.
4. **Duplex timeline viewer:** *How do native full-duplex timings (overlap, gaps, yields) compare with our cascade?*
   Scripted-only replay of published two-channel samples; Live needs an outside key (GPT-Live, Gemini) or a local
   Moshi/PersonaPlex install (open source, heavy).
5. **Consent gate:** *What does a disclosure + voice-consent flow need before a cloned or custom voice speaks?*
   Scripted-only, built from the rules above; no voice cloning in the repo.
