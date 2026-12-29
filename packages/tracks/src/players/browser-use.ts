import type { PlayerComparison } from '@stackassay/lab-kit'

/** Top five players for the browser-use track, researched 2026-11-18 (scratch research, checked before commit). */
export const browserUsePlayers: PlayerComparison = {
  "asOf": "2026-11-18",
  "basis": "Breadth across the eight dimensions with public documentation behind each claim. That gives the three frontier labs that ship both a consumer browser agent and a developer surface, and the two developer platforms with the most adoption and the most shipped capability in 2026 (Browserbase’s changelog, Browser Use’s ≈121k-star open-source agent). Meta Muse leads agent traffic but publishes almost nothing a buyer can compare on.",
  "dimensions": [
    {
      "key": "task-success",
      "name": "Task success on live sites",
      "sota": "Claude Fable 5 scores 86.0% on OSWorld-Verified (independently measured) against a 72.4% human baseline; on Browser Use’s 180 live-site tasks GPT-6.1 Sol leads at 81.3 (vendor-run, Oct 2026).",
      "coverage": {
        "level": "researched",
        "note": "OSWorld-Verified and Online-Mind2Web numbers sourced; lab runs are simulated sites, live n = 1, not a success rate."
      }
    },
    {
      "key": "perception",
      "name": "Perception: refs and pixels",
      "sota": "Anthropic’s browser_toolset_20260801 targets either an accessibility-tree ref or a viewport coordinate and documents when to use each (refs by default, pixels for canvas, video and cross-origin frames).",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 1’s cart task, pixels ≈2.1k tokens vs refs ≈0.6k; shuffled layout makes the pixel plan buy the wrong shirt."
      }
    },
    {
      "key": "where-it-runs",
      "name": "Where it runs",
      "sota": "OpenAI covers all three placements, with a local app browser, a Chrome extension in the user’s signed-in tabs, and ChatGPT Work’s cloud browser that keeps working after the user closes the laptop.",
      "coverage": {
        "level": "researched",
        "note": "Choice set (own browser, per-user cloud, dev cloud, AI browser) and HUMAN traffic shares; no lab runs in a real or cloud browser."
      }
    },
    {
      "key": "site-cooperation",
      "name": "Site-declared tools (WebMCP)",
      "sota": "Pages register tools through document.modelContext (Chrome 149 origin trial, W3C CG draft); Stagehand 4.1 to 4.3 calls WebMCP tools, including in iframes, with tool-change hooks.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 1, a WebMCP shim finishes the cart task in 3 calls and ≈0.15k tokens, cheapest of the three modes (simulated site)."
      }
    },
    {
      "key": "identity-access",
      "name": "Agent identity and site access",
      "sota": "ChatGPT Work’s cloud browser signs every request with Web Bot Auth (RFC 9421, Signature-Agent https://chatgpt.com) that Cloudflare verifies; stealth vendors instead claim 80 to 90% pass rates on bot-protected sites.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 5, Web Bot Auth signing and verification work with Cloudflare’s library. Stealth and blocking rates not tested."
      }
    },
    {
      "key": "credentials",
      "name": "Credential custody",
      "sota": "Browserbase pairs 1Password for Agents (autofill without the model seeing passwords), dashboard Secrets and Authenticated Fetch on saved cookies; OpenAI hides sign-in forms from the model behind a phishing check.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 3, a credential vault is one of five defenses in the attack matrix; it alone does not stop the alt-text attack."
      }
    },
    {
      "key": "injection-safety",
      "name": "Injection defense and approvals",
      "sota": "Anthropic reports 0% attack success for Opus 5 and 0.3% for Fable 5 with probes plus a classifier (vendor-measured), and uses the classifier to auto-approve actions that match the request.",
      "coverage": {
        "level": "measured",
        "note": "Experiment 3 ran 5 attacks × defenses; allowlist stops 3, only all five together stop all. Experiment 5 covers approval thresholds."
      }
    },
    {
      "key": "cost-replay",
      "name": "Cost and deterministic replay",
      "sota": "Stagehand caches act, observe and extract server-side and replays them with no model tokens, falling back to inference when a selector breaks; Browser Use’s fast agent runs at a median $0.006 per task.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 4, live learn 7 calls in 23.1 s, replay 0 calls in 17 ms; a renamed button costs a 3-call self-heal."
      }
    }
  ],
  "top": [
    {
      "name": "Claude in Chrome + browser toolset",
      "who": "Anthropic",
      "url": "https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool",
      "why": "The top independently measured model, the most fully specified developer contract for hybrid perception, and the most published injection data.",
      "cells": {
        "task-success": {
          "level": "leads",
          "note": "Claude Fable 5 scores 86.0% on OSWorld-Verified (independent) vs a 72.4% human baseline; Opus 5 83.4%."
        },
        "perception": {
          "level": "leads",
          "note": "27 tools (31 with opt-ins); act by accessibility ref or viewport coordinate, with documented rules for each."
        },
        "where-it-runs": {
          "level": "partial",
          "note": "Extension in the user’s signed-in Chrome (GA 26 Aug 2026); API toolset is client-run. No hosted cloud browser; no mobile."
        },
        "site-cooperation": {
          "level": "unclear",
          "note": "Neither the toolset docs nor the GA post mention WebMCP or site-declared tools."
        },
        "identity-access": {
          "level": "no",
          "note": "No agent identity or anti-bot feature; docs say sites see your executor’s network identity."
        },
        "credentials": {
          "level": "partial",
          "note": "Extension reuses the user’s logins; toolset docs advise a fresh profile with no credentials. No vault."
        },
        "injection-safety": {
          "level": "leads",
          "note": "Probes + classifier gave 0% attack success on Opus 5, 0.3% on Fable 5 (vendor-measured); classifier auto-approves."
        },
        "cost-replay": {
          "level": "partial",
          "note": "Prompt caching via cache_control; no action caching or replay of learned paths."
        }
      }
    },
    {
      "name": "ChatGPT Work cloud browser + Codex for Chrome",
      "who": "OpenAI",
      "url": "https://learn.chatgpt.com/docs/browser?surface=app",
      "why": "The widest choice of where the agent runs, declared signed identity, and about 30% of agent traffic (HUMAN, Oct 2026).",
      "cells": {
        "task-success": {
          "level": "yes",
          "note": "GPT-6.1 Sol tops Browser Use’s 180-task live benchmark at 81.3 (third-party but vendor-run, Oct 2026)."
        },
        "perception": {
          "level": "unclear",
          "note": "Docs don’t say whether the agent reads the accessibility tree or screenshots; full CDP needs per-site approval."
        },
        "where-it-runs": {
          "level": "leads",
          "note": "Local app browser, Chrome extension (Chrome, Edge, Brave and more) and a cloud browser that runs after you close the laptop."
        },
        "site-cooperation": {
          "level": "unclear",
          "note": "No WebMCP or site-tool support in the browser docs."
        },
        "identity-access": {
          "level": "leads",
          "note": "Cloud browser signs requests with Web Bot Auth (Signature-Agent https://chatgpt.com); Cloudflare verifies them."
        },
        "credentials": {
          "level": "yes",
          "note": "Secure sign-in form keeps credentials from the model; a review model checks for phishing; cloud sessions persist."
        },
        "injection-safety": {
          "level": "yes",
          "note": "Per-site permissions; asks before submits, purchases and deletes. No published attack-success rate on these pages."
        },
        "cost-replay": {
          "level": "unclear",
          "note": "No caching or replay of learned paths documented; sold inside paid ChatGPT plans."
        }
      }
    },
    {
      "name": "Gemini in Chrome + Gemini computer use",
      "who": "Google",
      "url": "https://aistudio.google.com/docs/computer-use",
      "why": "Owns the browser most agents run in, co-authors WebMCP and runs its origin trial, and ships a computer-use API with built-in safety decisions.",
      "cells": {
        "task-success": {
          "level": "yes",
          "note": "Gemini 3.6 Flash scores 83.0% on OSWorld-Verified (provider-reported)."
        },
        "perception": {
          "level": "partial",
          "note": "The Computer use API takes screenshots in and gives normalized 0–999 coordinates out; no DOM or ref targeting documented."
        },
        "where-it-runs": {
          "level": "partial",
          "note": "Auto browse in the user’s Chrome (US AI Pro and Ultra preview); the API leaves execution to your client."
        },
        "site-cooperation": {
          "level": "partial",
          "note": "WebMCP origin trial from Chrome 149 (Jun 2026); Gemini in Chrome support announced as coming soon at I/O."
        },
        "identity-access": {
          "level": "unclear",
          "note": "No agent identity or signed-request mechanism found in the docs read."
        },
        "credentials": {
          "level": "partial",
          "note": "Auto browse acts in the user’s signed-in Chrome; no agent-specific vault documented."
        },
        "injection-safety": {
          "level": "yes",
          "note": "safety_decision require_confirmation or blocked per action; opt-in screenshot injection detection."
        },
        "cost-replay": {
          "level": "unclear",
          "note": "No caching or replay of learned paths documented."
        }
      }
    },
    {
      "name": "Browserbase + Stagehand",
      "who": "Browserbase",
      "url": "https://www.browserbase.com/changelog",
      "why": "The developer platform that shipped the most against these dimensions in 2026, with WebMCP, caching, verified sessions, credential handling and navigation policies.",
      "cells": {
        "task-success": {
          "level": "unclear",
          "note": "No published task-success rate for Browserbase Agents or Stagehand found."
        },
        "perception": {
          "level": "yes",
          "note": "act, observe and extract over the page structure; vision-based extraction added in Stagehand 3.5 (Jun 2026)."
        },
        "where-it-runs": {
          "level": "partial",
          "note": "Developer cloud browsers with pause and resume for human steps; not an agent in the user’s own browser."
        },
        "site-cooperation": {
          "level": "leads",
          "note": "Stagehand 4.1–4.3 (Sep–Oct 2026) added WebMCP tools, iframe support and tool-change hooks."
        },
        "identity-access": {
          "level": "yes",
          "note": "Verified mode gives sessions a verifiable identity (May 2026, method unstated); 78.5% on a rival’s stealth bench."
        },
        "credentials": {
          "level": "leads",
          "note": "1Password for Agents (22 Oct), dashboard Secrets (10 Nov), Authenticated Fetch on saved cookies (27 Oct)."
        },
        "injection-safety": {
          "level": "partial",
          "note": "Navigation Policies limit site categories and domains (4 Nov 2026); no injection classifier documented."
        },
        "cost-replay": {
          "level": "leads",
          "note": "Server-side cache of act, observe and extract; zero tokens on a hit, full inference if the selector breaks."
        }
      }
    },
    {
      "name": "Browser Use",
      "who": "Browser Use (open source + cloud)",
      "url": "https://browser-use.com/",
      "why": "The most adopted open-source browser agent (≈121k GitHub stars) plus a cloud with the lowest published per-task and per-hour prices.",
      "cells": {
        "task-success": {
          "level": "yes",
          "note": "Own agent ≈72.9 on its 180-task Bench v2.1 (vendor-run); its 97% Online-Mind2Web used a self-built judge."
        },
        "perception": {
          "level": "yes",
          "note": "Open-source agent acts on indexed page elements with screenshots; Browser Harness drives Chrome over raw CDP."
        },
        "where-it-runs": {
          "level": "yes",
          "note": "Cloud stealth browsers (1,000+ concurrent) and the MIT Browser Harness driving the user’s local Chrome."
        },
        "site-cooperation": {
          "level": "unclear",
          "note": "No WebMCP or site-tool support mentioned on product pages."
        },
        "identity-access": {
          "level": "yes",
          "note": "Stealth passes 90.5% on 100 bot-protected sites vs Browserbase 78.5% (vendor-run, raw data linked); CAPTCHA solving."
        },
        "credentials": {
          "level": "yes",
          "note": "Copies a Chrome login without sharing passwords; 1Password fills only on the matching site; live takeover for 2FA."
        },
        "injection-safety": {
          "level": "unclear",
          "note": "No injection defense or approval policy described on the pages read."
        },
        "cost-replay": {
          "level": "yes",
          "note": "Median $0.006 per task and $0.06 per browser-hour; Harness saves helpers it writes, which is not deterministic replay."
        }
      }
    }
  ],
  "others": [
    {
      "name": "Meta Muse",
      "reason": "Largest share of agent traffic (59%, HUMAN Oct 2026) but a closed consumer agent with no developer surface or published safety data, and reportedly undeclared."
    },
    {
      "name": "Perplexity Computer",
      "reason": "Narrower for buyers. A long-running cloud worker for Pro and Max subscribers with no published reliability, safety or cost figures."
    },
    {
      "name": "Perplexity Comet",
      "reason": "AI-native browser whose agent traffic share fell from 47% to 3.6% (May to Oct 2026) as extensions and cloud agents took over."
    },
    {
      "name": "Hark Handoff",
      "reason": "Consumer assistant with a per-user browser and vault, but no pricing, architecture or measurements published."
    },
    {
      "name": "Playwright MCP",
      "reason": "Narrower. Refs-first browser control for coding agents, no cloud, identity or safety layer; 2.3 tasks per 10M tokens on Browser Use’s bench."
    },
    {
      "name": "Vercel agent-browser",
      "reason": "Narrower. A short-ref browser CLI for coding agents; 3.0 tasks per 10M tokens on Browser Use’s (vendor) bench."
    },
    {
      "name": "Chrome DevTools MCP",
      "reason": "Narrower. Debugging-oriented browser access for coding agents; lowest efficiency (1.5 tasks per 10M tokens) on Browser Use’s bench."
    },
    {
      "name": "Kernel",
      "reason": "Cloud browser infrastructure that leads raw latency (341 ms on Notte’s Browser Arena) but covers fewer agent-level dimensions."
    },
    {
      "name": "Steel",
      "reason": "Open-source cloud browser API; covered by Browserbase and Browser Use on sessions, with less shipped on caching, identity or WebMCP."
    },
    {
      "name": "Anchor Browser",
      "reason": "Cloud browsers with Action Index replay; 82% on Browser Use’s stealth bench, a narrower feature set than the top two platforms."
    },
    {
      "name": "Opera Neon",
      "reason": "AI-native browser with an MCP server; small share and losing ground to extensions and cloud agents."
    },
    {
      "name": "WebMCP and Cloudflare Trusted Agent Delegation",
      "reason": "Out of scope as players. A W3C CG spec and an identity framework that the players adopt; scored inside the cooperation and identity rows."
    }
  ],
  "sources": [
    {
      "title": "Browser use tool (browser_toolset_20260801)",
      "url": "https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool"
    },
    {
      "title": "Claude in Chrome is generally available",
      "url": "https://claude.com/blog/claude-in-chrome-generally-available"
    },
    {
      "title": "Browser (ChatGPT and Codex docs)",
      "url": "https://learn.chatgpt.com/docs/browser?surface=app"
    },
    {
      "title": "Allowlisting ChatGPT Work’s cloud browser for your website",
      "url": "https://help.openai.com/en/articles/11845367-allowlisting-chatgpt-work-s-cloud-browser-for-your-website"
    },
    {
      "title": "Gemini computer use",
      "url": "https://aistudio.google.com/docs/computer-use"
    },
    {
      "title": "WebMCP origin trial (Chrome for Developers)",
      "url": "https://developer.chrome.com/blog/ai-webmcp-origin-trial"
    },
    {
      "title": "Browserbase changelog",
      "url": "https://www.browserbase.com/changelog"
    },
    {
      "title": "Browserbase verified agents (Stagehand 3.3)",
      "url": "https://www.browserbase.com/changelog/verified-agents"
    },
    {
      "title": "Stagehand caching (v4 docs)",
      "url": "https://docs.stagehand.dev/v4/best-practices/caching"
    },
    {
      "title": "Browserbase session replay",
      "url": "https://docs.browserbase.com/features/session-replay"
    },
    {
      "title": "Browser Use benchmarks",
      "url": "https://browser-use.com/benchmarks"
    },
    {
      "title": "Browser Use stealth browsers",
      "url": "https://browser-use.com/browser"
    },
    {
      "title": "Browser Use web agents",
      "url": "https://browser-use.com/web-agents"
    },
    {
      "title": "Online-Mind2Web (OSU NLP Group)",
      "url": "https://github.com/OSU-NLP-Group/Online-Mind2Web"
    },
    {
      "title": "OSWorld-Verified",
      "url": "https://os-world.github.io/"
    }
  ],
  "gaps": [
    "No real-browser lane. Every experiment runs on simulated sites in sandboxed frames, so task success, stealth and blocking on live sites are unmeasured.",
    "Credential custody is a 2026 battleground (1Password for Agents, Browserbase Secrets and Authenticated Fetch, OpenAI’s hidden sign-in form) but the track treats it only as one defense in the injection matrix.",
    "Live results are n = 1; the track has no repeated-run success rates or per-task cost in dollars to set against vendor claims like $0.006 per task.",
    "Anti-bot access is missing as a theme. Stealth pass rates (Browser Use 90.5%, Browserbase 78.5%, vendor-run) and CAPTCHA handling versus declared Web Bot Auth identity are not compared.",
    "Observability and human takeover (session replay, live view, pause and resume for 2FA) are product features every platform ships and the track does not cover.",
    "Benchmark coverage is dated. Browser Use Bench v2.1, Online-Mind2Web’s human-evaluated v2 schema and Notte’s Browser Arena latency board are absent.",
    "The players list omits Gemini’s computer use API with its per-action safety_decision, and OpenAI’s Web Bot Auth signing, both of which bear on the track’s recommended stack."
  ]
}
