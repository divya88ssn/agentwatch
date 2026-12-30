# Phase 2 scoped coding tasks
[P2 requirements](../product/phase2.md), [interaction](../design/phase2-interaction.md), [architecture and contract](../architecture/phase2-intelligence.md). Roles follow [orchestration](orchestration.md) and [merge policy](merge-policy.md).

| Task | Role | Allowed output / boundaries | Acceptance | Dependency |
|---|---|---|---|---|
| T1 Freeze intelligence contracts and requirements | coordinator / contract owner | src/types.ts, taxonomy/workflow JSON, Phase 2 docs, new role configs. Canonical IDs and schema shared with all lanes. | P2-01,03,04,08 | accepted Phase 1 base |
| T2 Retrieve note content and ingest reviewed intelligence candidate | backend | scoped scripts, deterministic validators/tests, package commands and runbook as assigned. Collector retains existing release registry and source history; no model runtime. | P2-01,06,07 | T1 contract |
| T3 Source-backed bounded pilot | release_intelligence_analyst + capability_taxonomy_curator | data/changes.json and data/mappings.json only; actual official OpenClaw & Hermes evidence, no other vendor facts or fake source fill; coverage reported. Separate release facts and mapping inference. | P2-02,03,04 | T1 IDs |
| T4 Explorer and comparison experience | frontend | src/main.tsx/styles/components and UI tests as assigned; join actual data, do not edit taxonomy or evidence. | P2-01,04,05 | T1 contract, T3 pilot data for runtime verification |
| T5 Integrated verification | qa + reviewer | exact-head build/tests, source spot-check, independent review, DOM/browser checks where possible; document limitations and blockers. | P2-01..08 | T1–T4 integrated |
| T6 Prepare owner review | merge_coordinator | serialized integration feature branch/PR; evidence bound to SHA; no owner-unauthorized merge, schedule, deployment, settings or branch deletion. | P2-08 | T5 green and blocking findings addressed |

## Work protocol
Start isolated lane branches from accepted main; communicate contract and stable ID decisions before parallel work. Do not overwrite another lane's paths. Each task returns exact branch and SHA, changed files, actual commands/results, acceptance IDs and known gaps. Before integration validate schema and referential integrity, check deterministic tests and production build, then independent reviewing of exactly the integrated head. Distinguish native coding worker execution from actual Codex CLI invocation or profile discovery; do not claim unavailable harnesses were used. Owner retains final merge/deploy/schedule approval. After approved merge, rerun gates at the actual merged SHA.

## Initial pilot versus continued maintenance
- First backfill is a separately scoped research operation (actual notes reviewed, explicit partial/unknown coverage), not a corpus-wide 695-entry intelligence claim.
- The original monthly proposal was superseded by the separately owner-approved weekly Dot audit, first scheduled January 4, 2027; actual live runs remain unverified. Retrieve new/changed releases, compare fingerprints, analyze a bounded candidate with two role perspectives, validate and prepare a data-only PR. Report newly added/changed/skipped/unavailable records and prior records preserved. No unattended data publication.
