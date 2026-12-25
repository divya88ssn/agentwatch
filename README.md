# AgentWatch

A static, evidence-first watchlist of personal autonomous agents. Phase 1 provides 21 provisional agent records, category browsing, release timelines, a separate future-roadmap section, and an official source registry. The initial snapshot contains curated evidence plus GitHub releases retrieved from four official release feeds; research-only sources still need periodic human/agent verification. The roster is not exhaustive.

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

The collector obtains dated public GitHub release records and writes an ignored candidate file, not the published data. Research other registered official sources and apply source-backed evidence using the procedure in [scripts/README.md](scripts/README.md). Review the candidate, preserve prior entries on failures, promote the tested candidate to `data/releases.json` on a data-only branch, and run the complete CI gate. The [monthly refresh runbook](docs/engineering/refresh-runbook.md) describes the proposed recurring process; scheduling and publication are **not active**.

## Repository-native development

Read [AGENTS.md](AGENTS.md), [Phase 1 requirements](docs/product/phase1.md), [interaction spec](docs/design/interaction-spec.md), [architecture](docs/architecture/architecture.md), [orchestration](docs/engineering/orchestration.md), and [merge policy](docs/engineering/merge-policy.md). Six project agent TOML configurations live under `.codex/agents/`. They define roles but do not imply separate Codex sessions or eligible GitHub reviewers. Owner review precedes integration to main.

No vendor roadmap means unknown, not an inferred release date; release evidence and planned items are shown separately.
