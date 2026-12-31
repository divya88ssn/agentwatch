# C301 tracking registration — candidate verification

Implementation author verification, December 31, 2026. Baseline accepted main: `63ad640f528356cbf79f648111fbfc7deef79814`. Phase 3 cycle pin remains `426686c896e5b6d981ce6468af70f145d544bcda`; separate from prior cycle. Independent exact-head review is pending; final review identifies exact candidate commit/tree in the PR, not a self-referential SHA in this file.

## Checks actually run

- Clean isolated baseline: `npm ci --cache /tmp/c301-npm-cache --no-audit --no-fund`; `npm run ci` (92/92 tests, three validators and build); baseline task/phase CLI JSON snapshots.
- Candidate: `node --test tests/task-status.test.mjs tests/phase-status.test.mjs` — 12/12 passed, including strict missing ledger, stale pin, altered/duplicate/missing task/criterion/requirement, false completion and separate scopes.
- Candidate: `npm run ci` — 97/97 tests passed, three validators and build passed. `node scripts/task-status.mjs` and `node scripts/phase-status.mjs` (both text and JSON) passed, comparing prior JSON keys and the two legacy task summaries to the baseline with exact JSON equality.
- Legacy aggregate unchanged at 16/22 verified tasks, 63/71 criteria; Phase 1/2 product and evidence coverage retained. New Phase 3: 0/22 verified, 0/66 criteria, 0/6 product gates; C301 implemented with partial author verification pending independent review. Expanded legacy + Phase 3: 16/44 tasks and 63/137 criteria. Planned research targets canonical 378, granular 504, control ≥147; actual reviewed counts null as no Phase 3 assessment dataset or research yet exists.

No code or data supporting another Phase 3 task has been delivered. No runtime testing, source refresh schedule, deployment, or main merge. Review and integration approval are separate. The task ledger's partial states record author evidence only; reviewer must assess the final exact head and update evidence with the independent disposition.

## Independent review remediation — December 31, 2026

Review of candidate head `d31d4db8406ac47ea7d2cd8fd1c061fbfc8f7169` found two false-completion paths: a pending task with a passed criterion and evidence, and a verified downstream task with an unverified prerequisite. Phase 3 now rejects passed criteria without active implementation and partial/passed verification. Its canonical tasks-table dependency column is parsed as a directed acyclic graph with C301 the only dependency-free root; malformed, missing, duplicate, unknown and cyclic dependencies are rejected. A task cannot begin, show implementation/verification progress, or pass criteria before every dependency is verified; a not-started task can be marked blocked without earned progress. Legacy stream validation is unaffected.

Revised exact-tree author checks: targeted task/phase tests 15/15; full `npm run ci` 100/100 with three validators and build; strict task/phase text and JSON reports passed; previous candidate status JSON unchanged. Added tests reproduce both independent findings, check partial progression, multiple prerequisites and reverse ledger order, permit a truthful blocked state, and reject malformed dependency declarations. C301 remains author-partial until the revised head receives fresh independent review.
