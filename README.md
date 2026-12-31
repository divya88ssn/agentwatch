# AgentWatch

A static, evidence-first watchlist of personal autonomous agents. Phase 1 provides 21 provisional agent records, category browsing, release timelines, a separate future-roadmap section, and an official source registry. The initial snapshot contains curated evidence plus GitHub releases retrieved from official GitHub release feeds; research-only sources still need periodic human/agent verification. The roster is not exhaustive. Phase 2 adds an Agent Explorer with release-level intelligence, a shared Capability Atlas and a Workflow Explorer. The market-wide baseline covers all 21 listed agents with checked source assessments and current documentation observations. It contains 743 dated release/announcement records, 103 partially analyzed entries, 263 feature changes, 353 mappings, 97 current capability observations and seven workflow-step evidence records. Instinct and Alien have documented observations but no verified dated release history. Historical and workflow coverage remain partial; missing evidence is not unsupported, and workflow coverage is not execution validation. See the [market-wide coverage report](docs/product/phase2-market-coverage-results.md).

## Quick start

Requires Node.js 22.12 or newer and npm.

```sh
npm ci
npm run ci
npm run dev
```

Open the development server printed by Vite. For a static production build, run `npm run build` and serve `dist/` (or `npm run preview`). The UI reads local JSON; it never contacts vendor APIs from the browser. Amplify build configuration is included, but no deployment is configured.

## Refresh workflow

```sh
npm run refresh
npm run validate -- --dataset data/releases.candidate.json
```

The collector obtains dated public GitHub release records and writes an ignored candidate file, not the published data. Research other registered official sources and apply source-backed evidence using the procedure in [scripts/README.md](scripts/README.md). Review the candidate, preserve prior entries on failures, promote the tested candidate to `data/releases.json` on a data-only branch, and run the complete CI gate. For intelligence, use `npm run collect-intelligence`, the analyst/curator review protocol, `npm run apply-intelligence`, and `npm run validate-intelligence`; the collector stores raw notes only in an ignored local packet. See the detailed [intelligence pipeline](scripts/README.md#phase-2-release-intelligence-pipeline). For market audit and documented observations, reviewed lane batches feed `npm run integrate-market`, followed by candidate validation, separate publication approval, and `npm run ci`. The [market-wide implementation plan](docs/engineering/phase2-market-coverage-plan.md) details the ordered tasks and cross-review. The [weekly source audit runbook](docs/engineering/refresh-runbook.md) describes the owner-approved Monday ~9 AM Eastern audit, first scheduled January 4, 2027; successful scheduled execution is not yet verified. Automated publication remains inactive.

## Backlog and phase completion

Run `node scripts/phase-status.mjs` (or add `--json`) for phase requirement gates, workstream task/criterion percentages and separate evidence coverage. Run `node scripts/task-status.mjs` for the outstanding acceptance criteria and task-specific blockers. See [phase-progress guidance](docs/engineering/phase-progress.md), [findings](docs/engineering/findings.md), and the [task-tracking contract](docs/engineering/task-tracking.md). Use-case registry research/curation is separate from authoritative release and capability tracking; no use-case schedule is activated.

## Repository-native development

Read [AGENTS.md](AGENTS.md), [Phase 1 requirements](docs/product/phase1.md), [interaction spec](docs/design/interaction-spec.md), [architecture](docs/architecture/architecture.md), [orchestration](docs/engineering/orchestration.md), and [merge policy](docs/engineering/merge-policy.md). Read the [Phase 2 requirements](docs/product/phase2.md), [interaction](docs/design/phase2-interaction.md), [architecture](docs/architecture/phase2-intelligence.md), and [task plan](docs/engineering/phase2-task-plan.md). Eight project agent TOML configurations live under `.codex/agents/`. They define roles but do not imply separate Codex sessions or eligible GitHub reviewers. Owner review precedes integration to main.

No vendor roadmap means unknown, not an inferred release date; release evidence and planned items are shown separately.

## Proposed product evolution (Phase 3 and beyond)

See the [product vision](docs/product/vision.md), [Phase 3–7 roadmap](docs/product/roadmap.md), [Phase 3 feature specifications and acceptance gates](docs/product/phase3/README.md), and [Phase 3 engineering backlog and draft status ledger](docs/engineering/phase3-capability-atlas/README.md). These are proposed work, not implemented capabilities; existing task/phase progress remains distinct. No new scheduler or runtime/deployment is introduced by the specifications.

Phase 3 revised UX: choose agent first, view all existing 18 capabilities under six headings and implementation-mode paths; domain browser, side-by-side comparison, evidence drilldown and controllability remain companion views using shared evidence.
