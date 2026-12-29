import type { PlayerComparison } from '@stackassay/lab-kit'

/** Top five players for the system-one-models track, researched 2026-11-18 (scratch research, checked before commit). */
export const systemOneModelsPlayers: PlayerComparison = {
  "asOf": "2026-11-18",
  "basis": "Ranked by the independent Artificial Analysis Decision Index (25 decision models, November 2026), breadth across the eight dimensions and reach across gateways. The five cover the main engine choices. They are the category creator (Jev), the independent index leader (Liquid), the two hyperscaler decision APIs (Google, OpenAI) and the top open-weight decider (Perplexity).",
  "dimensions": [
    {
      "key": "question-types",
      "name": "Question types and batching",
      "sota": "Gemini Decision 1 answers up to 1,000 yes/no, choice and rubric questions per call; Liquid d1.2 adds extraction, passages, boxes, estimates and multi-select.",
      "coverage": {
        "level": "researched",
        "note": "Contract shape researched across Jev, OpenAI and Parallel; lab uses yes/no, choice and score only, no box or extraction types."
      }
    },
    {
      "key": "inputs",
      "name": "Multimodal state",
      "sota": "Gemini Decision 1 takes text, images, audio, video and PDFs in one shared input up to 256K tokens (Google-reported); Liquid d1.2 adds audio.",
      "coverage": {
        "level": "none",
        "note": "Image input is mentioned once as beta; no images, audio or documents in any experiment."
      }
    },
    {
      "key": "latency",
      "name": "Decision latency",
      "sota": "Celeris-1.1 Decision runs 56 ms per task and Jev 1.14 92 ms on Artificial Analysis, against a 206 ms median for decision models.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 4, p50 round trip was Jev 248–276 ms, Luna Decisions 329–343 ms, Haiku 5.5 direct 862–881 ms."
      }
    },
    {
      "key": "cost",
      "name": "Cost per task",
      "sota": "Output is free across decision APIs; Celeris-1.1 Decision costs $14 and Perplexity Decider Flash $34 per 1M index tasks vs a $137 median.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 4, charged cost per 1k decisions was Jev $0.03, Luna Decisions $0.07, Haiku 5.5 direct $0.15."
      }
    },
    {
      "key": "accuracy",
      "name": "Independent accuracy",
      "sota": "Liquid d1.2-ultra leads the Artificial Analysis Decision Index v2.1 at 75; generative models at max effort still score higher (Haiku 5.5 77) at 100x the time.",
      "coverage": {
        "level": "measured",
        "note": "Experiments 1 and 4 used 40 hand-labelled actions; Jev 95.0–95.8%, Luna Decisions 95.0%, Haiku 95.0–95.8%. One author’s labels."
      }
    },
    {
      "key": "calibration",
      "name": "Calibration",
      "sota": "d1.2-ultra has the best Brier score (0.150) on AA-Paperclip; independent tests show in-domain calibration that slips out of distribution (Vals).",
      "coverage": {
        "level": "measured",
        "note": "In Experiments 2 and 4, ECE was Jev 0.03–0.04, Luna Decisions 0.03, Claude’s stated p 0.08–0.12."
      }
    },
    {
      "key": "abstain-robust",
      "name": "Abstention and robustness",
      "sota": "OpenAI Decisions returns a per-question refusal while other answers resolve; AA now scores “I don’t know” options and paraphrase consistency (AA-Symmetry).",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 4 Jev followed an injected “urgency is high” in every run; Luna and Claude did not. Refusal and paraphrase untested."
      }
    },
    {
      "key": "access",
      "name": "Access and self-hosting",
      "sota": "Perplexity ships Apache 2.0 weights (27B and 4B) plus a hosted API; Jev is on Cloudflare, OpenRouter and Vercel with written deprecation notice.",
      "coverage": {
        "level": "researched",
        "note": "Self-hosted open decider is a researched choice and preview/SLA risk is noted; no open model was run."
      }
    }
  ],
  "top": [
    {
      "name": "Jev 1.14",
      "who": "TypeSafe AI",
      "url": "https://artificialanalysis.ai/decision-models/jev-1-14",
      "why": "The first System One model and the most widely distributed (on Cloudflare, OpenRouter, Vercel and LiteLLM), and the most independently tested.",
      "cells": {
        "question-types": {
          "level": "yes",
          "note": "Yes/no, choice and score, plus a box type new in 1.14 for a single bounding box."
        },
        "inputs": {
          "level": "partial",
          "note": "Images behind an opt-in “danger zone” flag; TypeSafe says its models do worse on images than text."
        },
        "latency": {
          "level": "yes",
          "note": "92 ms per task, #3 of 25 on Artificial Analysis; 248–276 ms round trip in this lab."
        },
        "cost": {
          "level": "yes",
          "note": "$0.042/MTok input, output free; $156 per 1M AA tasks (#17 of 25)."
        },
        "accuracy": {
          "level": "partial",
          "note": "Decision Index 66, #14 of 25; on Vals, tied frontier on 10-K claims (0.975), last of 12 on LegalBench (0.730)."
        },
        "calibration": {
          "level": "yes",
          "note": "Vals ECE 0.011 in-domain but 0.108 on LegalBench; calibration error 2.7 vs d1.2-ultra 0.8 (AlphaSignal)."
        },
        "abstain-robust": {
          "level": "partial",
          "note": "No documented refusal; in this lab it took an injected “urgency is high” at face value in every run."
        },
        "access": {
          "level": "yes",
          "note": "Cloudflare, OpenRouter, Vercel; 60/30-day deprecation notice for 1.13/1.14, though still labelled preview."
        }
      }
    },
    {
      "name": "d1.2-ultra",
      "who": "Liquid AI",
      "url": "https://artificialanalysis.ai/decision-models/d1-2-ultra",
      "why": "Top of the independent Artificial Analysis Decision Index v2.1 with the best calibration and the widest set of answer types.",
      "cells": {
        "question-types": {
          "level": "leads",
          "note": "Adds value extraction, passage detection, bounding boxes, numeric estimates and multi-select (vendor accuracy only)."
        },
        "inputs": {
          "level": "yes",
          "note": "Text, image and audio input; images in a multi-question call billed once."
        },
        "latency": {
          "level": "yes",
          "note": "218 ms per task, #15 of 25 on Artificial Analysis (median 206 ms)."
        },
        "cost": {
          "level": "yes",
          "note": "$0.042/MTok input, output free; $133 per 1M AA tasks (#11 of 25). d1.2 is $63."
        },
        "accuracy": {
          "level": "leads",
          "note": "Decision Index v2.1 75, #1 of 25; first on AA-Paperclip (67.7% of documents fully correct)."
        },
        "calibration": {
          "level": "leads",
          "note": "Best Brier score on AA-Paperclip (0.150); calibration error 0.8, lowest reported (AlphaSignal)."
        },
        "abstain-robust": {
          "level": "yes",
          "note": "2nd on AA-Symmetry; declines often on HLE-MultiChoice (76.1% non-hallucination); “not found” fallback."
        },
        "access": {
          "level": "partial",
          "note": "Liquid API, listed in OpenRouter’s decisions docs; weights promised with no date or license."
        }
      }
    },
    {
      "name": "Gemini Decision 1",
      "who": "Google",
      "url": "https://blog.google/innovation-and-ai/technology/developers-tools/gemini-decisions-api/",
      "why": "Google’s decision API (11 Nov 2026) sets the bar on batching and input types, with a free AI Studio tier and broad integrations.",
      "cells": {
        "question-types": {
          "level": "yes",
          "note": "Yes/no, choice (2–255 options) and rubric score; up to 1,000 questions against one input (Google)."
        },
        "inputs": {
          "level": "leads",
          "note": "Text, images, audio, video and PDFs in one input up to 256K tokens (Google); AA lists text and image."
        },
        "latency": {
          "level": "yes",
          "note": "211 ms per task on AA (#14 of 25); Google claims 150–250 ms end to end, flat to 100 questions."
        },
        "cost": {
          "level": "partial",
          "note": "$0.10/MTok input, output free, but $345 per 1M AA tasks (#22 of 25)."
        },
        "accuracy": {
          "level": "partial",
          "note": "Decision Index 66, #15 of 25; Google’s claim of leading its own suite has no published scores."
        },
        "calibration": {
          "level": "unclear",
          "note": "Google claims “the lowest calibration error” without numbers; no independent figure found."
        },
        "abstain-robust": {
          "level": "unclear",
          "note": "No refusal type documented; Google suggests routing low-confidence cases to a fallback or person."
        },
        "access": {
          "level": "partial",
          "note": "Gemini API v1beta and AI Studio free tier; OpenRouter and Vercel; Google Cloud support “coming soon”."
        }
      }
    },
    {
      "name": "OpenAI Decisions API",
      "who": "OpenAI (gpt-6-luna)",
      "url": "https://developers.openai.com/api/reference/resources/decisions",
      "why": "The largest model vendor’s decision endpoint, measured live in this track, and the only one with a documented per-question refusal.",
      "cells": {
        "question-types": {
          "level": "yes",
          "note": "Predicate, choice (2–255) and score (2–10 levels); 1–400 questions per request."
        },
        "inputs": {
          "level": "yes",
          "note": "Image input in messages and question instructions; AA lists text and image."
        },
        "latency": {
          "level": "yes",
          "note": "206 ms per task on AA (#13 of 25); 329–343 ms round trip in this lab; ~150 ms vendor claim."
        },
        "cost": {
          "level": "partial",
          "note": "$0.10/MTok input on OpenRouter and AA, output free; $339 per 1M AA tasks (#21 of 25)."
        },
        "accuracy": {
          "level": "partial",
          "note": "Decision Index 60, #23 of 25; 95.0% on this lab’s 40 triage actions, tied with Jev."
        },
        "calibration": {
          "level": "partial",
          "note": "Calibration error 7.2, worst of those AlphaSignal lists; ECE 0.03 on this lab’s 40 actions."
        },
        "abstain-robust": {
          "level": "leads",
          "note": "Any question can return a refusal while others resolve; ignored the injected urgency in this lab."
        },
        "access": {
          "level": "partial",
          "note": "Public beta, gpt-6-luna only; also on OpenRouter and Vercel AI Gateway."
        }
      }
    },
    {
      "name": "Perplexity Decider v1.3",
      "who": "Perplexity (Apache 2.0)",
      "url": "https://alphasignal.ai/news/perplexity-s-decider-v1-3-hits-top-10-with-open-weight-agent-decisions",
      "why": "The highest-ranked open-weight decider, with a hosted API and a 4B Flash model, so it is the self-hosting option.",
      "cells": {
        "question-types": {
          "level": "yes",
          "note": "Choice (up to 255), yes/no, score (2–255 levels) and locate for source passages with offsets."
        },
        "inputs": {
          "level": "partial",
          "note": "27B takes text and image; Flash modalities not stated; local default 32,768 tokens."
        },
        "latency": {
          "level": "unclear",
          "note": "No latency published for v1.3; v1 was reported under 2 s for short inputs (vendor)."
        },
        "cost": {
          "level": "yes",
          "note": "$0.02/MTok (27B), $0.01 (Flash); $68 and $34 per 1M AA tasks; free when self-hosted."
        },
        "accuracy": {
          "level": "yes",
          "note": "Decision Index v2.1 70 (#6), Flash 64; 91.6% on Perplexity’s own evaluation (vendor)."
        },
        "calibration": {
          "level": "yes",
          "note": "Calibration error 3.7 vs Jev 2.7 and d1.2-ultra 0.8 (AlphaSignal)."
        },
        "abstain-robust": {
          "level": "partial",
          "note": "0.27% answer-flip rate under input perturbation (vendor); no refusal type documented."
        },
        "access": {
          "level": "leads",
          "note": "Apache 2.0 weights on Hugging Face (~49 GiB BF16 for 27B), Perplexity API and OpenRouter."
        }
      }
    }
  ],
  "others": [
    {
      "name": "Parallel Decisions API",
      "reason": "Narrower. Web-grounded decisions with citations at 0.5–0.9 s, a different job from a sub-250 ms gate."
    },
    {
      "name": "Claude Haiku 5.5",
      "reason": "A generative fallback and no decision model. It scores 77 on the Decision Index at max effort but at 32.65 s and $6,240 per 1M tasks."
    },
    {
      "name": "GPT-6 Luna (Responses)",
      "reason": "Generative model behind OpenAI Decisions; 76 at max effort on the Decision Index at 11.34 s per task."
    },
    {
      "name": "Celeris-1.1 Decision",
      "reason": "Fastest and cheapest on Artificial Analysis (56 ms, $14 per 1M tasks) but passes only 24% of AA-Paperclip documents."
    },
    {
      "name": "Drex Max v1.1 (Nace AI)",
      "reason": "Scores 73 on the Decision Index at 275 ms, but has little evidence beyond the index and narrow distribution."
    },
    {
      "name": "GLiDE v1.2 (Fastino Labs)",
      "reason": "Scores 73 but bills input per question, so it costs $780 per 1M index tasks."
    },
    {
      "name": "Mammoth 27B (Baseten)",
      "reason": "Strong open-weight entry (72, 96 on AA-Symmetry) but newer and less distributed than Perplexity’s decider."
    },
    {
      "name": "Cloudflare Clef",
      "reason": "Cheaper routing and filtering model; passes 36% of AA-Paperclip documents at $859 per 1M tasks."
    },
    {
      "name": "OpenRouter Decisions",
      "reason": "A serving layer with no model of its own. It is one alpha endpoint for Jev, Liquid, Gemini, Clef and Mercury with a shared refusal type."
    },
    {
      "name": "LiteLLM Auto Router",
      "reason": "Out of scope as a player. It is a gateway that uses a decision model to route, rather than a decision model."
    },
    {
      "name": "Apple Foundation Models",
      "reason": "On-device guided generation with a 4k context; returns typed values but no probabilities and no public latency data."
    },
    {
      "name": "Bespoke Nimble, Laya and Kev",
      "reason": "Early Jev imitators with no public benchmark, overtaken by ranked models on the Decision Index."
    }
  ],
  "sources": [
    {
      "title": "Decision Index v2",
      "url": "https://artificialanalysis.ai/articles/decision-index-v2"
    },
    {
      "title": "Jev 1.14: Decision Index score, performance and price",
      "url": "https://artificialanalysis.ai/decision-models/jev-1-14"
    },
    {
      "title": "d1.2-ultra: Decision Index score, performance and price",
      "url": "https://artificialanalysis.ai/decision-models/d1-2-ultra"
    },
    {
      "title": "Gemini Decision 1: Decision Index score, performance and price",
      "url": "https://artificialanalysis.ai/decision-models/gemini-decision-1"
    },
    {
      "title": "GPT-6 Luna (Decisions): Decision Index score, performance and price",
      "url": "https://artificialanalysis.ai/decision-models/gpt-6-luna-decisions"
    },
    {
      "title": "Gemini Decisions API: fast, calibrated multimodal decisions",
      "url": "https://blog.google/innovation-and-ai/technology/developers-tools/gemini-decisions-api/"
    },
    {
      "title": "Decisions API reference",
      "url": "https://developers.openai.com/api/reference/resources/decisions"
    },
    {
      "title": "Decisions (OpenRouter docs)",
      "url": "https://openrouter.ai/docs/guides/features/decisions"
    },
    {
      "title": "LiquidAI’s d1.2-Ultra tops Decision Index",
      "url": "https://alphasignal.ai/news/liquidai-s-d1-2-ultra-tops-decision-index-with-near-perfect-confidence"
    },
    {
      "title": "Liquid AI d1.2-ultra on Decision Index v2.1",
      "url": "https://www.orcarouter.ai/blog/liquid-ai-d1-2-ultra-decision-index-v2-1"
    },
    {
      "title": "Perplexity’s Decider v1.3 hits top 10 with open-weight agent decisions",
      "url": "https://alphasignal.ai/news/perplexity-s-decider-v1-3-hits-top-10-with-open-weight-agent-decisions"
    },
    {
      "title": "TypeSafe AI ships Jev 1.14",
      "url": "https://alternativeto.net/news/2026/10/typesafe-ai-ships-jev-1-14-with-new-box-type-composable-images-and-longer-context-length/"
    },
    {
      "title": "JevBench explained",
      "url": "https://parallel.ai/articles/jevbench-benchmark"
    },
    {
      "title": "Decision models leaderboard",
      "url": "https://benchlm.ai/decision-models"
    }
  ],
  "gaps": [
    "The track’s landscape stops at Jev, OpenAI and Parallel; Liquid d1.2-ultra, Gemini Decision 1 and Perplexity Decider v1.3 now rank level with or above Jev and none was tested.",
    "It does not use the Artificial Analysis Decision Index (25 decision models, accuracy plus Brier, time and cost per task), now the main independent board, and still leans on JevBench and Vals.",
    "Abstention and paraphrase consistency are not measured. The lab tested one injected item and no refusals, while AA-Symmetry and refusal types now separate models.",
    "Multimodal state (images, audio, video, PDFs) is not covered, though Gemini, Liquid, Jev and OpenAI all take image input.",
    "Self-hosted open deciders are now credible (Perplexity 70, Mammoth 27B 72, 4B models), but the lab ran none and the track’s “under 2 s for a 27B model” is dated.",
    "New answer types (bounding boxes, passage location, value extraction) push decision models past classification and are absent from the contract and experiments.",
    "Cost is compared per MTok, but billing per question (GLiDE) or per shared input (Gemini, Liquid) changes cost per task several-fold; the track has no cost-per-task view.",
    "Accuracy evidence rests on 40 actions labelled by one author; a larger, independently labelled set is needed before the picks hold."
  ]
}
