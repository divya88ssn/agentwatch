# C314 full-roster research partition and lane QA protocol

**Author candidate, December 31 2026.** Do not begin C315–317 until this C314 contract has passed independent review and is verified on the integration branch. C310's accepted pilot remains pinned to feature base `cd0a424cfbc6d3d15b87bf3b5f8ec4b05aba2cec`. This is assignment/validation only, not source research, publication or automation.

## Assignments

[Versioned C314 partition](../contracts/c314-partition-v1.json) is a projection of the immutable [C309 manifest](../contracts/c309-coverage-freeze-v1.json), with exact pilot packet SHA-256s and approved assignments. Every agent is included once under its canonical category; every category inherits all 18 canonical IDs, 24 frozen granular targets and seven frozen control probe/action pairs. These are three denominators, not 49 unique capabilities.

| Task | Category | New agent IDs (research separately) | Immutable pilot reuse | Canonical / granular / control cells | New cells only |
|---|---|---|---|---|---|
| C315 | managed | duet, muse, spark, grok-bot, perplexity, manus-cue, siri | dots | 144 / 192 / 56 | 126 / 168 / 49 |
| C316 | self-hosted | nod, khoj, open-interpreter, nanoclaw | openclaw, hermes | 108 / 144 / 42 | 72 / 96 / 28 |
| C317 | emerging | instinct, poke, alien, fo, town, lindy, tomo | none | 126 / 168 / 49 | 126 / 168 / 49 |
| Total | all 21 | 18 new agents | 3 prior agents | 378 / 504 / 147 | 324 / 432 / 126 |

Each lane creates only its own candidate JSON `data/backfill/phase3/scale/<category>.json` and dedicated evidence/findings markdown `docs/engineering/phase3-capability-atlas/scale/<category>.md`. Branch independently from the verified C314 integration head; coordinate scoped ledger updates centrally. Do not modify the accepted assessment or coverage datasets, pilot packet files, manifest, shared scripts, source registry, application, or another lane's files. Pilot records and cells are reused from immutable approved packets, never copied into new batch rows. Any required pilot correction goes through separate versioned review, outside these batches.

## Packet shape and commands

Each packet is generated as a starting template (placeholders, not completed research):

```sh
mkdir -p data/backfill/phase3/scale
node scripts/validate-phase3-partition.mjs --template managed > data/backfill/phase3/scale/managed.json
node scripts/validate-phase3-partition.mjs --lane managed
# Replace managed with self-hosted or emerging for assigned lanes.
node scripts/validate-phase3-partition.mjs --plan
node --test tests/phase3-partition.test.mjs
npm run ci
node scripts/task-status.mjs
node scripts/phase-status.mjs
```

The envelope contains `schemaVersion:1`, exact `partitionId`, frozen `manifestId`, `category`, ordered `pilotRefs` (agentId/SHA-256), `records` and `cells` for **new agents only**. Every new cell starts explicitly not-attempted with a next action; blank cells are not successful checks or support. Preserve C304 assessment/cell shape and exact C309 target identities. Every material record must resolve to one assigned frozen cell (no out-of-manifest extras in these batches); link record IDs to the corresponding cell. Keep global assessment IDs unique, e.g. `<agent>-c315-<target-kind>-<target>-<path>` (change task number per lane). Supply real UTC check timestamps, actual checked source/URL receipts, scope, restrictions, exact locator, review status and next action. Use only frozen official source IDs and product-specific approved URLs, no generic provider index alone. Where exact source or identity is unavailable, explicitly document partial/unavailable/not-attempted; never infer unsupported. Pending review references are author provenance only, not independent acceptance.

Do not generate a new template over work already collected. The template CLI writes only stdout; no new live collector, network call or canonical write is performed. `--lane <category> [BATCH_FILE]` validates the exact category by materializing immutable pilot references once in memory. C309 enforces typed cells, source scope, actual dates, assertions and id uniqueness; semantic reviewers independently reopen the underlying official pages. The lane validator rejects wrong/manipulated hashes, duplicate or missing cells, unassigned agents, copied pilots, invalid links and denominator drift. Structural validity never establishes support or source entailment.

## Cross-review and final QA

1. Research each frozen new agent independently. Record every official page actually checked/retrieval outcome and its real timestamp, original scope and limitations. Separate legacy, granular and control evidence; source reuse requires independently scoped assertion. Report all 49 cells per new agent, including blockers and explicit gaps; do not fill quotas or assume support from another agent or parent mapping.
2. Record exact feature base, author head, approved sources, source/outcome and per-claim review rationale in lane findings. Independently reopen *every* proposed material assertion and check target/action, product, original wording and scope, availability, implementation mode, provenance, limitations. Correct/downgrade and re-review after any changed evidence. OSS reviewer reviews managed, emerging reviewer reviews OSS, managed reviewer reviews emerging; never own-lane self-acceptance. Bind accepted material and partial dispositions to exact review URLs/head, keeping genuine unknowns and source-failure last-success semantics.
3. Run category validator and full CI/strict reports, post independent exact-head review. Verify only its assigned batch/findings and scoped ledger changes before integration. C318 coordinator then runs:
   ```sh
   node scripts/validate-phase3-partition.mjs --all
   ```
   This strict candidate QA requires all three siblings exactly once, checks each category and a combined in-memory full-21 envelope, rejects overlaps, missing/extra sibling/agent/target, source/lineage mismatches, duplicate cross-lane assertion IDs, and pilot copies. It returns independently labeled coverage/report data, not accepted writes. C318 owns deterministic candidate publication after all three independently reviewed batches.
4. Report separate canonical/granular/control coverage, statuses and substantive reviewed evidence; pilot counted once. Candidate counts are not product acceptance, user adoption or runtime testing. Existing Monday audit, use-case source boundaries and accepted corpus remain unchanged. Only owner-approved later publication may update main.
