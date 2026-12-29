import type { PlayerComparison } from '@stackassay/lab-kit'

/** Top five players for the agent-harnesses track, researched 2026-11-18 (scratch research, checked before commit). */
export const agentHarnessesPlayers: PlayerComparison = {
  "asOf": "2026-11-18",
  "basis": "Breadth across the eight dimensions, adoption (stars, leaderboard entries, vendor reach) and public evidence, including this lab’s own runs. Claude Code and Codex are the native harnesses of record on Terminal-Bench 4.1; Hermes and OpenCode are the broadest open harnesses; Ori is the gateway-side harness family with the furthest-along secret isolation.",
  "dimensions": [
    {
      "key": "model-choice",
      "name": "Any model",
      "sota": "Ori launches 19 agent CLIs on any OpenRouter model, and Hermes and OpenCode connect to hundreds of models from many providers without code changes.",
      "coverage": {
        "level": "researched",
        "note": "Gateway and cookbook landscape researched; all lab runs used one model (Haiku 5.5), so model breadth was not measured."
      }
    },
    {
      "key": "headless-control",
      "name": "Drive it from code",
      "sota": "A headless run with a JSON event stream, honest exit codes, prompt stop and resume by session id, plus an embeddable SDK and ACP; Claude Code with its Agent SDK (TS and Python) does all of it.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 4, Claude Code, Ori Code and Hermes met all four guarantees; mini-swe-agent hung 180 s and cannot resume."
      }
    },
    {
      "key": "sandbox",
      "name": "Sandbox and egress",
      "sota": "An OS sandbox around every spawned command with a domain-allowlist proxy. Codex enables workspace-write by default on macOS (Seatbelt), Linux (bubblewrap) and native Windows.",
      "coverage": {
        "level": "researched",
        "note": "Built-in sandboxes and escapes researched; the lab used its own container and egress gateway and never tested a harness sandbox."
      }
    },
    {
      "key": "approvals",
      "name": "Approval policy",
      "sota": "Layered rules, hooks and modes plus a model that approves routine calls, as in Claude Code auto mode and Codex auto_review. Neither classifier has a public independent evaluation.",
      "coverage": {
        "level": "researched",
        "note": "Experiment 3 ran 42 injection runs but the model refused every time, so no approval mode was exercised."
      }
    },
    {
      "key": "secrets",
      "name": "Secrets the agent never holds",
      "sota": "A proxy outside the agent injects the real credential only into requests to allowed hosts, as Ori’s key-proxy and vault tunnel and Claude Code’s sandbox credential masking do.",
      "coverage": {
        "level": "researched",
        "note": "Ori key-proxy and Vault researched; the lab’s gateway held the key, but no harness’s own secret handling was tested."
      }
    },
    {
      "key": "memory",
      "name": "Memory and skills",
      "sota": "Agent-curated memory, session search and skills the agent writes itself that carry across sessions and projects. Hermes leads, with Claude Code auto memory per repository close behind.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 5, in a new folder, Hermes 3/3 and Claude Code 3/3, Ori 0/3 and mini-swe-agent 0/3; 0/12 without session 1."
      }
    },
    {
      "key": "background",
      "name": "Background work and channels",
      "sota": "Sub-agents that keep running in the background, schedules, chat gateways and hosted sessions. Hermes runs one gateway with cron, and Claude Managed Agents hosts sessions at $0.08 per session-hour.",
      "coverage": {
        "level": "researched",
        "note": "Hermes gateway, OpenClaw and Ori Intern researched; hosted harnesses and background sub-agents not covered or measured."
      }
    },
    {
      "key": "score-cost",
      "name": "Score and cost, same model",
      "sota": "Native harnesses lead Terminal-Bench 4.1 (Copilot CLI 71.2%, Claude Code 65.8% on 17 Nov 2026), and prompt caching sets cost. Claude Code got 91–93% cache hits in this lab.",
      "coverage": {
        "level": "measured",
        "note": "In Experiments 1–2, 168/168 runs solved; cost per solved hard task 0.24¢ to 1.19¢, Hermes 0% cache hits."
      }
    }
  ],
  "top": [
    {
      "name": "Claude Code and Agent SDK",
      "who": "Anthropic",
      "url": "https://code.claude.com/docs/en/agent-sdk/permissions",
      "why": "The harness of record for most models on Terminal-Bench 4.1, with the most complete control surface and permission system, and a hosted version (Managed Agents).",
      "cells": {
        "model-choice": {
          "level": "partial",
          "note": "Runs Kimi, GLM and others via Anthropic-compatible endpoints like OpenRouter; tuned for Claude, auto mode only on supported models."
        },
        "headless-control": {
          "level": "leads",
          "note": "In the lab, 100% JSON lines, exit 1 on bad model, resume, 0.2 s stop, 0.3 s first output. Agent SDK in TS and Python."
        },
        "sandbox": {
          "level": "yes",
          "note": "Seatbelt or bubblewrap with a proxy whose domain allowlist starts empty; open-source sandbox-runtime. Off by default."
        },
        "approvals": {
          "level": "leads",
          "note": "Hooks, deny/ask/allow rules, six modes incl. dontAsk and an auto-mode classifier; classifier not independently evaluated."
        },
        "secrets": {
          "level": "yes",
          "note": "sandbox.credentials masks files and env vars; the proxy swaps in the real value for allowed hosts. Needs TLS termination."
        },
        "memory": {
          "level": "yes",
          "note": "Auto memory per repository plus CLAUDE.md/AGENTS.md and skills. In the lab, 3/3 carried a rule into a new container."
        },
        "background": {
          "level": "yes",
          "note": "Sub-agents; Managed Agents hosts long sessions, memory and schedules at $0.08/session-hour. Multi-agent is research preview."
        },
        "score-cost": {
          "level": "leads",
          "note": "65.8% with Opus 5.5 on Terminal-Bench 4.1; lab 0.37¢ per solved hard task with 91–93% cache hits."
        }
      }
    },
    {
      "name": "Codex CLI",
      "who": "OpenAI",
      "url": "https://github.com/openai/codex",
      "why": "Apache-2.0 native harness for OpenAI models, second on Terminal-Bench 4.1 by entries, with the strongest default sandbox.",
      "cells": {
        "model-choice": {
          "level": "yes",
          "note": "Configurable providers; OpenRouter cookbook. Arize notes it steers users toward OpenAI conventions and services."
        },
        "headless-control": {
          "level": "yes",
          "note": "codex exec, app-server for clients and an ACP adapter. Not run in this lab."
        },
        "sandbox": {
          "level": "leads",
          "note": "workspace-write sandbox on by default locally with Seatbelt, bubblewrap and a native Windows sandbox; covers spawned commands."
        },
        "approvals": {
          "level": "yes",
          "note": "on-request or never; approvals_reviewer = auto_review routes escalations to a reviewer agent. untrusted mode retired."
        },
        "secrets": {
          "level": "unclear",
          "note": "No public evidence found of credential masking or a key-holding proxy for local runs."
        },
        "memory": {
          "level": "partial",
          "note": "AGENTS.md and skills; built-in Memories exist but are off by default (third-party guides; official page not found)."
        },
        "background": {
          "level": "partial",
          "note": "Cloud tasks and a headless app-server; no built-in schedules or chat gateways found in sources read."
        },
        "score-cost": {
          "level": "yes",
          "note": "62.1% with GPT-6.2 Astra on Terminal-Bench 4.1; Vals TB 2.1 had GPT 5.5 at 57.3% vs 76.4% in Terminus 2."
        }
      }
    },
    {
      "name": "Hermes Agent",
      "who": "Nous Research",
      "url": "https://github.com/NousResearch/hermes-agent",
      "why": "The broadest open personal-agent harness (MIT, about 265k stars), leading on memory, skills and channels.",
      "cells": {
        "model-choice": {
          "level": "yes",
          "note": "Nous Portal (300+ models), OpenRouter, OpenAI or any custom endpoint; switch with hermes model."
        },
        "headless-control": {
          "level": "yes",
          "note": "In the lab, hermes -z with stream-json met all four guarantees; stop took 1.9 s. Also ACP and an OpenAI-compatible proxy."
        },
        "sandbox": {
          "level": "partial",
          "note": "Docker, Modal, Daytona, SSH, Vercel backends with caps dropped; local backend is not a sandbox, container ones skip checks."
        },
        "approvals": {
          "level": "yes",
          "note": "smart (aux LLM rates commands), manual or off; headless contexts deny by default; hardline blocklist. smart is unmeasured."
        },
        "secrets": {
          "level": "partial",
          "note": "Strips sensitive env vars from child processes, mounts credential files read-only, redacts keys; the harness still holds them."
        },
        "memory": {
          "level": "leads",
          "note": "Agent-curated memory, FTS5 session search, self-written skills. In the lab, one global MEMORY.md, 3/3 in a new folder."
        },
        "background": {
          "level": "leads",
          "note": "One gateway for Telegram, Discord, Slack, WhatsApp, Signal; built-in cron; isolated parallel sub-agents."
        },
        "score-cost": {
          "level": "partial",
          "note": "In the lab, 1.19¢ per solved hard task, about 3× Claude Code, with 0% cache hits. Composio (vendor) reports 75.9% on GPT-6 Astra."
        }
      }
    },
    {
      "name": "OpenCode",
      "who": "anomalyco",
      "url": "https://opencode.ai/changelog",
      "why": "The most-adopted open, model-agnostic coding harness; 2.x turned it into a local service with an SDK, background agents and schedules.",
      "cells": {
        "model-choice": {
          "level": "yes",
          "note": "Many providers via /connect (third parties count 75+), plus OpenCode Go and Console model plans."
        },
        "headless-control": {
          "level": "yes",
          "note": "opencode run, serve with an HTTP client, an embeddable SDK in 2.x, and ACP. Not run in this lab."
        },
        "sandbox": {
          "level": "partial",
          "note": "No built-in OS sandbox documented; a third-party review says 2.x tools run in a service outside any client sandbox."
        },
        "approvals": {
          "level": "yes",
          "note": "One ordered permissions array in 2.x; managed-policy actions mcp.use, skill.use, plugin.use (v2.2.3). No classifier."
        },
        "secrets": {
          "level": "unclear",
          "note": "No public evidence found of credential masking or a key-holding proxy."
        },
        "memory": {
          "level": "partial",
          "note": "Background compaction summary (v2.3.1) and skills; no built-in cross-session memory documented."
        },
        "background": {
          "level": "yes",
          "note": "Sub-agents return at once and keep running in the background (v2.3.0); opt-in schedules under opencode serve (v2.2.4)."
        },
        "score-cost": {
          "level": "partial",
          "note": "Composio (vendor) reports 50.0% on DeepSeek V4 Pro, joint lowest. Kimchi (vendor) reports 59.8% on GLM-5.2, lowest of four."
        }
      }
    },
    {
      "name": "Ori",
      "who": "OpenRouter",
      "url": "https://openrouter.ai/docs/guides/ori/changelog.md",
      "why": "A harness family on the gateway itself, with a launcher for 19 CLIs, its own Apache-2.0 agent, and the most advanced credential isolation.",
      "cells": {
        "model-choice": {
          "level": "leads",
          "note": "ori <agent> --model runs 19 agent CLIs on any OpenRouter model; Ori Code defaults to openrouter/auto. OpenRouter only."
        },
        "headless-control": {
          "level": "yes",
          "note": "In the lab, ori code -p --output jsonl met all four guarantees, 0.2 s stop; ACP adapters for Claude, Codex and Pi."
        },
        "sandbox": {
          "level": "partial",
          "note": "Docker agents behind a key-proxy; Ori Code runs sandboxed commands (0.16.1); mechanism not documented in sources read."
        },
        "approvals": {
          "level": "partial",
          "note": "Default self-drive approves every ask, or manual; LLM classifier removed for lack of evaluation. Model can’t change mode (0.17.0)."
        },
        "secrets": {
          "level": "leads",
          "note": "Key-proxy and vault tunnel keep keys out of Docker agents; Vault binds secrets to exact hosts (Intern API programme only)."
        },
        "memory": {
          "level": "partial",
          "note": "Writes AGENTS.md into the repo; compaction and resume. In the lab, 0/3 when session 2 ran in a new folder."
        },
        "background": {
          "level": "partial",
          "note": "Background sub-agents, Desktop routines and Slack interns appear in the 0.16–0.17 changelog; Intern access still gated."
        },
        "score-cost": {
          "level": "yes",
          "note": "In the lab, all tasks solved at 0.39¢ per solved hard task, 67–74% cache hits. No public leaderboard entries found."
        }
      }
    }
  ],
  "others": [
    {
      "name": "GitHub Copilot CLI",
      "reason": "Tops Terminal-Bench 4.1 (71.2% with Copilot Fusion, 17 Nov 2026) and has BYOK and ACP (preview), but its sandbox, memory and secrets are undocumented in sources found."
    },
    {
      "name": "Antigravity CLI / Gemini CLI",
      "reason": "Google’s native harnesses (Antigravity at 64.5% on Terminal-Bench 4.1), but tied to Gemini models and hit by the 2026 sandbox escapes and CVSS 10.0 CI injection."
    },
    {
      "name": "OpenHands",
      "reason": "Open SDK with Docker and remote workspaces and an MLSys 2026 paper, but narrower adoption and no recent same-model evidence."
    },
    {
      "name": "goose",
      "reason": "Vendor-neutral Apache-2.0 agent under AAIF with recipes and MCP extensions; less depth on sandbox, memory and background work."
    },
    {
      "name": "Pi",
      "reason": "Narrower by design. A minimal loop and TUI that others build on; Ori replaced its bundled Pi with its own loop."
    },
    {
      "name": "OpenClaw",
      "reason": "Out of scope as a coding harness. It is a messaging-first personal agent whose ClawHub skill market was hit by ClawHavoc."
    },
    {
      "name": "Cline",
      "reason": "Approval-before-each-edit agent across IDE, CLI and SDK; strong on Composio’s GPT-6 Astra run (79.3%, vendor) but narrower on memory and channels."
    },
    {
      "name": "OpenAI Agents SDK",
      "reason": "A library harness with sandbox agents across hosted providers (April 2026); building block rather than a ready agent."
    },
    {
      "name": "OpenRouter Agent SDK",
      "reason": "A library loop with stop conditions, hooks and approvals; folded into Ori’s stack rather than a harness on its own."
    },
    {
      "name": "Letta Code",
      "reason": "Memory-first harness; narrower, and its benchmark claims could not be traced to primary sources."
    },
    {
      "name": "mini-swe-agent",
      "reason": "A neutral bash-only baseline (cheapest in this lab at 0.24¢), with no memory, resume or approvals."
    },
    {
      "name": "Harbor",
      "reason": "Out of scope. It is a runner with Docker adapters for about 50 harnesses and is not a harness itself."
    }
  ],
  "sources": [
    {
      "title": "Terminal-Bench 4.1 leaderboard",
      "url": "https://www.tbench.ai/leaderboard"
    },
    {
      "title": "Configure permissions (Claude Agent SDK)",
      "url": "https://code.claude.com/docs/en/agent-sdk/permissions"
    },
    {
      "title": "Sandboxing (Claude Code)",
      "url": "https://code.claude.com/docs/en/sandboxing"
    },
    {
      "title": "How Claude remembers your project",
      "url": "https://code.claude.com/docs/en/memory"
    },
    {
      "title": "Claude Managed Agents",
      "url": "https://claude.com/blog/claude-managed-agents"
    },
    {
      "title": "Codex sandboxing",
      "url": "https://learn.chatgpt.com/docs/sandboxing"
    },
    {
      "title": "OpenCode changelog",
      "url": "https://opencode.ai/changelog"
    },
    {
      "title": "Hermes Agent repository",
      "url": "https://github.com/NousResearch/hermes-agent"
    },
    {
      "title": "Hermes security guide",
      "url": "https://hermes-agent.nousresearch.com/docs/user-guide/security"
    },
    {
      "title": "Ori changelog",
      "url": "https://openrouter.ai/docs/guides/ori/changelog.md"
    },
    {
      "title": "Composio Bench: compare harnesses",
      "url": "https://composio.dev/bench/compare/harnesses"
    },
    {
      "title": "Evaluating the GitHub Copilot agentic harness across models and tasks",
      "url": "https://github.blog/ai-and-ml/github-copilot/evaluating-performance-and-efficiency-of-the-github-copilot-agentic-harness-across-models-and-tasks/"
    },
    {
      "title": "Own the loop: a field guide to agent harnesses",
      "url": "https://arize.com/blog/own-the-loop-field-guide-agent-harnesses/"
    }
  ],
  "gaps": [
    "The track never names GitHub Copilot CLI, which tops Terminal-Bench 4.1 (71.2%, 17 Nov 2026) and published its own same-model harness study against Claude Code and Codex.",
    "Hosted harnesses are missing. Claude Managed Agents ($0.08 per session-hour, memory, schedules) and OpenAI Agents SDK sandbox agents compete with the track’s OpenRouter-only view of renting the harness.",
    "The lab ran no Codex or OpenCode, the two most-adopted harnesses besides Claude Code, and only one Anthropic model, while Composio’s runs show harness rankings flip by model.",
    "Built-in sandboxes and classifier approvals (Claude Code auto mode, Codex auto_review, Hermes smart) are unmeasured; Experiment 3 never triggered an approval because the model refused.",
    "The secrets layer says most harnesses read keys from env, but Claude Code’s sandbox now masks credentials behind a proxy; the capability should be re-researched.",
    "OpenCode facts date from v1.19.5; 2.x (local service, embeddable SDK, background sub-agents, schedules) and its sandbox boundary change are not covered.",
    "Background work (sub-agents that keep running, schedules, hosted sessions) is listed as a layer but has no experiment, and lab tasks finish in about 20 s, so long-horizon behaviour is untested."
  ],
  "disclosure": "Stack Assay publishes software in this category. It is a Stack, a free, open-source (Apache 2.0) reference implementation of the recommended stack on this page. We do not rank it here. It runs as an arm in this track’s lab (Experiments 1 and 2, harder tasks), and we publish its results whether it wins or loses."
}
