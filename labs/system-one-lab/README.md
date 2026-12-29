# System One lab (track 3)

Briefing plus five experiments on fast, typed decision models in front of slow ones. Port 5175. Run everything from
the repo root with `pnpm dev` (live mode needs the model bridge on :8787). Recommended stack: ADR 0005.

| Experiment | Question |
| --- | --- |
| 1 · Fast vs slow | Does Haiku 5.5 match Opus 5.5 on typed decisions, and how big is the latency gap? |
| 2 · When to hand off | What confidence threshold keeps errors low while the fast model handles the most? Escalate to Opus, or to the person |
| 3 · Narrow questions | One broad approval question vs five narrow facts combined by the policy in code |
| 4 · Dedicated decision models | Jev 1.14 and GPT-6 Luna Decisions live through OpenRouter's Decisions API, plus Haiku 5.5 by direct API, on the same 40 actions |
| 5 · Decisions driving the UI | How decision latency feels in a command bar (scripted, sampled from recorded latencies) |

## How it works

- `src/decision/contract.ts`: the vendor-neutral decision contract (`{state, questions}` → `{answers: {value, p}}`)
  and its zod validator. Claude imitates a decision model: JSON only plus a *stated* probability.
- `src/data/triage.ts`: 40 hand-labelled agent actions. Only the five atomic facts, intent and urgency are labelled;
  "consequential" and "needs approval" are derived by explicit rules. Label revisions are noted in the file.
- `src/decision/run.ts`: one call per item through the bridge's `/api/turn` with a per-request model and effort.
  Live mode and the recorder share it.
- `src/decision/metrics.ts`: scoring (invalid replies count as wrong), percentiles, cascade/three-way routing,
  calibration and ECE.
- `src/traces/recorded.json`: recorded runs. Scripted mode replays them; a Live run replaces them lab-wide.

## Commands

```
pnpm --filter system-one-lab test                                  # contract, metrics, recorded traces
pnpm --filter system-one-lab record -- triage claude-haiku-5-5 low  # re-record one set (bridge running)
pnpm --filter system-one-lab summary                               # accuracy, ECE, latency per recorded set
```
