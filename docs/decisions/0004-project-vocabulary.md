# 0004. Project vocabulary

- **Status:** Accepted (package scope superseded by ADR 0008: `@idea/*` is now `@stackassay/*`)
- **Date:** 2026-11-16

## Context

The research program grew its vocabulary ad hoc over the first two tracks. By then several names were jargon
("swimlane", "kitchen sink", "state of the union", "stack thesis", "wire") and three collided: "lane" meant a whole
trend and a column in a comparison, "lab" meant an app and one experiment inside it, and "replay" meant the offline
mode and the replay experiment. More tracks would make that worse. The hub's Project taxonomy section proposed
replacements, and the user asked for them to be applied.

## Options considered

1. **Keep the names.** No churn, but newcomers need a glossary and the collisions stay.
2. **Rename UI copy only.** Friendlier screens, but code and docs would say one thing and the UI another.
3. **Rename everywhere: UI, docs, code identifiers, files and folders.** One word per concept throughout. Costs a
   one-time rename while the repo is small and local-only.

## Decision

Option 3. The structure is **Hub → Track → Lab → Experiment → Option**.

| Old | New | Where it shows |
| --- | --- | --- |
| Swimlane | Track | `packages/tracks` (`@idea/tracks`), `Track` type, `TRACKS` |
| Kitchen sink | Lab | `labs/<track>-lab` (`genui-lab`, `browser-use-lab`) |
| Lab (Lab 1…5) | Experiment | `experiments[]`, `ExperimentSection`, “Experiment N” kickers |
| Lane (comparison column) | Option | `OptionPanel` |
| State of the union | Briefing | `Briefing` section, `#briefing` |
| Stack thesis | Recommended stack | `RecommendedStack` section, `#stack`, ADR file names |
| Converged stack | Shared stack | hub `SHARED_STACK` (`apps/hub/src/shared.ts`) |
| Decision axes | Key choices | `choices[]`, `Choice` |
| Cross-cutting themes | Themes | hub `THEMES` |
| Recorded mode | Scripted | `SourceMode = 'scripted' \| 'live'` |
| Live · Claude Code | Live | source toggle |
| Recording | Reference trace | `labs/browser-use-lab/src/traces`, `Trace` type |
| Wire view | Raw | UI/Raw toggle (“wire format” keeps its technical meaning) |
| Round-trip log | Activity log | `ActivityLog`, `useActivityLog` |
| Claude Code bridge | Model bridge | `packages/lab-kit/bridge` |
| Kit (`@idea/kit`) | Lab kit | `packages/lab-kit` (`@idea/lab-kit`) |
| Swimlane pattern | Track playbook | `docs/patterns/track-playbook.md` |
| Brief | Session brief | `docs/session-briefs/` |

Kept: Hub, stack dimensions, maturity scale, approval gate, sandbox, executor, ADR. The hub's taxonomy section
(`apps/hub/src/taxonomy.ts`) is the living glossary, with each term's former name and rationale.

## Consequences

- One name per concept in code, docs and UI. New tracks follow `docs/patterns/track-playbook.md` with these names.
- Older commits and the browser-use session brief still use the old names; the brief carries a vocabulary note,
  and the taxonomy's "Formerly" column maps old to new.
- The `idea` package scope is still a placeholder and will change with the project name.
