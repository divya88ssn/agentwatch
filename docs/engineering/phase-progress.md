# Implementation progress and exit gates

This dashboard is repository-native, not a subjective effort forecast. For a live report from the checked-out branch:

```sh
node scripts/phase-status.mjs
node scripts/phase-status.mjs --json
node scripts/task-status.mjs
npm run ci
```

## What the percentage means

- **Product phases 1 and 2:** count verified requirement rows from [Phase 1 requirements](../product/phase1.md) and [Phase 2 requirements](../product/phase2.md). [Product acceptance evidence](product-phase-status.json) pins the evidence snapshot and canonical acceptance wording. Requirements with partial/no verification count as zero. Review updates to this ledger against evidence; the script cannot prove semantics.
- **Current task backlog:** verified entire tasks divided by all tasks, plus separately counted passed acceptance criteria. Generated directly from both scoped ledgers. Source delivery S1–S7 and adapter priorities A1–A8 (P0, P1, P2) are distinct; use-case seed/browse U1–U5 and repeat coverage U6–U7 are distinct. Every task belongs to exactly one group. A partial/blocked criterion never counts as passed; a completed task must have passed all criteria.
- **Market evidence coverage:** actual catalog agent identity, dated release/announcement records, full/partial analysis of listed records, stable-release review, documented workflow-step evidence, and use-case coverage. These are not implementation completion, customer adoption, or independently tested agent performance.

## Accepted snapshot after PR #16 (December 30, 2026)

