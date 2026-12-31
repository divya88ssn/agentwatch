# Phase 3 — Expanded Capability Atlas engineering handoff

**Planning snapshot: December 30, 2026 (Eastern).** Proposed, not implemented. Accepted base `ef6bc9a263aea62852b2521ceaf79310f93970a1`; approved prior docs/Phase 2 baseline remains intact. This folder is the next Phase 3 implementation workstream.

- [Product vision](../../product/vision.md) and [Phase 3–7 roadmap](../../product/roadmap.md).
- [Feature specifications and P3 acceptance gates](../../product/phase3/README.md) (six independently testable features).
- [Prioritized task backlog](tasks.md): 22 coding/research/review/operational tasks and 66 criteria, exact dependencies, owner roles and permitted path scope.
- [CI and lane assignment contract](ci.md): per-feature validators/test commands, positive/negative cases, semantic review, browser QA, exact-head merge and publication governance.
- [Task ledger](task-status.json), [separate planning cycle baseline](tracking-baseline.json), [draft product requirement ledger](product-phase-status.json), [findings](findings.md).

Current status: 0/22 verified implementation tasks, 0/66 passed acceptance criteria, 0/6 P3 requirements verified. These state the new proposed scope only. Existing Phase 1/2 and source/use-case counts remain separate; the current CLI does not yet register this Phase 3 ledger because the earlier CLI intentionally required two existing streams and two product phases. C301 explicitly extends that contract in a reviewed implementation PR using a separate baseline. Until then, the draft ledger has canonical criteria and no completion claim.

**Dependency order:** tracking registration → taxonomy and scope/evidence/controls contracts → verified three-agent pilot → parallel Atlas UI, full roster research lanes and candidate refresh → integrated browser/source/CI verification → owner-approved publication. Existing weekly official-source audit remains in operation independently; Jan4/Jan11 actual gates not a reason to mark Phase 3 completed or to change schedules. No recurring use-case curation is activated.

After authorized implementation begins, create task-level PRs, update only scoped ledger/evidence, record findings in the repo and cross-review exact heads. Maintain a dated current implementation README as accepted state evolves; distinguish candidate from main publication and actual live evidence. No code, data or schedule changes are part of this planning submission.
