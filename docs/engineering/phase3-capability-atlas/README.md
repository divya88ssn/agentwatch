# Phase 3 — Expanded Capability Atlas: current implementation

**Dated December 31, 2026, 11:35 AM Eastern (16:35 UTC).** Phase 3 implementation and reviewed initial corpus published on main in [PR #55](https://github.com/divya88ssn/agentwatch/pull/55), commit `a82d3224ff79bde3109429e7f77aba4ad84a144c`, tree `7a58330fac11634b1dcf5269f09c4190dac398f4`. Original planning baseline `426686c896e5b6d981ce6468af70f145d544bcda` remains intact. The acceptance reconciliation records 22/22 tasks, 66/66 criteria and 6/6 product requirements verified (100% each) against that actual implementation. The acceptance document is a separate docs-only change; its final publication requires independent exact-head review and merge.

## What is implemented

- **Agent-first Atlas**: 21 agents, each with all 18 original canonical capabilities under six existing themes. Within a profile, group by implementation path: native, configurable, integration-dependent, custom-build required, explicitly unsupported, or unverified. Distinct capability counts within each mode are nonexclusive; overlap is labeled. No inheritance from taxonomy crosswalks, granular records or controls.
- **Companion views**: 12 domains and 56 granular leaves plus a separate model/provider facet; compare any selected subset of 1–21 agents side by side. Filters and exact drilldown distinguish implementation mode, scoped evidence, lifecycle, deployment/plan limitations, and source/check dates; historical release/mapping links are context, not fresh evidence. Existing routes and Workflow Explorer/Use-case Registry preserved.
- **Controllability**: seven exact control probes and scoped actions, inspection versus editing or exporting, permissions, prerequisites and limitations. No invented readiness, quality or portability scores. Optional 7/30/90-day age display with fixed UTC snapshot; default no cutoff. Older evidence remains in history with stale/unverified qualification, not unsupported.
- **Data and refresh**: source-linked reviewed pilot and category-specific research matrices, deterministic integration, explicit unknown/conflict/negative handling, candidate-only refresh and real bounded Dots source rehearsal. No automatic promotion, new source schedule, deployment or Phase 4 implementation.

## Evidence coverage vs delivery

| Axis | Reviewed dispositions / frozen scope | Material scoped cells | Documented / partial / no qualifying |
|---|---:|---:|---:|
| Canonical profile | 378/378 | 166 | 111 / 262 / 5 |
| Granular baseline (24 leaves per agent, bounded subset of 56) | 504/504 | 116 | 67 / 420 / 17 |
| Control probes | 147/147 | 35 | 21 / 121 / 5 |

317 documentary scoped positives (94 direct, 223 conditional); 256 released-labeled, 42 beta-preview, 19 lifecycle unknown. Zero documented negative or runtime-tested assertions. Across the three separately labeled axes, dispositions include 199 documented, 803 partial and 27 no qualifying; do not sum axes to infer available capabilities. Reviewed coverage is not feature availability, runtime validation, adoption, platform quality or completeness of all 56 leaves. Unknown evidence is not an unsupported claim; qualification can vary by path and context.

Canonical nonexclusive mode-memberships across agent/theme under C308 qualification: released native 31; conditional native/configurable/integration-dependent 34/41/35; preview native/configurable/integration-dependent 18/4/3; unknown 267. Remaining modes/buckets zero in this corpus; not proof of absence. See [C318 evidence](c318-verification.md).

## QA and operational boundary

- Actual main verification: 191/191 automated tests, all six validators and TypeScript/Vite build; deterministic matrix check, combined partition, strict task/phase checks and clean diff passed. [Exact publication evidence](c322-verification.md).
- Independent graphical reproduction: 140/140 actual integrated checks across 320/375/768/1024/1440 widths (105 profile combinations, 35 other scenarios), 1/1 controlled actual-corpus age detail and 5/5 isolated synthetic conflict tests; screenshots and exact assertions in [C321 QA](c321-verification.md). These are app UI checks, not vendor runtime tests.
- [C320 bounded rehearsal](c320-verification.md): actual official Dots check returned no material change; synthetic partial/failure/recovery fixture replay retained last-good data, original dates and last-success. Not an actual unattended run, nor a second network check.
- Existing Monday official-source audit remains separate; actual Jan 4/Jan 11 run gates outstanding. Source refresh 9/15 tasks and 51/59 criteria; use-case workstream 7/7 and 12/12. Phase 1 remains 6/7 product gates; Phase 2 8/8. No change to these ledgers, official source registry (51), use-case records/sources, scheduling, or deployment. Use-case collection remains separately curated.

## Durable references

- [Product vision](../../product/vision.md), [Phase 3–7 roadmap](../../product/roadmap.md), and [feature specs / six P3 gates](../../product/phase3/README.md).
- [Prioritized backlog](tasks.md), [CI and lane contract](ci.md) (original proposed/pending wording in the planning contracts is historical; the dated implementation and ledgers govern current status), [task ledger](task-status.json), [pinned separate planning baseline](tracking-baseline.json), [product requirements ledger](product-phase-status.json), [findings](findings.md).
- [C322 owner acceptance and exact implementation commit](c322-verification.md). Run `node scripts/task-status.mjs` and `node scripts/phase-status.mjs` for current evidence-based completion and separate workstream statuses.
