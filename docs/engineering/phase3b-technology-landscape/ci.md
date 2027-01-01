# Technology Landscape — execution lanes and exact-head CI

Only the Landscape scope of Phase 3B is active. Owner instruction on December 31 at 9:24 PM Eastern: prepare detailed tasks, continue execution, escalate only for review rather than separate main merge approval. Present actual working UI at TL12/TL13 and iterate; after that owner review and independent exact-head approval, merge without a separate request. Real blockers and changes in material scope are escalated. Competing Phase 3B features remain held. [Feature spec](../../product/phase3b/technology-landscape.md), [tasks](tasks.md), [ledger](task-status.json), [execution efficiency](../execution-efficiency.md).

## Commands and evidence

Before changed code, fetch actual accepted main, pin base and run `npm ci` then `npm run ci` (prior accepted result 211 tests, seven validators, build), strict `node scripts/task-status.mjs --json`, `node scripts/phase-status.mjs --json`, `npm run cee-status -- --json`, verify composition against accepted cumulative report, `git diff --check`, clean status. Do not infer new feature verification from prior CI. After implementing planned scripts, additionally run:
- `node scripts/landscape-status.mjs --json`: exact task table/ledger clauses, dependencies, pinned baseline, passing criteria evidence, explicit pending gates. Preserve existing CLI historical denominators; standalone output prevents merging old and new phase counts.
- `node scripts/validate-technology-landscape.mjs`: strict actual composed data and semantic metadata; add to existing npm CI. Structural checks cannot prove textual entailment; independent review required.
- New scoped test files for coverage projection, semantic validation, status/dependency, stale binding and UI route/projection; require positive and negative fixtures. Exact names recorded in implementation evidence. No network or LLM calls in normal CI.
- Actual browser QA using local built or localhost app at 1440/1024/768/375/320 widths; check default experience, all 12 domain dispositions, all three categories and evidence references for displayed findings, no raw verification matrix foreground, comprehension fixture, mobile/keyboard/focus/back, prior sidebar exact, existing routes, no page error or unrequested external network. Include screenshots, exact SHA/build/commands, tested vs pending.
- Independently inspect every material narrative statement for entailment relative to accepted scoped records, not fresh source research, combined-capability overclaim, unverified-to-unsupported, mode/plan/lifecycle or category overgeneralization. Every author has separate reviewer. Browser and semantic reviews overlap as data lands; rerun affected checks on changes.

## Parallel ownership

| Lane | Tasks | Exclusive writes |
|---|---|---|
| Coordinator/tracking and contract | TL01–02 | Tracking/status/contract and spec only; pins and shared type owner |
| Domain/backend + QA | TL03–04 | Projection/validator/tests; serialized CI wiring |
| Pilot | TL05 | Pilot semantic packet/fixture and independent review |
| Curation A | TL06 | Knowledge, memory, reasoning and learning packet only |
| Curation B | TL07 | Execution, integration, automation, orchestration packet only |
| Curation C | TL08 | Persistence, system creation, governance, interaction packet only |
| UI | TL10–11 | New Landscape component/styles/routes/tests; use validated pilot contract; no semantic dataset writes |
| Integration | TL09 | Combine reviewed packets only and reconcile 252 agent-domain rows / 1176 cells; one accepted candidate JSON |
| QA/reviewer | TL12, TL14 | Exact tree, semantic, browser/regression evidence and independent findings, no author self-approval |
| Owner/coordinator | TL13 | Actual UI review, dated feedback, scoped corrections/independent rechecks |

Authors read AGENTS.md and specific feature/acceptance IDs; work in isolated worktrees, no direct main push. Coordinator serializes integration; independent exact-head review and actual accepted-main CI mandatory. Reuse proven tooling per execution policy. Do not ask owner to approve routine subtask progression or each merge within the authorized feature; hold other product scopes. Publish only reviewed candidate accepted through TL13. Completion denominator is 14 tasks/42 criteria, not number of cards, support rate or user demand. Findings and owner feedback get persisted alongside spec and ledger.