[Accepted main commit](https://github.com/divya88ssn/agentwatch/commit/ed9678bdc51206689687b41395381ce27b919db5); prior baseline 41 tests; combined and post-main 57/57 tests, all three validators, production build and strict ledger. Two independently reviewed lane PRs [#14](https://github.com/divya88ssn/agentwatch/pull/14) and [#15](https://github.com/divya88ssn/agentwatch/pull/15) merged serially before [#16](https://github.com/divya88ssn/agentwatch/pull/16) with owner approval. The following are snapshot counts, not automatically current after later commits; regenerate via CLI.

| Phase/workstream | Verified tasks/requirements | Passed criterion checks | Exit gate |
|---|---:|---:|---|
| Product Phase 1 — explorer and official source backbone | 5/7 (71.4%) | — | independent browser and actual weekly audit |
| Product Phase 2 — release intelligence, capability atlas and workflows | 7/8 (87.5%) | — | responsive interactive verification |
| Source delivery S1–S7 | 1/7 (14.3%) | 9/18 (50%) | real weekly audit and reviewed material evidence |
| Source P0: adapter feasibility/pilots | 1/2 (50%) | 7/9 (77.8%) | body/date/status fidelity, errors, access review |
| Source P1: normalization/expansion/ops | 0/3 (0%) | 7/11 (63.6%) | verified eligible sources, repeat diffs, actual scheduled runs |
| Source P2: extraction/evaluation/publication | 0/3 (0%) | 5/10 (50%) | source-grounded candidates, independent gold evaluation, approved material data PR |
| Use-case seed and browse U1–U5 | 3/5 (60%) | 3/6 (50%) | interaction and exact-head reviewer disposition; owner choice already recorded on #16 |
| Use-case research U6/U7 | 1/2 (50%) | 4/5 (80%) | repeat manual curation, explicit discovery gaps and exact evidence |
| **Two active backlog workstreams** | **6/22 (27.3%)** | **35/59 (59.3%)** | outstanding evidence gates, not simply more code |

The scope above uses original Phase 1 and Phase 2 product specs, not the much larger corpus-wide research target. [Phase 2 market-wide coverage results](../product/phase2-market-coverage-results.md) remain a representative baseline: 21/21 identities/current documented observations, 19/21 agents with dated history, 103/743 partially analyzed releases (13.9%), 0 fully analyzed, 86/463 genuinely released records reviewed at least partially (18.6%), 2/15 distinct workflow steps have documented or conditional evidence (13.3%); 22 use cases cover 20/21 agents (95.2%) at this snapshot. Historical enrichment (M3) and additional actual workflow-step evidence remain ongoing research, even after the Phase 2 UI/data contracts are delivered. No completeness target implies inventing releases or use cases where no evidence exists.

## Continuation policy

Continue independently actionable tasks in dependency order, preserving the separate official-source and use-case scope. Record discoveries in scoped findings/evidence and synchronize the relevant spec/registry/status ledger, not chat alone. Separate verification blocked by real future runs from actionable code/research. The first two scheduled official audits on Jan 4 and Jan 11, 2027 must actually happen; simulated or manual runs can verify tooling but not those scheduled acceptance gates. Owner publication approval is specific to a reviewed PR and exact head. No scheduler for use-case collection or unattended data publication is implied.

## Cycle 2 graphical and use-case gates (integration candidate)

After independent actual browser review of [PR #17 final head](https://github.com/divya88ssn/agentwatch/pull/17#issuecomment-8233650088), 320px overflow is fixed and all five viewport widths passed. P1-06 and P2-05 now have evidence; Phase 1 is **6/7 (85.7%)**, Phase 2 product implementation **8/8 (100%)**. The Phase 2 research corpus is still partial (see market coverage above); this 100% concerns the original bounded product requirements, not autonomous semantic extraction or market coverage. The repeat use-case collection has 25 cards across 20 agents, 52 sources and 21 recurring source surfaces across 21 agents; registry **6/7 (85.7%)** verified tasks and **11/12 (91.7%)** pass (one criterion was explicitly split into exact-head review and evidence-review/owner gates, no weaker acceptance). The current cycle owner-publication decision remains open; this feature integration is not yet main publication.

## Cycle 2 combined candidate — review ready (not main)

Independent [source lane review](https://github.com/divya88ssn/agentwatch/pull/18#issuecomment-8233772233) and [use-case lane review](https://github.com/divya88ssn/agentwatch/pull/17#issuecomment-8233650088) completed. Serial integration at `f24fcd61083837fc091563eaa059e96851caa9fd` passed 69/69 tests, all validators/build and strict phase/task CLI. The subsequent ledger-only review evidence credits the separate exact source-data review of [PR #19](https://github.com/divya88ssn/agentwatch/pull/19#issuecomment-8233726377); no historical fact is published by this engineering PR.

| Workstream phase | Verified tasks | Passed criteria |
|---|---:|---:|
| Source delivery S1–S7 | 1/7 (14.3%) | 13/20 (65.0%) |
| Source P0 feasibility and pilots | 1/2 (50.0%) | 9/11 (81.8%) |
| Source P1 normalization, expansion and operations | 0/3 (0%) | 9/13 (69.2%) |
| Source P2 extraction, evaluation and publication | 0/3 (0%) | 10/14 (71.4%) |
| **Source refresh total** | **2/15 (13.3%)** | **41/58 (70.7%)** |
| Registry seed and browse U1–U5 | 4/5 (80.0%) | 6/7 (85.7%) |
| Registry coverage and repeat collection U6–U7 | 2/2 (100%) | 5/5 (100%) |
| **Registry total** | **6/7 (85.7%)** | **11/12 (91.7%)** |
| **Combined** | **8/22 (36.4%)** | **52/70 (74.3%)** |

Criterion denominator grew from 59 to 70 because granular separately verifiable checks were added for body pilots, independent holdout, source access, review and data-only PR; the canonical spec clauses remain intact. The task denominator is unchanged. A correct bounded negative test or actual review may pass a criterion while the whole task remains partial due to future execution, quality, or owner gate.

The reviewed, bounded cycle 2 implementation batch is exhausted; remaining generalized extraction improvement requires a new approach and fresh evaluation. Remaining work is real scheduled Jan 4 and Jan 11 audits, owner-reviewed engineering and historical data publication, verified recurring source access/auxiliary scope and improved generalized extraction with **fresh** independent evaluation (not tuning on the existing failed holdout). Use the separate source feasibility registry and live weekly report to address manual/unknown sources incrementally; no assumption all 45 research URLs support automated feeds. Continue source-grounded analyst/Dot candidate preparation for the weekly audit while autonomous extraction remains blocked. Product Phase 2 does not imply full historical or workflow intelligence; future official-source research and stable-release backfill remain explicit.

## Cycle 2 accepted publication and Cycle 3 development baseline

Both [engineering PR #20](https://github.com/divya88ssn/agentwatch/pull/20#issuecomment-8234214608) and [data-only PR #19](https://github.com/divya88ssn/agentwatch/pull/19#issuecomment-8234226663) were owner-approved, independently checked against the current accepted base, serialized and merged. Current accepted base `9ecfd22f0da4596d50fc9bc019097dd473477c6e` passed 69/69 tests and all validators/build/strict phase and task gates. U5 now has actual approved publication evidence; S6/A8 demonstrated the independent reviewed historical data-only publication gate (not a scheduled weekly run). After owner gate reconciliation, registry 7/7 verified tasks and 12/12 criteria; source 4/15 verified tasks and 43/58 criteria; overall 11/22 tasks and 55/70 criteria. Product Phase 1 remains 6/7; Phase 2 bounded product acceptance remains 8/8. Regenerate current percentages after subsequent implementation rather than using this historical subsection as live state.

Accepted corpus: 744 listed dates/releases, 104 partial analysis records, 0 fully analyzed, 264 changes, 354 mappings, 87/464 genuinely released entries reviewed at least partially, 2/15 workflow steps with any documented/conditional evidence. Case registry: 25 records across 20 agents, 52 discovery records including 21 recurring surfaces. No inference of adoption or exhaustively reviewed history. The new [development audit rehearsal](source-refresh/rehearsals/2026-12-30-rehearsal.md) proves report tooling can distinguish partial, failed and skipped sources and deterministic repeated output, not actual weekly execution. Source adapter verification and independent extraction improvement proceed immediately; weekly verification requires the real Jan 4 and Jan 11 runs.

## Cycle 3 reviewed implementation candidate (immediate continuation)

The independently reviewed implementation and evidence lanes are serially integrated; original product acceptance remains Phase 1 **6/7 (85.7%)**, Phase 2 **8/8 (100% bounded product requirements)**. U5 publication evidence from approved #20 makes registry **7/7 and 12/12 (100%)**. A3 is proven by actual historical accepted status correction and reusable pending correction tooling. A2/A4 are verified bounded scoped retrieval/adapters, not recurring enrollment. A6/A7 are complete for the source-grounded **independently reviewed analyst** candidate/evaluation contract, not autonomous rule extraction: both original rule fails and first analyst fail remain recorded, second fresh bounded sample passes the explicit zero-material-error threshold.

Run the CLI for exact live numbers; the cycle 3 reviewed candidate ledger has:

| Phase | Verified tasks | Passed acceptance criteria |
|---|---:|---:|
| Source delivery S1–S7 | 2/7 (28.6%) | 14/20 (70.0%) |
| Source priority P0 feasibility/pilots | 2/2 (100%) | 11/11 (100%) |
| Source priority P1 normalization/expansion/operations | 2/3 (66.7%) | 11/13 (84.6%) |
| Source priority P2 extraction/evaluation/publication | 3/3 (100%) | 15/15 (100%) |
| **Source refresh total** | **9/15 (60.0%)** | **51/59 (86.4%)** |
| **Registry** | **7/7 (100%)** | **12/12 (100%)** |
| **Combined** | **16/22 (72.7%)** | **63/71 (88.7%)** |

A7 criterion count increased by one to explicitly verify the fresh bounded analyst holdout. The original autonomous quality failure is preserved as a failed outcome and the evaluation's correct block is verified; canonical evaluation requirement remains intact. No inflation from rule-model failure, partial coverage or synthetic actual runs. The six remaining source tasks (S2/S3/S4/S5/S7/A5) retain actual full weekly scoped retrieval, comparison, preparation and report/operational proof. Real Jan 4 and Jan 11 executions are calendar-dependent, not paused development. The engineering candidate and separate #23 current stable release data candidate remain owner-publication decisions. Proposed scoped auxiliary retrieval adoption within the existing weekly trigger requires separate owner choice.

Current accepted main before this cycle remains 744 release entries, 104 partial analyses, 264 changes,354 mappings and 25 use-case records; #23 proposes 746/106/268/358 and no registry change. The 17/51 scoped collector/pilot IDs do not imply full semantic coverage or 17 active recurring sources; user-approved scope and per-run evidence still govern. No unattended write to main.

## Phase 3 independent registration (C301 candidate)

The revised agent-first Phase 3 tracking register is separate: 22 tasks, 66 criteria, six product requirements, and its own planning baseline. The earlier 22-task legacy aggregate and Phase 1/2 statuses remain unchanged. The new expanded aggregate counts both workstreams and Phase 3 (44 tasks, 137 criteria at registration). Canonical 378, granular 504 and control ≥147 are separate planned research targets, not proof of coverage. This registration does not compute actual reviewed Phase 3 coverage or certify any claim. See the scoped candidate evidence and final exact-head review before counting C301 verified.
