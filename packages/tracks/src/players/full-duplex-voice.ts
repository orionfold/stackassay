import type { PlayerComparison } from '@stackassay/lab-kit'

/** Top five players for the full-duplex-voice track, researched 2026-11-18 (scratch research, checked before commit). */
export const fullDuplexVoicePlayers: PlayerComparison = {
  "asOf": "2026-11-18",
  "basis": "Breadth across the eight dimensions plus published evidence. These are the three hosted stacks with independent scores on Big Bench Audio, DuplexAct or Joi-Bench, and the two open frameworks that ship audio turn and barge-in models by default and carry most self-built voice agents.",
  "dimensions": [
    {
      "key": "reasoning-at-speed",
      "name": "Reasoning at first-audio latency",
      "sota": "Eleven Realtime v1 Max scores 98.8% on Big Bench Audio at 0.57 s to first audio, Phonic 1 98.9% at 0.61 s, Grok Voice 3.0 98.5% at 0.81 s (Artificial Analysis).",
      "coverage": {
        "level": "researched",
        "note": "Big Bench Audio and time-to-first-audio table cited from Artificial Analysis; no hosted speech-to-speech model run in the lab."
      }
    },
    {
      "key": "end-of-turn",
      "name": "End-of-turn detection",
      "sota": "Audio turn models replace silence timers. Examples are Pipecat Smart Turn v3.2 (8M parameters, 23 languages, about 65 ms on a cloud CPU) and LiveKit’s v1 detector (14 languages).",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 1, Smart Turn v3.2 was 95.9% right on 538 real clips with 5.4% cut-offs; transcript judges 83–84% with 27–33% cut-offs."
      }
    },
    {
      "key": "barge-in",
      "name": "Barge-in vs backchannel",
      "sota": "An audio model decides whether overlap is “mm-hm” or “stop”. LiveKit does it with adaptive interruption by default and Pipecat with Krisp VIVA interruption prediction; hosted models stop on cue 98–100% of the time (DuplexAct).",
      "coverage": {
        "level": "measured",
        "note": "Experiment 2 used 60 utterances; Haiku 95%, Jev 92% in 0.18 s, phrase list 78% (stopped for 43% of backchannels). Synthesised voices."
      }
    },
    {
      "key": "backchannel-generation",
      "name": "Backchannel generation",
      "sota": "Mostly absent. In DuplexAct only Raon, with a dedicated backchannel token, gives one when due 31.0% of the time; hosted models score 0.2–1.0%.",
      "coverage": {
        "level": "researched",
        "note": "DuplexAct rates cited in a benchmark table; no experiment generates or scores the agent’s own backchannels."
      }
    },
    {
      "key": "tools-under-interruption",
      "name": "Tools under interruption",
      "sota": "Async, cancellable tools, as in Gemini 3.8 Live non-blocking calls with INTERRUPT/WHEN_IDLE/SILENT and LiveKit CANCELLABLE tools; still, best Joi-Bench completion after a change is 55%.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 3, 15 of 18 changed runs executed a stale action when changes waited; 0 when the change cancelled the running call."
      }
    },
    {
      "key": "telephony-transport",
      "name": "Telephony and transports",
      "sota": "Native SIP in and out next to WebRTC, as in OpenAI SIP with outbound GPT-Live calls over TLS/SRTP and LiveKit SIP trunks plus its own phone numbers.",
      "coverage": {
        "level": "researched",
        "note": "Transports layer and phone/SIP choice from vendor docs; no call placed and no 8 kHz audio tested."
      }
    },
    {
      "key": "self-host-openness",
      "name": "Self-hosting and open parts",
      "sota": "Pipecat (BSD-2) with Smart Turn’s open weights, data and training script, and LiveKit’s self-hostable server and local v1-mini detector, run without a vendor key.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 4 Smart Turn ran in the tab (onnxruntime-web, ≈0.2 s) and on one CPU thread (≈0.1 s); open duplex models not run."
      }
    },
    {
      "key": "multilingual",
      "name": "Multilingual turn-taking",
      "sota": "ElevenLabs Agents claims 70+ languages with mid-call switching; Smart Turn covers 23 languages and LiveKit’s detector 14; open full-duplex models are mostly English.",
      "coverage": {
        "level": "researched",
        "note": "A capability row cites hosted vs open language coverage; every lab measurement is English only."
      }
    }
  ],
  "top": [
    {
      "name": "GPT-Live 1 and Realtime API",
      "who": "OpenAI",
      "url": "https://developers.openai.com/api/docs/models/gpt-live-1",
      "why": "The only hosted stack with a true full-duplex model, a delegated backend agent for tools, native SIP, and the best published tool-use scores.",
      "cells": {
        "reasoning-at-speed": {
          "level": "yes",
          "note": "GPT-Realtime-2 (High) 96.6% at 1.14 s; GPT-Live-1 90.1% at 1.34 s on Big Bench Audio (Artificial Analysis)."
        },
        "end-of-turn": {
          "level": "partial",
          "note": "Built into the model; no published turn accuracy. DuplexAct take-turn success 27.5% for GPT-Realtime-2.1."
        },
        "barge-in": {
          "level": "yes",
          "note": "DuplexAct stop success 100% (Realtime-2.1); Realtime 2 fastest interruption latency in Joi-Bench at 1.07 s."
        },
        "backchannel-generation": {
          "level": "no",
          "note": "In DuplexAct, GPT-Realtime-2.1 gives a backchannel when due 0.2% of the time; GPT-Live untested."
        },
        "tools-under-interruption": {
          "level": "leads",
          "note": "Best FDB-v3 Pass@1 0.600; Joi-Bench lowest omission (GPT-Live 3.5%) and best completion (Realtime 1.5 55%)."
        },
        "telephony-transport": {
          "level": "yes",
          "note": "SIP inbound, outbound for GPT-Live, TLS/SRTP, EU and India endpoints, sideband WebSocket, plus WebRTC."
        },
        "self-host-openness": {
          "level": "no",
          "note": "Hosted only; the voice model is swapped whole. The backend thinker can be any Responses-API model."
        },
        "multilingual": {
          "level": "unclear",
          "note": "No language list on the GPT-Live model page or SIP guide read for this review."
        }
      }
    },
    {
      "name": "Gemini Live API",
      "who": "Google",
      "url": "https://aistudio.google.com/docs/live-api/tools",
      "why": "Hosted speech-to-speech with the most explicit async tool semantics and a tool-cancellation message in its protocol.",
      "cells": {
        "reasoning-at-speed": {
          "level": "yes",
          "note": "Gemini 3.8 Live 91.7% at 1.18 s; Extended Thinking (High) 97.7% at 1.35 s (Artificial Analysis)."
        },
        "end-of-turn": {
          "level": "partial",
          "note": "Automatic activity detection; proactive audio in preview. DuplexAct take-turn 38.3% (3.1 Flash Live)."
        },
        "barge-in": {
          "level": "yes",
          "note": "DuplexAct stop success 100% (3.1 Flash Live); Joi-Bench interruption latency 2.38 s (3.8 Live)."
        },
        "backchannel-generation": {
          "level": "no",
          "note": "In DuplexAct, Gemini 3.1 Flash Live gives a backchannel when due 1.0% of the time."
        },
        "tools-under-interruption": {
          "level": "partial",
          "note": "NON_BLOCKING tools with INTERRUPT/WHEN_IDLE/SILENT on 3.8 Live, but Joi-Bench 15% completion, 54.5% omission."
        },
        "telephony-transport": {
          "level": "partial",
          "note": "Stateful WebSocket API; no native SIP found in the docs read, so phones go through a framework."
        },
        "self-host-openness": {
          "level": "no",
          "note": "Hosted only (Gemini API or Vertex AI); model swapped whole."
        },
        "multilingual": {
          "level": "yes",
          "note": "Vertex AI docs list 24 languages, switched without configuration."
        }
      }
    },
    {
      "name": "ElevenLabs Agents and Eleven Realtime",
      "who": "ElevenLabs",
      "url": "https://elevenlabs.io/docs/eleven-agents/customization/conversation-flow",
      "why": "Its cascade tops Big Bench Audio at the lowest latency, inside a hosted agent platform with turn-taking, SIP and the widest language claim.",
      "cells": {
        "reasoning-at-speed": {
          "level": "leads",
          "note": "Eleven Realtime v1 Max 98.8% at 0.57 s, the fastest first audio among systems above 98% (Artificial Analysis)."
        },
        "end-of-turn": {
          "level": "yes",
          "note": "Built-in turn-taking model with v3 Conversational (Feb 2026); Eager/Normal/Patient modes. No accuracy published."
        },
        "barge-in": {
          "level": "partial",
          "note": "Interruptions on or off; vendor blog says stop within 200 ms. No documented backchannel controls."
        },
        "backchannel-generation": {
          "level": "unclear",
          "note": "Not tested in DuplexAct; no backchannel feature in the conversation-flow docs."
        },
        "tools-under-interruption": {
          "level": "partial",
          "note": "Soft-timeout filler (0.5–8 s) covers slow LLM turns; cancelling a tool on interruption is not documented."
        },
        "telephony-transport": {
          "level": "yes",
          "note": "SIP trunking with Twilio, Telnyx, Exotel and self-hosted SIP; Realtime API WebSocket only at launch (press report)."
        },
        "self-host-openness": {
          "level": "partial",
          "note": "Bring your own LLM; the platform, turn model and voices are hosted only."
        },
        "multilingual": {
          "level": "yes",
          "note": "Claims 70+ languages with language detection and mid-call switching (vendor)."
        }
      }
    },
    {
      "name": "LiveKit Agents",
      "who": "LiveKit",
      "url": "https://livekit.com/blog/turn-detection-and-interruption-handling",
      "why": "Open framework that ships an audio turn detector, an audio barge-in model and cancellable async tools by default, over its own WebRTC and SIP.",
      "cells": {
        "reasoning-at-speed": {
          "level": "partial",
          "note": "A framework, so reasoning and latency come from the LLM or realtime model plugged in."
        },
        "end-of-turn": {
          "level": "yes",
          "note": "Audio turn detector v1 (hosted, default on LiveKit Cloud) and v1-mini on CPU; 14 languages. No accuracy in post."
        },
        "barge-in": {
          "level": "yes",
          "note": "Adaptive interruption, where an audio model separates backchannels from barge-ins, default where available. No numbers."
        },
        "backchannel-generation": {
          "level": "unclear",
          "note": "Filler lines during tool waits (ctx.with_filler), but no backchannel generation documented."
        },
        "tools-under-interruption": {
          "level": "yes",
          "note": "Async tools in 1.6.0 (2026-06-11) with a CANCELLABLE flag, cancel_task and progress updates; interrupting does not cancel."
        },
        "telephony-transport": {
          "level": "leads",
          "note": "WebRTC media server, SIP inbound and outbound, LiveKit Phone Numbers; turn detector handles 8 kHz phone audio."
        },
        "self-host-openness": {
          "level": "yes",
          "note": "Server and Agents SDK self-hostable; v1-mini turn detector runs locally on CPU; full v1 is hosted."
        },
        "multilingual": {
          "level": "yes",
          "note": "Turn detector thresholds per language for 14 languages; STT and TTS through plugins."
        }
      }
    },
    {
      "name": "Pipecat with Smart Turn",
      "who": "Daily",
      "url": "https://github.com/pipecat-ai/smart-turn",
      "why": "The most open stack, a BSD-2 pipeline whose default turn model, data and training code are public, and the end-of-turn model this lab verified.",
      "cells": {
        "reasoning-at-speed": {
          "level": "partial",
          "note": "A framework, so reasoning and latency come from the services plugged in."
        },
        "end-of-turn": {
          "level": "leads",
          "note": "Smart Turn v3.2 default; 23 languages; independently reproduced at 95.9% on 538 English clips in this lab."
        },
        "barge-in": {
          "level": "yes",
          "note": "Min-words start strategy or Krisp VIVA interruption prediction (optional); cancel_on_interruption for tools."
        },
        "backchannel-generation": {
          "level": "unclear",
          "note": "No backchannel generation documented in the interruptions or turn-strategy docs."
        },
        "tools-under-interruption": {
          "level": "yes",
          "note": "InterruptionFrame cancels LLM and TTS; tools with cancel_on_interruption=True emit FunctionCallCancelFrame."
        },
        "telephony-transport": {
          "level": "yes",
          "note": "SmallWebRTC, Daily, LiveKit, MoQ; Twilio and Telnyx media streams over WebSocket. SIP not on transport page."
        },
        "self-host-openness": {
          "level": "leads",
          "note": "BSD-2 framework; Smart Turn weights, datasets and training script open; ONNX runs on CPU and in a browser tab."
        },
        "multilingual": {
          "level": "yes",
          "note": "Smart Turn covers 23 languages with a CC BY 4.0 test set of 31.5k clips."
        }
      }
    }
  ],
  "others": [
    {
      "name": "Grok Voice 3.0 (xAI)",
      "reason": "Ranks first on Artificial Analysis’ speech-to-speech index (86.9) at $0.08 per minute, but it is one model with no documented tool, SIP or cancellation features."
    },
    {
      "name": "Phonic 1",
      "reason": "98.9% Big Bench Audio at 0.61 s, a strong talker, but no independent turn, barge-in or tool evidence yet."
    },
    {
      "name": "Moshi (Kyutai)",
      "reason": "The original open full-duplex model (CC-BY); about 200 ms responses but 4.4% on Big Bench Audio."
    },
    {
      "name": "PersonaPlex (NVIDIA)",
      "reason": "Narrower. An open 7B Moshi fine-tune for persona control, 19.1% on Big Bench Audio."
    },
    {
      "name": "Nemotron Labs VoiceChat (NVIDIA)",
      "reason": "Open talker/thinker model with on-hold tool lines, but English only, 27.0% on Big Bench Audio and an unclear licence."
    },
    {
      "name": "Raon-SpeechChat",
      "reason": "Research model that leads DuplexAct backchannels (31.0%) but recovers from interruptions only 14.4% of the time."
    },
    {
      "name": "Sophon-Realtime",
      "reason": "Apache-2.0 model speaking the OpenAI Realtime protocol (v1.0, Nov 2026); too new for independent scores."
    },
    {
      "name": "Qwen Audio 3.0 Realtime (Alibaba)",
      "reason": "99.2% Big Bench Audio and 98.4% Full Duplex Bench, but 1.54 s to first audio and little Western tooling."
    },
    {
      "name": "Vapi and Retell",
      "reason": "Hosted cascades built on the same parts; advertised 500–800 ms latency is unaudited."
    },
    {
      "name": "Twilio ConversationRelay Smart Turn",
      "reason": "Narrower. A turn detector for Twilio calls (GA 13 Nov 2026) with no published accuracy."
    },
    {
      "name": "Fish Audio Live 3",
      "reason": "Claims backchannels and 186 ms responses (vendor, best case) with no independent score."
    },
    {
      "name": "Krisp VIVA",
      "reason": "A component of a stack. Its interruption-prediction model plugs into Pipecat for barge-in."
    }
  ],
  "sources": [
    {
      "title": "Speech-to-speech leaderboard (Artificial Analysis)",
      "url": "https://artificialanalysis.ai/speech-to-speech"
    },
    {
      "title": "GPT-Live 1 model page (OpenAI)",
      "url": "https://developers.openai.com/api/docs/models/gpt-live-1"
    },
    {
      "title": "Realtime and GPT-Live over SIP (OpenAI)",
      "url": "https://developers.openai.com/api/docs/guides/realtime-sip"
    },
    {
      "title": "Live API tool use (Google)",
      "url": "https://aistudio.google.com/docs/live-api/tools"
    },
    {
      "title": "Conversation flow (ElevenLabs Agents docs)",
      "url": "https://elevenlabs.io/docs/eleven-agents/customization/conversation-flow"
    },
    {
      "title": "Turn detection and interruption handling (LiveKit)",
      "url": "https://livekit.com/blog/turn-detection-and-interruption-handling"
    },
    {
      "title": "Async tools for voice agents (LiveKit)",
      "url": "https://livekit.com/blog/async-tools-voice-agents"
    },
    {
      "title": "Smart Turn (Pipecat)",
      "url": "https://github.com/pipecat-ai/smart-turn"
    },
    {
      "title": "Interruptions (Pipecat docs)",
      "url": "https://docs.pipecat.ai/pipecat/fundamentals/interruptions"
    },
    {
      "title": "Choosing a transport (Pipecat docs)",
      "url": "https://docs.pipecat.ai/client/concepts/choosing-a-transport"
    },
    {
      "title": "Grok Voice 3.0 (xAI)",
      "url": "https://x.ai/news/grok-voice-3"
    },
    {
      "title": "DuplexAct, arXiv 2610.17738",
      "url": "https://arxiv.org/html/2610.17738"
    },
    {
      "title": "Joi-Bench-Task, arXiv 2611.12118",
      "url": "https://arxiv.org/html/2611.12118"
    },
    {
      "title": "Full-Duplex-Bench v3, arXiv 2604.04847",
      "url": "https://arxiv.org/abs/2604.04847"
    }
  ],
  "gaps": [
    "No hosted speech-to-speech stack (GPT-Live, Gemini Live, Eleven Realtime) has been run in the lab, so the reasoning, barge-in and tool rows for the market leaders rest on outside benchmarks.",
    "Barge-in was measured only with transcript classifiers on synthesised voices; the shipped audio barge-in models (LiveKit adaptive interruption, Krisp VIVA) were not compared on real overlapping speech.",
    "Every measurement is English, though Smart Turn’s test set covers 23 languages and buyers compare on language reach.",
    "The players list omits ElevenLabs Agents and Phonic, the two fastest systems above 98% on Big Bench Audio, and Qwen Audio 3.0 Realtime.",
    "Backchannel generation is cited from DuplexAct but never measured; Experiment 2 only tests detecting them.",
    "The lab’s cancel-on-change contract is not set against the async tool semantics vendors now ship (Gemini’s scheduling modes, LiveKit’s rule that interrupting is not cancelling).",
    "Telephony is unmeasured, with no 8 kHz phone audio through the turn detector and no SIP call, although phones are where most voice agents run."
  ]
}
