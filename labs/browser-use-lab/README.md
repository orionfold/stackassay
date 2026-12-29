# Browser use lab (track 2)

Briefing plus five hands-on experiments on agents that operate the web. Port 5174. Run everything from the repo
root with `pnpm dev` (live mode needs the model bridge on :8787).

| Experiment | Question |
| --- | --- |
| 1 · Perception Arena | Pixels vs accessibility refs vs WebMCP tools: cost and robustness for one task |
| 2 · Agent loop inspector | The tool loop step by step: stale refs, batch failure, disabled members |
| 3 · Injection gauntlet | Which defenses stop which hidden prompt injections (attack × defense matrix) |
| 4 · Reason vs replay | Learn a path once, replay it with zero model calls, self-heal when the site changes |
| 5 · Delegation ladder | When to ask the person, and Web Bot Auth signed requests |

## How it works

- `src/sites/`: simulated websites (shop, WebMCP shop, inbox) as self-contained functions serialized into a
  sandboxed frame (`sandbox="allow-scripts"`, strict CSP, no network). Fixed 800×560 layout so coordinates replay.
- `src/executor/agent.ts`: the in-page half: accessibility snapshot → refs, act by ref or coordinate, screenshots
  via SVG foreignObject.
- `src/executor/executor.ts` + `policy.ts`: the host half: the `browser_toolset_20260801` contract (block shapes,
  exact error texts, batch stop-on-failure) and every safety check.
- `src/traces/`: scripted reference traces. They store calls, not results; results come from really executing
  each call. Tests replay every trace against its site.
- Live mode: `src/lib/run.ts` runs one `claude -p` call per turn via the bridge's `/api/turn` (tools disabled, model
  replies with JSON, our executor acts). Screenshots are sent as images.

## Commands

```
pnpm --filter browser-use-lab test       # 50 tests: executor contract, policy, every trace, matrix
pnpm --filter browser-use-lab typecheck
pnpm --filter browser-use-lab lint
```

Gotchas: sandboxed frames without `allow-forms` drop native form submission, so sites handle submit-button clicks
themselves. Each frame reload is a fresh iframe with its own document id, so late messages from an old document are
ignored.
