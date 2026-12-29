# Stack Assay

> Test AI on real work before you trust it. Stack Assay runs AI models and agents on real tasks and publishes what failed ([stackassay.com](https://stackassay.com)).

Most leaderboards rank models. Teams ship a stack: the model plus the harness, tools and settings around it. This lab
runs whole stacks on real tasks, records every run with its trace and its cost, and publishes the result whether our
own code wins or loses. The research, the Stacks and Assay Platform are free and open source.

This repository holds the site, the labs and the research packages. The Stacks and Assay Platform, the code built on
what the lab measured, are in [orionfold/stackassay-stacks](https://github.com/orionfold/stackassay-stacks).

Built by [Manav Sehgal](https://manavsehgal.com/) and published by Orionfold LLC.

## Tracks

Each track is one area of AI studied end to end: the sources, a lab that runs the options side by side, and a
recommended stack with a confidence level.

| # | Track | Lab |
| --- | --- | --- |
| 1 | Generative UI | `labs/genui-lab` |
| 2 | Browser use | `labs/browser-use-lab` (ADR 0003) |
| 3 | System One models | `labs/system-one-lab` (ADR 0005) |
| 4 | Agent harnesses | `labs/harness-lab`, Docker sandbox (ADR 0006) |
| 5 | Full-duplex voice | `labs/voice-lab` (ADR 0007) |
| 6 | Agents and bots | `labs/agents-lab` (ADR 0010) |

Later tracks (design systems, explorables, software factories, agent simulation, model migration) have their labs
under `labs/` and their data in `packages/tracks`.

## Getting started

```sh
OPENUI_TELEMETRY_DISABLED=1 pnpm install
pnpm dev        # hub http://localhost:5170 · generative UI :5173 · browser use :5174 · System One :5175 · harnesses :5176 · voice :5177 · model bridge :8787
pnpm test
```

Live generations use your logged-in Claude Code subscription through the local model bridge. No API key is needed.

## Docs

- [`CLAUDE.md`](CLAUDE.md): conventions for AI coding agents.
- [`docs/patterns/track-playbook.md`](docs/patterns/track-playbook.md): how each track is researched,
  built and combined.
- [`docs/research/`](docs/research/): research notes per track.
- [`docs/decisions/`](docs/decisions/): architecture decision records (the recommended stack ADRs are 0002, 0003, 0005, 0006, 0007 and 0010; ADR 0011 covers Inform).
- `packages/inform`: reads a project's tech, finds the gaps per business stage, and checks a proposed TO-BE stack
  against the tracks' evidence.

## Licence

- **Code:** Apache License 2.0 ([`LICENSE`](LICENSE)).
- **Text and data** (stories, tracks, findings, idea briefs, role profiles, books and the files under `/data`): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Quote them with a link to the page.

Published by Orionfold LLC. See [`NOTICE`](NOTICE).
