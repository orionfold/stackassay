import type { PlayerComparison } from '@stackassay/lab-kit'

/** Top five players for the software-factories track, researched 2026-11-18 (scratch research, checked before commit). */
export const softwareFactoriesPlayers: PlayerComparison = {
  "asOf": "2026-11-18",
  "basis": "Breadth across the eight dimensions on shipped, documented features as of November 2026, favoring products that run the whole loop from trigger to reviewed PR and now measure and learn from their own runs. Ona was left out because Ona Cloud shut down on 31 October 2026.",
  "dimensions": [
    {
      "key": "triggers",
      "name": "Triggers and intake",
      "sota": "Warp, Factory, Devin, Cursor and GitHub all start runs from Slack, Teams, GitHub or GitLab events, Linear, Jira, webhooks and schedules; Cursor adds Sentry and PagerDuty alerts.",
      "coverage": {
        "level": "researched",
        "note": "Triggers surveyed across eight products; the lab started runs from a script, so the stack pick is low confidence."
      }
    },
    {
      "key": "planning-specs",
      "name": "Plans and specs",
      "sota": "Factory Missions turn a planning chat into milestones with cost and duration estimates that a person approves; Warp’s foreman has a spec stage with an approval checkpoint.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 5 one Haiku 5.5 agent passed 16/18 from thin tickets, 18/18 from normal and detailed ones."
      }
    },
    {
      "key": "orchestration",
      "name": "Roles and a model per stage",
      "sota": "Warp defines the factory as code. A foreman routes work through triage, plan, build and review agents, each with its own model, harness (Warp, Claude Code, Codex, Pi) and skills.",
      "coverage": {
        "level": "measured",
        "note": "In Exp 1 the pipeline passed 18/18 at 1.78¢ vs one agent 18/18 at 0.47¢. In Exp 2 Sonnet seats raised cost per pass to 5–10¢."
      }
    },
    {
      "key": "review-gate",
      "name": "Review and merge gate",
      "sota": "AI review on every PR with rules learned from feedback (Cursor Bugbot), CI-fixing merge helpers (GitHub Agent Merge) and branch protection that keeps the final merge with people.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 3 Haiku and Sonnet reviewers each flagged 54/54 planted bugs and 7/18 correct diffs."
      }
    },
    {
      "key": "evals",
      "name": "Evals and metrics",
      "sota": "Warp scores a sample of every factory run with configurable scorers and replays a team’s past tasks to compare models and harnesses; Factory scores repo readiness and ties spend to cycle time.",
      "coverage": {
        "level": "measured",
        "note": "In Exp 4 agents’ own tests were green in 90/90, with 2 wrong on hidden checks. Vendor scorers and replay suites not covered."
      }
    },
    {
      "key": "memory",
      "name": "Memory across runs",
      "sota": "GitHub Copilot Memory (generally available) keeps repo facts and user preferences with citations, shared across the cloud agent, code review and CLI, and expires facts not reinforced in 90 days.",
      "coverage": {
        "level": "none",
        "note": "AGENTS.md and CLAUDE.md named in passing only; no memory product or cross-run persistence studied."
      }
    },
    {
      "key": "self-improvement",
      "name": "Self-improvement",
      "sota": "Warp batches scorer failures every few hours into an agent that proposes skill and config changes as PRs; GitHub Dreaming (preview) and Devin Dreaming rewrite memories and instructions.",
      "coverage": {
        "level": "none",
        "note": "Not covered. There are no scorer loops, Dreaming or learned review rules in the track, research note or lab."
      }
    },
    {
      "key": "execution-governance",
      "name": "Sandboxes and governance",
      "sota": "Factory offers deployments up to fully air-gapped with audit logs and managed policy for models and tools; GitHub runs agents in cloud sandboxes that honor org firewall allowlists.",
      "coverage": {
        "level": "researched",
        "note": "The lab ran every stage in a locked sandbox with per-run costs; vendor sandboxes, audit and self-hosting not compared."
      }
    }
  ],
  "top": [
    {
      "name": "Warp Factories",
      "who": "Warp",
      "url": "https://docs.warp.dev/platform/software-factory/",
      "why": "The only product that ships all three of run scorers, replay benchmarks and a self-improvement loop on top of a configurable multi-agent, multi-harness pipeline; still Early Access.",
      "cells": {
        "triggers": {
          "level": "yes",
          "note": "Slack, Teams, GitHub, GitLab, Azure DevOps, Linear, Jira, webhooks, schedules, and a Factory MCP for local agents."
        },
        "planning-specs": {
          "level": "yes",
          "note": "Default triage and planning agents; spec approval is a human checkpoint in the foreman’s editable instructions."
        },
        "orchestration": {
          "level": "leads",
          "note": "Factory as code. A foreman skips or reroutes stages; each agent sets its model, harness and skills."
        },
        "review-gate": {
          "level": "yes",
          "note": "Review agent plus checkpoints for spec, code and product; the factory never merges, branch protection decides."
        },
        "evals": {
          "level": "leads",
          "note": "Scorers grade sampled runs (default 25%); benchmarks replay past tasks. WarpBench is vendor-run with an LLM judge."
        },
        "memory": {
          "level": "partial",
          "note": "Warp Agent Memory stores work across Warp, Claude Code and Codex, but it is a waitlisted research preview."
        },
        "self-improvement": {
          "level": "leads",
          "note": "On by default. Scorer failures go to an agent that proposes skill and config diffs as PRs (26 Aug 2026)."
        },
        "execution-governance": {
          "level": "yes",
          "note": "Cloud agents with optional self-hosted execution; factory definition changes go through PR review."
        }
      }
    },
    {
      "name": "Factory (Droids, Missions, Automations)",
      "who": "Factory",
      "url": "https://docs.factory.com/missions/overview.md",
      "why": "The broadest enterprise offering. It has Missions with approved plans, automation templates from triage to CVE fixes, readiness and effectiveness metrics, and air-gapped deployment.",
      "cells": {
        "triggers": {
          "level": "yes",
          "note": "CLI, desktop, web, Slack, Teams, Jira, Linear, GitHub (runs in Actions), webhooks and schedules."
        },
        "planning-specs": {
          "level": "leads",
          "note": "In Missions, a planning chat yields milestones with cost and duration estimates that a person approves."
        },
        "orchestration": {
          "level": "yes",
          "note": "Missions run an orchestrator, workers and optional QA validation; Factory Router or BYOK picks models."
        },
        "review-gate": {
          "level": "yes",
          "note": "Automated code review and security review automations; its Review Benchmark page did not render data."
        },
        "evals": {
          "level": "yes",
          "note": "Agent Readiness scores repos; Review and Legacy benches; Agent Effectiveness links spend to cycle time (enterprise)."
        },
        "memory": {
          "level": "partial",
          "note": "AGENTS.md and skills files persist through git; no built-in memory page in the docs index."
        },
        "self-improvement": {
          "level": "partial",
          "note": "Signals is internal. LLM-judged session friction files tickets Droid fixes, a person approves. Not a customer feature."
        },
        "execution-governance": {
          "level": "leads",
          "note": "Cloud to fully air-gapped deployment, audit log, hierarchical managed settings for models, tools and telemetry."
        }
      }
    },
    {
      "name": "GitHub Copilot cloud agent and Agent HQ",
      "who": "GitHub",
      "url": "https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent",
      "why": "Runs where the code and PRs already live, lets teams assign Copilot, Claude or Codex, and has the most complete memory plus a learning loop now in preview.",
      "cells": {
        "triggers": {
          "level": "yes",
          "note": "Assign an issue, PR comments, scheduled or event automations, Markdown Agentic Workflows run as Actions."
        },
        "planning-specs": {
          "level": "partial",
          "note": "Custom agents, skills and a /research command for migration plans; no documented plan approval before code."
        },
        "orchestration": {
          "level": "partial",
          "note": "One branch and one PR per task; pick Copilot, Claude or Codex; no per-stage model configuration found."
        },
        "review-gate": {
          "level": "yes",
          "note": "Automatic Copilot code review; Agent Merge fixes failed workflows and conflicts; repo rules can block agent PRs."
        },
        "evals": {
          "level": "partial",
          "note": "Org metrics for PRs created, merged and time to merge; no replay or run scoring. Memory gains (93%) vendor-reported."
        },
        "memory": {
          "level": "leads",
          "note": "Copilot Memory is GA, with cited repo facts and user preferences shared across surfaces; 90-day expiry, votes."
        },
        "self-improvement": {
          "level": "partial",
          "note": "Dreaming, in opt-in public preview, updates memories, proposes skill and instruction PRs, learns review guidance."
        },
        "execution-governance": {
          "level": "yes",
          "note": "Actions sessions (59 min cap) or cloud sandboxes with org firewall allowlists and multi-repo work."
        }
      }
    },
    {
      "name": "Cursor cloud agents, Automations and Bugbot",
      "who": "Cursor",
      "url": "https://cursor.com/blog/bugbot-learning",
      "why": "Always-on agents from many event sources, per-automation memory, and the review agent with the largest published learning loop.",
      "cells": {
        "triggers": {
          "level": "yes",
          "note": "Automations (Mar 2026) on schedules or GitHub, GitLab, Slack, Linear, Sentry, PagerDuty and webhook events."
        },
        "planning-specs": {
          "level": "unclear",
          "note": "No documented plan or spec approval step for cloud agents or Automations found."
        },
        "orchestration": {
          "level": "partial",
          "note": "One agent per run with a branch and PR per repo; no multi-role pipeline configuration found."
        },
        "review-gate": {
          "level": "leads",
          "note": "Bugbot had 78.13% of comments resolved on 50,310 PRs vs 63.49% next best (vendor, LLM-judged, public repos)."
        },
        "evals": {
          "level": "partial",
          "note": "Tracks Bugbot resolution rate; no run scorers or replay suite for agent work found."
        },
        "memory": {
          "level": "yes",
          "note": "Automations keep MEMORIES.md across runs, on by default and editable; docs warn untrusted input can poison it."
        },
        "self-improvement": {
          "level": "partial",
          "note": "Review only. Bugbot learned 44,000+ rules in 110,000+ repos, promoting or disabling them from feedback."
        },
        "execution-governance": {
          "level": "partial",
          "note": "Hosted cloud agents a person can take over by remote desktop, with spend limits; no self-hosting found."
        }
      }
    },
    {
      "name": "Devin",
      "who": "Cognition",
      "url": "https://docs.devin.ai/product-guides/knowledge",
      "why": "A hosted agent with the widest event triggers among single-agent products and the most developed personal memory, with a nightly consolidation pass.",
      "cells": {
        "triggers": {
          "level": "yes",
          "note": "Automations from Slack, Teams, GitHub PR, review, CI and push events, Linear, Jira, schedules and webhooks."
        },
        "planning-specs": {
          "level": "partial",
          "note": "Playbooks and skills reuse procedures across sessions; no documented plan approval gate found."
        },
        "orchestration": {
          "level": "partial",
          "note": "One agent per session, many in parallel; no per-stage roles or model configuration found."
        },
        "review-gate": {
          "level": "yes",
          "note": "PR review on chosen triggers; Luxor’s vendor benchmark gives Devin 36.1% recall, 47.3% precision."
        },
        "evals": {
          "level": "unclear",
          "note": "No published run scoring or replay feature found. Independent AIDev has 48.9% of Devin PRs accepted."
        },
        "memory": {
          "level": "yes",
          "note": "Memory as a git repo of Markdown (Agent Memory Repo spec), Oct 2026; per person. Third-party reports."
        },
        "self-improvement": {
          "level": "yes",
          "note": "Dreaming merges notes, adds missed lessons and prunes unused ones daily; Knowledge suggested from feedback."
        },
        "execution-governance": {
          "level": "unclear",
          "note": "Admins can turn off Dreaming and gate public-repo triggers; sandbox and deployment options not checked."
        }
      }
    }
  ],
  "others": [
    {
      "name": "Ona",
      "reason": "Ona Cloud shut down on 31 October 2026 after Ona agreed to join OpenAI; its Memo repo remains a useful public case study."
    },
    {
      "name": "OpenAI Codex cloud",
      "reason": "Narrower. It has parallel cloud tasks with app memories and automations, but no factory-level roles, scorers or self-improvement; Ona’s tech is moving into it."
    },
    {
      "name": "Claude Code GitHub Action",
      "reason": "A building block. Any GitHub event starts a Claude Code run, but memory, evals and learning are left to the team."
    },
    {
      "name": "Port",
      "reason": "Governance and catalog layer that discovers agents, MCP servers and skills; it does not run the coding pipeline and gives no method for its numbers."
    },
    {
      "name": "8090",
      "reason": "Spec-first. Requirements and signed-off Blueprints feed Work Orders to Cursor or Claude Code; strong on legacy code but no public detail on evals or memory."
    },
    {
      "name": "StackAI",
      "reason": "Out of scope. It is a no-code platform for business-process agents and does not deliver software; Asana is acquiring it."
    },
    {
      "name": "StrongDM AI team",
      "reason": "An in-house practice with nothing to buy. It has no human review, holdout scenarios judged by an LLM, and cloned services to test against."
    },
    {
      "name": "Google Jules",
      "reason": "Narrower. An async agent with plan approval, still labelled experimental, without factory triggers, scorers or learning loops."
    },
    {
      "name": "CodeRabbit and Greptile",
      "reason": "Review-only; Bugbot now publishes higher resolution and a learned-rules loop at larger scale."
    },
    {
      "name": "Luxor",
      "reason": "Review-only vendor whose benchmark is the track’s main review source; it sells a reviewer, so its numbers are vendor-run."
    }
  ],
  "sources": [
    {
      "title": "The missing self-improvement loop for software factories",
      "url": "https://www.warp.dev/blog/engineering-self-improving-software-factories"
    },
    {
      "title": "Warp Factories overview",
      "url": "https://docs.warp.dev/platform/software-factory/"
    },
    {
      "title": "Warp Factories: factory configuration and skills",
      "url": "https://docs.warp.dev/factories/factory-skills/"
    },
    {
      "title": "Warp Factories product page",
      "url": "https://warp.dev/factories"
    },
    {
      "title": "Factory: the software factory",
      "url": "https://factory.com/news/software-factory"
    },
    {
      "title": "Factory Signals: toward a self-improving agent",
      "url": "https://factory.com/news/factory-signals"
    },
    {
      "title": "Factory docs index",
      "url": "https://docs.factory.com/llms.txt"
    },
    {
      "title": "Factory Agent Effectiveness",
      "url": "https://docs.factory.com/agent-effectiveness/overview.md"
    },
    {
      "title": "About Copilot Memory",
      "url": "https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/agents/copilot-memory"
    },
    {
      "title": "GitHub intelligence puts your code, context, and history to work",
      "url": "https://github.blog/changelog/2026-10-28-github-intelligence-puts-your-code-context-and-history-to-work"
    },
    {
      "title": "About Copilot cloud agent",
      "url": "https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent"
    },
    {
      "title": "Bugbot learning",
      "url": "https://cursor.com/blog/bugbot-learning"
    },
    {
      "title": "Devin Knowledge",
      "url": "https://docs.devin.ai/product-guides/knowledge"
    },
    {
      "title": "Ona blog (Ona Cloud shutting down, joining OpenAI)",
      "url": "https://www.ona.com/blog"
    },
    {
      "title": "Port",
      "url": "https://www.port.io/"
    }
  ],
  "gaps": [
    "Self-improvement is missing entirely. Warp’s scorer-to-skill PR loop, GitHub Dreaming, Cursor’s learned review rules and Devin Dreaming are not covered, and no experiment tests whether learning from failures raises pass rates.",
    "Memory is missing. That covers Copilot Memory (GA), Devin’s git-backed memory, Cursor’s per-automation MEMORIES.md and Warp Agent Memory, including the memory-poisoning risk Cursor’s docs warn about.",
    "Evals as a factory feature are only critiqued through WarpBench; run scorers, replay of a team’s past tasks and Factory’s readiness and effectiveness metrics are not compared.",
    "The player list is out of date. Ona Cloud shut down on 31 October 2026, Devin is absent, and Cursor Automations, GitHub Agentic Workflows and Agent Merge are not covered.",
    "The six tasks were within one agent’s reach, so the lab cannot yet show when a pipeline, a review gate or a learning loop earns its cost.",
    "Review evidence lacks Cursor’s published resolution rate (78.13% on 50,310 PRs, vendor, LLM-judged), the largest review dataset found.",
    "Governance and sovereignty (audit logs, managed policy, self-hosted or air-gapped execution) are not compared across products."
  ],
  "disclosure": "Stack Assay publishes software in this category. It is a Stack, a free, open-source (Apache 2.0) reference implementation of the recommended stack on this page. We do not rank it here. It runs as an arm in this track’s lab (Experiment 6), and we publish its results whether it wins or loses."
}
