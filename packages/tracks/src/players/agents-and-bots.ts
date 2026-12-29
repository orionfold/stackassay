import type { PlayerComparison } from '@stackassay/lab-kit'

/** Top five players for the agents-and-bots track, researched 2026-11-18 (scratch research, checked before commit). */
export const agentsAndBotsPlayers: PlayerComparison = {
  "asOf": "2026-11-18",
  "basis": "Shipping, persistent agents that run on their own computer and act across a person’s or team’s apps, ranked by breadth across the eight dimensions and by reach (ChatGPT, WhatsApp, Microsoft 365, Slack and Teams installed bases). Waitlist-only previews and single-channel startups are listed under others.",
  "dimensions": [
    {
      "key": "isolated-computer",
      "name": "Isolated computer and credentials",
      "sota": "Meta Muse gives each user a Secure VM where the agent only holds stand-in tokens; a separate Sentinel agent approves each outbound request and swaps in real credentials, and purchases use single-use Link cards.",
      "coverage": {
        "level": "researched",
        "note": "Layer and finding cite Muse, dots, Grok Bot and Duet computers; no experiment tests isolation or credential theft."
      }
    },
    {
      "key": "approvals",
      "name": "Approval gates and scoping",
      "sota": "Muse ties each approval to one connector and purpose, scoped to an action, session, task or time span, and shows it as a system dialog injected text can’t fake; Grok Bot skips asks already authorised.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 3, narrow facts with policy in code missed no needed approval at a 70% ask rate (40 actions × 2)."
      }
    },
    {
      "key": "proactivity",
      "name": "Proactivity and routines",
      "sota": "Agents act unasked within limits, as when dots run read-only proactive research while you’re away, Autopilot sends heartbeat check-ins every 15–120 minutes, Teammates watch projects and act when conditions change.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 5, a per-event Luna heartbeat caught 10/10 urgent events with no noise; digests a median 155 min late."
      }
    },
    {
      "key": "memory",
      "name": "Inspectable memory",
      "sota": "Agents keep preferences and project history across runs; Muse lets users tell it to forget, and Grok Bot admins manage what a Team Bot knows, but none shows memory with provenance you can audit.",
      "coverage": {
        "level": "researched",
        "note": "Research layer and Mem0/Zep scores (vendor); the inspectable-memory experiment was proposed and never built."
      }
    },
    {
      "key": "reach",
      "name": "Channels and reach",
      "sota": "The leaders meet people where they talk. That is dots in ChatGPT, Slack and Teams with calls, Grok Bot in Slack, Teams and Meet/Zoom/Teams meetings, Muse inside WhatsApp, with context carried across channels.",
      "coverage": {
        "level": "researched",
        "note": "Choice ‘How people reach it’ and platform gatekeeping (Apple, WhatsApp, United); nothing measured."
      }
    },
    {
      "key": "tool-scale",
      "name": "Connectors and tool scale",
      "sota": "Catalogs run into thousands, with dots reaching 4,000+ apps and Claude Duet claiming 6,000+ connectors and plugins, plus MCP and computer use for anything without an API.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 2, Haiku 5.5 picked the right tool in 480/480 runs at 10–120 tools; tool search missed up to 6.7%."
      }
    },
    {
      "key": "multiplayer",
      "name": "Shared threads and handoffs",
      "sota": "Grok Team Bots are shared with groups, join channels and bring in other Bots; Perplexity Teammates hand work to each other under a lead agent, while loyalty to one principal stays undocumented.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 4, naming the principal removed all group-chat violations (19 cases × 3); agent-to-agent handoff not tested."
      }
    },
    {
      "key": "identity-governance",
      "name": "Agent identity and governance",
      "sota": "Microsoft Autopilot runs each agent under its own Entra identity with Purview labels and loss prevention enforced before anything is sent; delegated authority between companies’ agents is still IETF drafts.",
      "coverage": {
        "level": "researched",
        "note": "A2A signed Agent Cards (identity, not authority) only; enterprise agent identity, admin controls and audit not covered."
      }
    }
  ],
  "top": [
    {
      "name": "dots",
      "who": "OpenAI",
      "url": "https://siliconangle.com/2026/09/29/openai-launches-dots-always-on-ai-agents-in-chatgpt-with-their-own-cloud-computers/",
      "why": "The broadest always-on agent on the largest chat install base, with its own computer, 4,000+ apps, ChatGPT plus Slack and Teams, and proactive work while you’re away.",
      "cells": {
        "isolated-computer": {
          "level": "yes",
          "note": "Own cloud computer you can open any time; kept separate from your machine unless you connect it."
        },
        "approvals": {
          "level": "yes",
          "note": "Auto-review checks actions touching accounts or sharing data; a monitor can pause the agent; custom approval rules."
        },
        "proactivity": {
          "level": "yes",
          "note": "Proactive research while unassigned, read-only on your apps; follow-ups go through normal approvals."
        },
        "memory": {
          "level": "partial",
          "note": "Learns owner preferences from feedback; no published memory view or edit controls found."
        },
        "reach": {
          "level": "yes",
          "note": "Message or call it in ChatGPT, Slack or Teams; context carries across channels."
        },
        "tool-scale": {
          "level": "yes",
          "note": "4,000+ apps through OpenAI plugins, plus its own browser and computer."
        },
        "multiplayer": {
          "level": "partial",
          "note": "Projects move from ChatGPT into a Slack team without re-briefing; no agent-to-agent handoff described."
        },
        "identity-governance": {
          "level": "partial",
          "note": "Specialist agents with own identity and credentials in preview; Agent 365 management with Microsoft planned."
        }
      }
    },
    {
      "name": "Muse",
      "who": "Meta",
      "url": "https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/",
      "why": "The most detailed published security design for a consumer agent, shipped inside WhatsApp to US users, and the largest share of measured agent web traffic.",
      "cells": {
        "isolated-computer": {
          "level": "leads",
          "note": "Per-user Secure VM; agent holds stand-in tokens, Sentinel swaps in real credentials on egress; single-use Link cards."
        },
        "approvals": {
          "level": "leads",
          "note": "Approval per connector and purpose, scoped to action, session, task or time; shown as a system dialog, not in chat."
        },
        "proactivity": {
          "level": "yes",
          "note": "Keeps working after the app closes, returns when something changes, and makes suggestions unprompted."
        },
        "memory": {
          "level": "partial",
          "note": "Remembers details mentioned once; users can tell it to forget specific things. No provenance view found."
        },
        "reach": {
          "level": "yes",
          "note": "Muse app on iOS, Android and web, and directly in WhatsApp; voice added 5 Nov; AI glasses coming."
        },
        "tool-scale": {
          "level": "partial",
          "note": "User-chosen app connectors with per-app access levels plus a browser; no connector count published."
        },
        "multiplayer": {
          "level": "no",
          "note": "Single-user personal agent; Meta’s launch post describes no sharing or group use."
        },
        "identity-governance": {
          "level": "partial",
          "note": "Full record of what it did and plans to do; no admin or org controls; Meta can access VM data to operate the service."
        }
      }
    },
    {
      "name": "Grok Bot",
      "who": "xAI (SpaceX Super Intelligence)",
      "url": "https://x.ai/news/grok-bot-1-0",
      "why": "The most complete workplace teammate, with its own computer, routines, learning from one demo, shared Team Bots in Slack and Teams, and attendance in video meetings.",
      "cells": {
        "isolated-computer": {
          "level": "yes",
          "note": "Each Bot has its own computer; you sign it into your tools once and it uses apps as a person would."
        },
        "approvals": {
          "level": "yes",
          "note": "Asks only when not already authorised; Auto Review on sensitive actions; checks content before public channels."
        },
        "proactivity": {
          "level": "yes",
          "note": "Spots work and offers to take it, follows up unfinished tasks, and runs scheduled routines."
        },
        "memory": {
          "level": "yes",
          "note": "Remembers team decisions and preferences; admins can manage what a Team Bot knows (1.0)."
        },
        "reach": {
          "level": "yes",
          "note": "Slack and Teams channels, and joins Google Meet, Zoom or Teams calls via chat, then follows up."
        },
        "tool-scale": {
          "level": "partial",
          "note": "Signs in to tools and learns workflows from a demo; 1.0 names only Gmail, Calendar and GitHub links."
        },
        "multiplayer": {
          "level": "yes",
          "note": "Team Bots shared with people or groups, learn from everyone, and bring in other Bots (Team, Enterprise plans)."
        },
        "identity-governance": {
          "level": "partial",
          "note": "Admin knowledge settings and usage analytics; no audit log or per-agent identity described."
        }
      }
    },
    {
      "name": "Teammates",
      "who": "Perplexity",
      "url": "https://www.perplexity.ai/hub/blog/teammates-are-agents-for-complex-ongoing-work",
      "why": "The clearest shipping example of persistent agents that hand work to each other, each in its own desktop, generally available on the Max plan.",
      "cells": {
        "isolated-computer": {
          "level": "yes",
          "note": "Separate environment per teammate with isolated browser sessions; encrypted saved credentials; you can take over."
        },
        "approvals": {
          "level": "partial",
          "note": "Sends approval requests and progress updates; per-repo GitHub scoping. No approval policy published."
        },
        "proactivity": {
          "level": "yes",
          "note": "Watches ongoing work and acts when conditions change, without a new prompt (vendor examples)."
        },
        "memory": {
          "level": "yes",
          "note": "Remembers project goals, task history and shared files across runs; applies feedback to later tasks."
        },
        "reach": {
          "level": "partial",
          "note": "Web only at launch (iOS planned); can be added to Slack channels for tasks and status requests."
        },
        "tool-scale": {
          "level": "yes",
          "note": "Inherits Computer’s plugins, skills and Project permissions, plus full desktop and browser use."
        },
        "multiplayer": {
          "level": "yes",
          "note": "Teammates hand work to each other and a lead agent coordinates others; colleagues assign tasks in Slack."
        },
        "identity-governance": {
          "level": "unclear",
          "note": "Uses existing Computer permissions; no audit log or per-agent identity mentioned in the launch post."
        }
      }
    },
    {
      "name": "Autopilot (formerly Scout)",
      "who": "Microsoft",
      "url": "https://microsoft.com/en-us/microsoft-365/blog/2026/06/02/introducing-microsoft-scout-your-always-on-personal-agent",
      "why": "The governance reference. It is an always-on Microsoft 365 agent built on OpenClaw with its own Entra identity and Purview controls, reaching the Copilot enterprise base.",
      "cells": {
        "isolated-computer": {
          "level": "partial",
          "note": "Frontier release is a desktop app on your machine; cloud-hosted workspace announced 25 Sep, not yet general."
        },
        "approvals": {
          "level": "yes",
          "note": "Pauses for sign-off on sensitive actions; Purview labels and loss prevention checked before send or write."
        },
        "proactivity": {
          "level": "yes",
          "note": "Heartbeat check-ins every 15–120 min while away, plus scheduled or triggered automations (per CIAOPS)."
        },
        "memory": {
          "level": "partial",
          "note": "Builds context through Work IQ; cloud version gets its own memory store. No user-facing memory view found."
        },
        "reach": {
          "level": "partial",
          "note": "Teams chats and meetings; @mention in Teams, Outlook and documents in the cloud version. No consumer channels."
        },
        "tool-scale": {
          "level": "partial",
          "note": "Microsoft 365 data plus MCP servers and browser via the desktop app; no count of third-party apps."
        },
        "multiplayer": {
          "level": "partial",
          "note": "Can be @mentioned in shared Teams spaces; no agent-to-agent handoff described."
        },
        "identity-governance": {
          "level": "leads",
          "note": "Each agent runs under its own Entra identity, so actions are attributable; Purview enforced; audit-ready OpenClaw checks."
        }
      }
    }
  ],
  "others": [
    {
      "name": "Claude Duet (Anthropic)",
      "reason": "Waitlist research preview for US Pro, Max and Ultra users, single-user only, though it claims the largest catalog at 6,000+ connectors."
    },
    {
      "name": "Gemini Spark (Google)",
      "reason": "Renamed Task; free in the US and five other countries, but bound to schedules and triggers you set, with no team use and a cloud browser only on mobile."
    },
    {
      "name": "Town",
      "reason": "Narrower. A named work agent over email, calendar, chat and MCP with credits from $15, but connectors only and no computer of its own."
    },
    {
      "name": "Instinct (Spear Street Technology)",
      "reason": "Invite-only messaging agent that joins group chats and makes calls; testers report it acting without permission."
    },
    {
      "name": "Poke (Interaction Company)",
      "reason": "Narrower. A messaging-thread agent, notable as the first on Apple Messages for Business, without a computer of its own."
    },
    {
      "name": "OpenClaw",
      "reason": "Runs on the user’s own machine with full permissions; 1,000+ malicious ClawHub skills and CVE-2026-25253 show the cost, and Microsoft now builds Autopilot on it."
    },
    {
      "name": "Hark Pro",
      "reason": "Consumer assistant whose Handoff agent runs a cloud browser; general availability of Handoff is unconfirmed."
    },
    {
      "name": "Perplexity Computer",
      "reason": "Folded into Teammates, which adds persistence, handoffs and monitoring on top of it."
    },
    {
      "name": "ChatGPT agent and Pulse (OpenAI)",
      "reason": "Replaced by dots, which add an always-on computer, Slack and Teams, and proactive research."
    },
    {
      "name": "single-agent-loop-kit (Anthropic)",
      "reason": "Out of scope as a product. It is a reference kit for folding subagents, used as the task set for Experiment 1."
    },
    {
      "name": "Moltbook (Meta)",
      "reason": "Out of scope. It is a social space where agents post, acquired by Meta in March, with disputed activity numbers."
    },
    {
      "name": "Mem0",
      "reason": "Out of scope. It is a memory layer for builders, with vendor-reported LoCoMo 92.5 and LongMemEval 94.4 and no independent rerun."
    }
  ],
  "sources": [
    {
      "title": "Introducing Muse",
      "url": "https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/"
    },
    {
      "title": "How to secure agents for the masses (The Batch)",
      "url": "https://www.deeplearning.ai/the-batch/how-to-secure-agents-for-the-masses"
    },
    {
      "title": "OpenAI launches dots, always-on AI agents in ChatGPT with their own cloud computers",
      "url": "https://siliconangle.com/2026/09/29/openai-launches-dots-always-on-ai-agents-in-chatgpt-with-their-own-cloud-computers/"
    },
    {
      "title": "What’s new in Grok Bot 1.0",
      "url": "https://x.ai/news/grok-bot-1-0"
    },
    {
      "title": "Grok Bot",
      "url": "https://x.ai/bot"
    },
    {
      "title": "Teammates are agents for complex ongoing work",
      "url": "https://www.perplexity.ai/hub/blog/teammates-are-agents-for-complex-ongoing-work"
    },
    {
      "title": "Introducing Microsoft Scout, your always-on personal agent",
      "url": "https://microsoft.com/en-us/microsoft-365/blog/2026/06/02/introducing-microsoft-scout-your-always-on-personal-agent"
    },
    {
      "title": "Scout, now Autopilot: how Microsoft’s always-on agent really works",
      "url": "https://blog.ciaops.com/2026/10/27/scout-now-autopilot-how-microsofts-always-on-agent-really-works/"
    },
    {
      "title": "Claude Duet (research preview)",
      "url": "https://claude.com/product/claude-duet"
    },
    {
      "title": "Use Gemini Spark to manage your tasks and workflows",
      "url": "https://support.google.com/gemini/answer/17094507"
    },
    {
      "title": "Credential delegation for AI agents (IETF draft)",
      "url": "https://www.ietf.org/archive/id/draft-sweeney-wimse-credential-delegation-00.html"
    },
    {
      "title": "OpenClaw security guide: CVE-2026-25253 and malicious skills",
      "url": "https://www.bitdoze.com/openclaw-security-guide/"
    }
  ],
  "gaps": [
    "Microsoft is missing entirely. Autopilot (formerly Scout) brings per-agent Entra identity and Purview controls, and enterprise agent identity, admin controls and audit are not a theme in the track.",
    "No experiment tests the isolation and credential layer the leaders now compete on, such as whether an injected instruction can exfiltrate credentials when the agent holds only stand-in tokens (Muse’s Sentinel design).",
    "Inspectable memory, proposed as an experiment, was never built, so the memory dimension rests on vendor Mem0 scores.",
    "Every experiment measures a model and prompt pattern; none runs a shipping agent (dots, Muse, Grok Bot, Teammates) on the same tasks, so there is no product-level evidence.",
    "Delegated authority is framed only through A2A signed cards; the 2026 IETF work (OAuth WG rechartered for agents in June, AAP and credential-delegation drafts) is absent.",
    "Approval scope granularity (per action, session, task or time span) and learned authorisation (Grok Bot asks only when not already authorised) are not compared with Experiment 3’s per-action policy.",
    "Agent-to-agent handoff within one owner’s team (Perplexity Teammates, Grok Bots) is untested; Experiment 4 covers loyalty among humans only.",
    "Some facts are stale. Gemini Spark is now called Task and is free in the US, xAI’s page dates Grok Bot 1.0 to 11 Nov (track says 2 Nov), and Perplexity’s Teammates post is dated 4 Nov."
  ]
}
