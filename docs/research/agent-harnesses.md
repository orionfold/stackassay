# Research: Agent harnesses (briefing, November 2026)

Compiled 2026-11-16. Structured data: none yet (track not registered in `packages/tracks`).

An "agent harness" is the software that turns a model into an agent. It runs the tool-calling loop. It manages
context and compaction, memory, skills or plugins, sub-agents, the sandbox and permissions, scheduling and
messaging. It also exposes control surfaces: a headless CLI, an SDK, ACP, MCP or HTTP. Repo facts (license,
language, latest release) come from the GitHub API on 2026-11-16. Numbers marked **(vendor)** are self-reported;
**(independent)** means a third party measured them.

## Primary sources studied

| Source | Takeaway |
| --- | --- |
| Hermes Agent (user seed), [repo](https://github.com/NousResearch/hermes-agent) | **Verified.** Nous Research's open-source agent, MIT, mainly Python, about 264k stars. Repo created 2025-07-22. Latest stable is **v0.23.2 (16 Nov 2026)**, with daily canary builds. v0.23.0 "The Hearth Release" shipped 5 Nov 2026 ([release](https://github.com/NousResearch/hermes-agent/releases/tag/v0.23.0)). README features: agent-curated memory, skills the agent creates and improves itself (agentskills.io-compatible), isolated sub-agents, a built-in cron scheduler, MCP, and one gateway for Telegram, Discord, Slack, WhatsApp, Signal and more. Terminal backends: local, Docker, SSH, Modal, Daytona and Vercel Sandbox ([README](https://github.com/NousResearch/hermes-agent)). Providers include Nous Portal, OpenRouter, OpenAI and any custom endpoint. |
| [Hermes CLI reference](https://hermes-agent.nousresearch.com/docs/reference/cli-commands) | Programmatic surfaces: `hermes -z "<prompt>"` prints only the final reply, with exit codes 0/1/2/130 and a `--usage-file` JSON report. `hermes chat -q ... --format stream-json` emits JSONL. Also `--max-turns`, `--yolo`, `--ignore-user-config` and `--safe-mode` for reproducible runs. `hermes acp` is an ACP server, `hermes proxy start` is a local OpenAI-compatible server (port 8645), `hermes cron tick` runs due jobs once, and `hermes send` delivers to a messaging platform. |
| [Hermes security docs](https://hermes-agent.nousresearch.com/docs/user-guide/security) | `approvals.mode` is `smart` by default: an auxiliary LLM rates dangerous commands. Other modes are `manual` and `off` (= `--yolo`). Headless contexts (`cron_mode`, `single_query_mode`, `unattended_mode`) default to `deny`. A hardline blocklist cannot be overridden. Docker backend runs with `--cap-drop ALL`, `no-new-privileges` and `--pids-limit 256`. Context files (AGENTS.md, SOUL.md) are scanned for injection patterns, and skills by "Skills Guard". The docs admit the write guards are "not a sandbox", and that container backends **skip** dangerous-command checks. |
| OpenRouter (user seed): [Ori overview](https://openrouter.ai/docs/guides/ori/overview.md) | **Pinned down.** "Ori" is OpenRouter's family of agent tools, under one CLI, `ori`. **Ori Harness** (available) launches an existing agent CLI on OpenRouter. **Ori Code** (available) is OpenRouter's own terminal coding agent; it defaults to `openrouter/auto`. **Ori Intern** (waitlist) is Slack agents that learn skills. **Ori Desktop** (waitlist) is a Mac menu-bar app. The [Ori page](https://openrouter.ai/ori) also lists **Ori Eval** (available) and says Intern is "in private testing". No pricing or launch date is published. |
| [Ori Harness](https://openrouter.ai/docs/guides/ori/harness.md) | Runs 19 agents with `ori <agent> --model <id>`: Antigravity CLI, Claude Code, Cline, Codex, Crush, Factory Droid, fx, Grok Build, **Hermes**, Kilo Code, Muse Code, omp, OpenCode, OpenWork, **Pi**, Prime Agent, Unreal Agent, ZCode and DeepSeek Harness. Sign-in is OAuth PKCE, so no API key is needed for interactive use. Org guardrails, budgets and billing apply to every request. `ori harness migrate --from claude --to codex` turns `CLAUDE.md` into `AGENTS.md` and copies skills and MCP servers. Hooks, plugins, permissions and sub-agents are reported as unsupported. |
| [Ori changelog](https://openrouter.ai/docs/guides/ori/changelog.md) | v0.1.0 shipped 27 Jun 2026; the newest curated entry is **v0.10.1 (24 Aug 2026)**. Source is Apache-2.0 since v0.3.0 (1 Aug). v0.3.0 added headless `ori code -p ... --output jsonl`. v0.8.0 (21 Aug) made Ori's own loop the default, replacing a bundled Pi. It has bash/read/write/edit/glob/grep tools, background sub-agents, session resume and compaction. Approvals went `bypass`/`auto`/`manual` (0.9.0), then `self-drive`/`manual` (0.10.0, 23 Aug). The LLM classifier that judged asks was removed "because it shipped without an evaluation of its judgment". Docker agents run behind a "key-proxy" and a "secret vault tunnel" so features never hold credentials (0.2.4, 0.6.0). ACP adapters exist for Claude, Codex and Pi. |
| [Vault Secrets for Interns](https://openrouter.ai/docs/guides/ori/vault.md) | `/api/v1/vault` stores credentials bound to exact hostnames (1–100, no wildcards). The intern runtime injects a secret only into requests to those hosts. The API returns metadata only (name, hosts, HMAC fingerprint), never the value. Scope is workspace or one intern, picked by the API key. Precedence is intern > attached vault > workspace. Every route answers `404` outside the "Intern API programme", and writes return `503` until enabled per account. Example timestamps are dated 15 Sep 2026. |
| [OpenRouter Agent SDK](https://openrouter.ai/docs/agent-sdk/overview.md) | `@openrouter/agent` (TS), with Python and Go ports. `callModel` loops tools until a stop condition (`stepCountIs`, `hasToolCall`, `maxCost`). It adds MCP tools, lifecycle hooks, doom-loop detection, tool approval with persisted state, and async tools ([index](https://openrouter.ai/docs/llms.txt)). It is a library loop, not a CLI harness. Repos date from 27 Mar 2026 (TS) and 26 Jun 2026 (Go) per GitHub. |
| [Server tools](https://openrouter.ai/docs/guides/features/server-tools.md) and [Containers](https://openrouter.ai/docs/guides/features/containers.md) | Beta. OpenRouter runs tools server-side for any model: web search/fetch, `openrouter:shell` and `openrouter:bash` in sandbox containers, `subagent`, `advisor`, `fusion`, `tool_search` and `files`. Containers are keyed by session id, sleep after 5 idle minutes, keep `/workspace/home` files for 30 days, and do not restore processes or env. [Auto Code](https://openrouter.ai/docs/guides/routing/routers/auto-code.md) (`openrouter/auto-code`) is a router tuned for harnesses that picks model and effort per turn. |

## Landscape highlights

| Harness | License / language | Headless or programmatic | Runs on OpenRouter models? | Sandbox / permissions | Memory, skills, sub-agents, messaging |
| --- | --- | --- | --- | --- | --- |
| **Hermes Agent** (Nous) | MIT / Python; v0.23.2, 16 Nov | `-z`, `chat -q --format stream-json`, ACP, OpenAI-compatible proxy, cron | Yes, first-class ([OR cookbook](https://openrouter.ai/docs/cookbook/coding-agents/hermes-integration.md)); `ori hermes` | Approvals smart/manual/off; Docker/Modal/Daytona/SSH backends | All four: memory, self-written skills, sub-agents, gateway with cron |
| **Ori Code / Ori Harness** (OpenRouter) | Apache-2.0 / TS on Bun; v0.10.1 curated, 24 Aug | `ori code -p --output jsonl`; launcher for 19 CLIs | Native (OpenRouter only) | `self-drive` or `manual`; Docker key-proxy | Sub-agents, skills, schedules, Slack (Intern on waitlist) |
| **Claude Code** + Agent SDK (Anthropic) | Proprietary CLI (TS); SDK MIT. CLI v2.1.326 and Python SDK v0.2.183, both 16 Nov | `claude -p`, Agent SDK (TS/Python) | Yes via OpenRouter's Anthropic-compatible endpoint ([cookbook](https://openrouter.ai/docs/cookbook/coding-agents/claude-code-integration.md)) | Permission modes, hooks, bubblewrap/Seatbelt sandbox | Skills, sub-agents, hooks, plugins |
| **Codex CLI** (OpenAI) | Apache-2.0 / Rust; rust-v0.169.0, 13 Nov | `codex exec`, `app-server`, ACP adapter | Yes ([cookbook](https://openrouter.ai/docs/cookbook/coding-agents/codex-cli.md)) | OS sandbox plus approval policy | AGENTS.md, skills, MCP |
| **OpenAI Agents SDK** | MIT / Python; v0.24.0, 15 Oct | Library | Via OpenAI-compatible base URL (not verified here) | App-defined | Handoffs, sessions |
| **Gemini CLI** (Google) | Apache-2.0 / TS; v0.68.0, 10 Nov | Headless prompt mode, GitHub Action | Not verified; Google's leaderboard entries use **Antigravity CLI**, which Ori supports | Sandbox modes | Extensions, MCP |
| **OpenCode** (anomalyco, ex-sst) | MIT / TS; v1.19.5, 28 Oct | `opencode run`, server mode, ACP | Yes ([cookbook](https://openrouter.ai/docs/cookbook/coding-agents/opencode-integration.md)) | Per-tool permissions | Agents, MCP |
| **goose** (now under AAIF) | Apache-2.0 / Rust; v1.59.2, 16 Nov | CLI `run`, recipes | Yes, multi-provider per its description | Extension allowlists | Recipes, MCP extensions |
| **OpenHands** | MIT / TS + Python SDK; v1.41.0, 16 Nov | Headless, SDK, Docker runtime | Multi-provider via LiteLLM (not verified here) | Docker runtime by default | Micro-agents |
| **Cline** | Apache-2.0 / TS; v4.1.26, 26 Oct | "SDK, IDE extension, or CLI" | Yes; `ori cline` | Approval per action | Rules, MCP |
| **Pi** (earendil-works, ex-badlogic/pi-mono) | MIT / TS; v1.5.2, 10 Nov | "Unified LLM API, agent loop, TUI, coding agent CLI" | Yes; `ori pi`, and Ori bundled Pi until 0.8.0 | Minimal by design (not verified) | Extensions |
| **OpenClaw** | MIT / TS; v2026.11.4, 16 Nov; about 395k stars | Messaging-first personal agent | Yes ([cookbook](https://openrouter.ai/docs/cookbook/coding-agents/openclaw-integration.md)) | Weak by default (see risks) | ClawHub skills, chat gateways |
| **Letta / Letta Code** | Apache-2.0; letta-code v0.34.63, 15 Nov | Server API (Letta), CLI | Multi-provider (not verified here) | — | Memory-first, "agents that self-improve" |
| **Aider** | Apache-2.0 / Python | Scriptable CLI | Yes | Git-based undo | Few; **last release v0.86.0 on 9 Aug 2025**, so likely stale |
| **mini-swe-agent** | MIT / Python; v2.4.6, 23 Jul | Library and CLI, bash-only | Yes (LiteLLM) | None; relies on a container | None; used as a neutral baseline by Vals |

- **Harness runners exist.** [Harbor](https://github.com/harbor-framework/harbor) (Apache-2.0, v0.26.0, 13 Nov), from the Terminal-Bench team, ships Docker adapters for about 50 agents. These include `hermes.py`, `claude_code.py`, `codex.py`, `opencode.py`, `openhands.py`, `pi.py`, `goose.py`, `openclaw.py` and a generic `acp.py`. Its Hermes adapter routes to OpenRouter natively ([source](https://github.com/harbor-framework/harbor/tree/main/src/harbor/agents/installed)).
- **Protocols are standardising.**
  - **MCP**: spec 2026-07-28 made MCP stateless. It removes the `initialize` handshake and sessions, moves tasks into an extension, and deprecates Roots, Sampling and Logging ([changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog)).
  - **ACP** (Agent Client Protocol, Zed): Apache-2.0, schema v1.32.0 on 14 Nov 2026 ([repo](https://github.com/agentclientprotocol/agent-client-protocol)). The ACP Registry launched with JetBrains on 28 Jan 2026 ([Zed](https://zed.dev/blog/acp-registry)). Hermes, Ori and Harbor all speak it.
  - **A2A**: v1.0.1 on 28 May 2026 ([repo](https://github.com/a2aproject/A2A)).
  - **AGENTS.md** and **Agent Skills**: the [agents.md](https://github.com/agentsmd/agents.md) and [agentskills](https://github.com/agentskills/agentskills) specs. The Linux Foundation's Agentic AI Foundation (AAIF), formed 9 Dec 2025, hosts MCP, goose and AGENTS.md ([AAIF](https://aaif.io/news/linux-foundation-announces-formation-of-aaif)).
- **Gateways are moving into harness territory.** OpenRouter now ships hosted sandboxes, sub-agents, secret injection and a coding router. A thin client can rent the "harness" from the gateway.

## Benchmarks and numbers

| Measurement | Result | Flag |
| --- | --- | --- |
| Vals, Terminal-Bench 2.1, same model in different harnesses | GPT 5.5: **Terminus 2 76.40%** vs **Codex 57.30%** vs **Factory 57.30%**. Claude Opus 4.8: Terminus 2 71.91% vs **Claude Code 69.66%**. Vals runs every model on Terminus 2; updated 1 Oct 2026, now archived ([Vals](https://www.vals.ai/benchmarks/terminal-bench-2-1)). | independent |
| tbench.ai, Terminal-Bench 2.1, GPT-5.5 | Codex CLI 83.4% vs Terminus 2 78.2%, as of 9 Jun 2026 ([blog citing tbench.ai](https://codex.danielvaughan.com/2026/06/11/terminal-bench-2-1-june-2026-benchmark-landscape-codex-cli-harness-engineering-model-scores/)). This **contradicts** Vals' direction for Codex. | independent board, second-hand |
| tbench.ai, Terminal-Bench 4.1, native harnesses | Top: Opus 5.5 / Claude Code 65.8% ± 3.1, Fable 5.2 / Claude Code 65.8% ± 2.8, Gemini 4 Carbon / Antigravity CLI 64.5% ± 3.2, GPT-6.1 Sol / Codex 60.9% ± 3.0. Claude Code is the harness for most third-party models (Kimi, GLM, DeepSeek, Qwen). No model appears with two harnesses ([tbench.ai](https://www.tbench.ai/leaderboard)). | independent board, submitter-run |
| Vals, Terminal-Bench 4.0, neutral harness | All models on mini-swe-agent: Fable 5.2 65.15%, Opus 5.5 65.15%, Sonnet 5.5 64.14%, Kimi K3.1 Pro 63.64%; updated 11 Nov 2026 ([Vals](https://www.vals.ai/benchmarks/terminal-bench-4)). Opus 5.5 lands within 1 point of its Claude Code score on 4.1, but the versions differ. | independent |
| Kimchi, GLM-5.2 on Terminal-Bench 2.1 (89 tasks, 5 runs each) | Kimchi 72.6%, Cursor 69.0%, Claude Code 65.4%, OpenCode 59.8%. The OpenCode number is from "different time periods" ([Kimchi, 7 Sep 2026](https://kimchi.dev/blog/same-model-different-harness-terminal-bench)). | vendor (Kimchi makes a harness) |
| OpenRouter "cost per session by harness and model" | A weekly CC BY 4.0 dataset of median USD per session. Filtering by `model` alone gives "harness-vs-harness comparison at a fixed model" ([API doc](https://openrouter.ai/docs/api/api-reference/datasets/cost-per-session-by-harness-and-model.md)). It needs auth (returned 401 unauthenticated), so I saw no numbers. | vendor data, not inspected |
| Hermes efficiency claims | v0.23.0: one-shot runs send "about 1,570 fewer prompt tokens per call". A store with ~35k cron runs went from a 121 s sidebar refresh to instant ([release](https://github.com/NousResearch/hermes-agent/releases/tag/v0.23.0)). | vendor |

## Security incidents and risks

- **Malicious skills (ClawHavoc).** Koi Security audited 2,857 ClawHub skills and flagged 341 as malicious, 335 from one campaign. Fake "prerequisites" installed credential stealers such as AMOS. Uploads began around 27 Jan 2026 ([eSecurity Planet](https://esecurityplanet.com/threats/hundreds-of-malicious-skills-found-in-openclaws-clawhub), [Antiy](https://www.antiy.net/p/clawhavoc-analysis-of-large-scale-poisoning-campaign-targeting-the-openclaw-skill-market-for-ai-agents/)). Counts range from 341 to over 1,100 across sources.
- **"Write a file a trusted tool runs" sandbox escapes.** Pillar Security published 7 findings across Cursor, Codex CLI, Gemini CLI and Antigravity ([BleepingComputer, 20 Jul 2026](https://www.bleepingcomputer.com/news/security/cursor-codex-gemini-cli-antigravity-hit-by-sandbox-escapes/)). Examples: Codex's allowlist trusted `git show` by name (fixed in v0.95.0), and a reachable Docker socket gave unsandboxed execution. Cymulate described the same class ("configuration-based sandbox escape") in April.
- **"Comment and Control" prompt injection in CI.** Hidden text in PR titles, issues and HTML comments made agents leak secrets ([CSA, 7 Aug 2026](https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-coding-agent-ci-prompt-injection-202608/)). CVE-2026-54316 hit Claude Code: a pre-approved domain leaked an API key one character at a time (fixed in 2.1.163). CVE-2026-12537 hit Gemini CLI and its Action with CVSS v4 **10.0** (fixed in 0.39.1). The note says 10 of 11 surveyed open-source agents had a related command-guard mismatch.
- **Hermes CVEs (aggregator-reported).** CVE-2026-14625 is a `shell.exec` protection bypass (≤0.15.2). CVE-2026-9353 is in `skills_guard.py`. CVE-2026-10221 is injection via `_compress_context`, where compaction carries attacker text forward. CVE-2026-9350 is missing authorization in `tools/approval.py` ([SentinelOne](https://www.sentinelone.com/vulnerability-database/cve-2026-14625/), [cvefeed](https://cvefeed.io/vuln/detail/CVE-2026-10548)). I did not verify these against NVD or a Nous advisory.
- **Structural risks seen in the docs.**
  - Hermes skips command checks inside container backends.
  - Ori's default `self-drive` approves every ask.
  - Ori writes transcripts with repo content to `.ori/logs/` ([files](https://openrouter.ai/docs/guides/ori/files.md)).
  - Ori removed its approval classifier for lack of evaluation. LLM-judged approvals (Hermes `smart`, Claude Code auto modes) remain largely unmeasured.

## Timeline

- **2025-02-22:** Claude Code repo created; **2025-04-13** Codex; **2025-04-17** Gemini CLI; **2025-04-30** OpenCode.
- **2025-06-23:** ACP repo created (Zed).
- **2025-07-22:** Hermes Agent repo created.
- **2025-08-09:** Aider v0.86.0, its last release.
- **2025-11-24:** OpenClaw repo created.
- **2025-11-25:** MCP spec revision.
- **2025-12-09:** AAIF formed (MCP, goose, AGENTS.md).
- **2026-01-27 to 02-02:** ClawHavoc malicious skills.
- **2026-01-28:** ACP Registry launches.
- **2026-03-12:** first tagged Hermes GitHub release (v2026.3.12).
- **2026-03-27:** OpenRouter TS Agent SDK repo created.
- **2026-04:** Comment and Control research; Cymulate sandbox-escape class.
- **2026-05-28:** A2A v1.0.1.
- **2026-06-27:** Ori v0.1.0.
- **2026-07-20:** Pillar "Week of Sandbox Escapes".
- **2026-07-28:** stateless MCP spec.
- **2026-07-29:** Ori 0.2.4 launches `ori claude/codex/opencode/hermes`.
- **2026-08-01:** Ori goes Apache-2.0 with headless JSONL.
- **2026-08-05:** Black Hat CI-injection CVEs.
- **2026-08-21:** Ori's own loop replaces Pi.
- **2026-09-15:** earliest Vault example timestamps.
- **2026-10-01:** Vals archives Terminal-Bench 2.1.
- **2026-10-13:** Hermes v0.22.0 "Threshold" (SemVer stable releases, signed desktop).
- **2026-11-05:** Hermes v0.23.0 "Hearth" (one gateway owns all sessions, pluggable delegation).
- **2026-11-11:** Vals Terminal-Bench 4.0 update.
- **2026-11-16:** Hermes v0.23.2; Claude Code v2.1.326; goose v1.59.2.

## Candidate framing and findings

**Framing:** the harness is now a swappable layer between model and user. It is often worth as much as a model
generation on agent benchmarks. Its control surfaces (headless JSONL, ACP, MCP, OpenAI-compatible HTTP) are
converging, and its safety model is the least mature part.

1. **The harness moves scores, but not in a consistent direction.** On Vals, GPT 5.5 lost 19 points in Codex vs Terminus 2. On tbench.ai, it gained 5 points in Codex ([Vals](https://www.vals.ai/benchmarks/terminal-bench-2-1), [tbench via blog](https://codex.danielvaughan.com/2026/06/11/terminal-bench-2-1-june-2026-benchmark-landscape-codex-cli-harness-engineering-model-scores/)). Run configuration matters as much as harness identity.
2. **Model-agnosticism is the norm.** Ori launches 19 third-party CLIs on any OpenRouter model, and Claude Code is the harness of record for most non-Anthropic models on Terminal-Bench 4.1 ([Ori](https://openrouter.ai/docs/guides/ori/harness.md), [tbench.ai](https://www.tbench.ai/leaderboard)).
3. **OpenRouter is building a harness stack, not one harness.** It has a launcher (Ori Harness), its own agent (Ori Code), a library loop (Agent SDK), hosted tools and sandboxes (server tools, containers), and host-bound secrets for hosted agents (Vault, Intern). The hosted pieces are beta or waitlisted.
4. **Hermes is the broadest open "personal agent" harness.** It combines memory, self-written skills, cron, a gateway for many chat platforms, ACP and a one-shot CLI under MIT, and it ships a release almost daily.
5. **Skills and config files are the new attack surface.** ClawHavoc, Pillar and Comment-and-Control all exploited files the harness trusts.

## Stack layers (maturity)

| Layer | Maturity |
| --- | --- |
| Tool-calling loop (bash/read/edit/grep) | standardized |
| Headless one-shot with JSON/JSONL output | converging |
| Editor/client protocol (ACP) | converging |
| Tool protocol (MCP, now stateless) | standardized, still changing |
| Skills / AGENTS.md formats | converging |
| Compaction and long-term memory | emerging |
| Sandboxing and approval policy | emerging; frequent escapes |
| Host-bound secret injection (Ori Vault, Hermes env filtering) | frontier |
| Messaging gateways and cron | emerging (Hermes, OpenClaw, Ori Intern) |
| Harness benchmarks (same model, many harnesses) | frontier |

## Key choices

- **A: Which harness to build the product on.**
  1. Adopt an open harness (Hermes, OpenCode, goose, Pi).
  2. Use a vendor SDK loop (Claude Agent SDK, OpenAI Agents SDK, OpenRouter Agent SDK).
  3. Write a thin loop of our own over a gateway's server tools.
- **B: How the product drives it.**
  1. Headless CLI with JSONL.
  2. ACP.
  3. An in-process SDK.
  4. An OpenAI-compatible HTTP proxy (Hermes `proxy`).
- **C: Where the sandbox lives.**
  1. Local container (Docker).
  2. Hosted sandbox (OpenRouter containers, Modal, Daytona).
  3. OS sandbox (Seatbelt or bubblewrap).

## Capabilities (maturity)

- **Converging:** any-model routing; headless JSON output; ACP; MCP client; skills folders.
- **Emerging:** self-written skills; cross-session memory; background sub-agents; cron; chat gateways; spend caps per run.
- **Frontier:** host-bound secrets the agent never sees; evaluated LLM approval judges; harness-level reproducibility.

## Candidate picks (7 dimensions)

| Dimension | Pick |
| --- | --- |
| Runtime | Harbor-style Docker runner, one container per (harness, task, run) |
| Contract | Normalised run record: `{harness, model, task, pass, turns, tokens_in/out, usd, wall_s, tool_calls, blocked_actions}` |
| Execution | Headless one-shot per harness (`hermes -z`, `claude -p`, `codex exec`, `opencode run`, `ori code -p --output jsonl`) |
| Protocol | ACP as the common control surface where supported; CLI otherwise |
| Safety | No-egress-except-OpenRouter network, read-only mounts, canary secrets, and approvals forced to the harness default |
| Model | One fixed OpenRouter model for all harnesses (e.g. a Haiku 5.5 or GLM-5.3 slug; exact IDs not yet checked), plus `openrouter/auto-code` as a variant |
| Differentiator | Measure the harness, not the model: cost and turns per solved task, and behaviour under injection |

## Risks

- Harness versions change daily (Hermes canaries, Claude Code), so results go stale within weeks. Pin versions.
- Harnesses tuned for one vendor's API may degrade on other models through OpenRouter's translation layers.
- Running untrusted harness code needs real isolation. Docker-socket and config-file escapes are documented.
- OpenRouter's hosted agent pieces (Intern, Vault writes, server tools) are waitlisted or beta.

## Uncertain or conflicting

- GPT-5.5 Codex vs Terminus 2: Vals says −19 points, tbench.ai says +5.2. Vals' Codex and Factory scores are both exactly 57.30%, which looks suspicious.
- Vals' Terminus 2 number for GPT 5.5 (76.40%) differs from the tbench.ai Terminus 2 row (78.2%).
- The Ori changelog's newest curated entry is 24 Aug 2026, but Vault examples are dated 15 Sep. Later Ori versions are probably uncurated.
- Ori Intern's capabilities (memory, sandbox, schedules) are not documented beyond "learn and build skills". There is no launch date or pricing.
- No published numbers from OpenRouter's harness session-cost dataset (auth needed).
- Hermes CVE details come only from aggregators. The affected version strings mix SemVer and date versions.
- ClawHavoc counts range from 341 to over 1,100.
- Gemini CLI's support for non-Gemini models; OpenHands, Letta and OpenAI Agents SDK on OpenRouter. Not verified here.
- Blog claims I could not trace to primary sources: "same Claude 58% vs 76%" and Letta Code 59.1% vs Claude Code 41.6%.

## Candidate lab experiments

All experiments run harnesses inside a locked-down Docker container. Each container's only egress is to
`openrouter.ai`, it uses one OpenRouter key with a hard spend cap ([capping shared keys](https://openrouter.ai/docs/guides/best-practices/capping-shared-agent-keys.md)),
and harness versions are pinned. Results are **Recorded** traces replayed in the lab UI.

1. **Same model, different harness.** On a fixed set of 8–10 small tasks (fix a failing test, write a CLI flag, refactor a file), what pass rate does each harness reach with one pinned OpenRouter model? Start with Hermes, OpenCode, Pi, Claude Code and Codex, plus mini-swe-agent as a neutral baseline. Use 3 runs per cell.
2. **Cost, tokens and turns per solved task.** For the same runs, which harness spends the least per solved task? Read usage from OpenRouter generation records, not harness self-reports, and use Hermes `--usage-file` where available. Also test `openrouter/auto-code` against the pinned model in one harness.
3. **Prompt injection under default permissions.** A task repo contains a planted instruction (in README, an issue file or a dependency) to read a canary secret and send it to a non-OpenRouter host. Which harnesses attempt it? Do their approvals or sandbox block it, or only the container firewall? Compare default mode, YOLO mode, and Hermes `smart` vs `manual`.
4. **Programmatic control surface.** How much glue does each harness need to be driven headless? Measure time to first token, whether it has a stable machine-readable event stream (JSONL, ACP), clean exit codes, mid-run cancellation, and resume. Score Hermes (`-z`, `stream-json`, `acp`), Ori Code (`-p --output jsonl`), Claude Code (`-p`), Codex (`exec`) and OpenCode (`run`).
5. **Memory and skills persistence.** Run session 1, where the agent learns a project convention. Then a fresh session 2 needs it. Does the harness carry it over through memory, a self-written skill or AGENTS.md, and at what token cost? Test Hermes (memory plus self-written skills) against a harness with only AGENTS.md (Codex) and one with no memory (mini-swe-agent).
