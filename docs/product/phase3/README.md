# Phase 3 — Expanded Capability Atlas and behavioral optimization lens

**Status: proposed; specifications only.** Owner requested this roadmap and backlog on December 30, 2026. Baseline: accepted main [ef6bc9a](https://github.com/divya88ssn/agentwatch/commit/ef6bc9a263aea62852b2521ceaf79310f93970a1). The Phase 2 app and existing official-source and use-case workstreams remain intact.

## Outcome and scope

Help a researcher compare the **21 personal autonomous agents** across horizontal technical capabilities, establish what is supported in which conditions, and inspect the documented control surfaces needed to optimize or port agent expertise. Provide a traceable comparison, not a score for "best agent" or a claim of autonomous optimization. The product vision and next phases are in [the roadmap](../roadmap.md).

The Phase 3 feature contracts below are normative once approved; future phases 4–7 are not in the coding scope. Existing official release history, use-case evidence, use-case source curation and weekly audit schedule are preserved. Static React/TypeScript over reviewed, versioned JSON; no backend service, runtime credentials, agent execution, private data, new crawler/schedule/automatic publication or provider integration.

| Feature / requirement | User outcome | Specification | Acceptance evidence |
|---|---|---|---|
| P3-01 | Compare a common vocabulary rather than incompatible marketing terms | [F3-01 Taxonomy and history](taxonomy.md) | All 12 domains, explicit model/provider facet, stable 18 legacy IDs and reviewed crosswalk; no inherited positive child evidence; old mappings/routes/workflows unchanged. |
| P3-02 | Understand scoped capability status and its original evidence | [F3-02 Assessment and provenance](assessment.md) | Validated orthogonal implementation mode, scope, evidence and lifecycle; deterministic conflict/negative/stale/unknown handling; source-level links; no unsupported claims from absence or patch-only records. |
| P3-03 | Browse and compare agents and capability domains | [F3-03 Expanded Atlas](atlas-ui.md) | Filter/deep-link drilldown, explicit coverage and unknown states, original sources and legacy routes; responsive accessible interaction and truthful comparison. |
| P3-04 | Evaluate what can be inspected, configured, tested, governed or transferred | [F3-04 Controllability lens](controllability.md) | Source-linked lens over the same canonical dimensions, with narrowly scoped control paths, limitations, permissions and no invented portability, quality, or readiness score. |
| P3-05 | Compare a bounded researched baseline across all 21 agents | [F3-05 Market evidence](market-evidence.md) | Three-agent pilot independently reviewed; frozen baseline matrix across 8 managed, 6 OSS, 7 emerging; per-cell/source outcome, review provenance and explicit unknown/unreviewed; no manufactured quotas. |
| P3-06 | Trust that updates and engineering completion are reviewed, not silent | [F3-06 Refresh and publication](refresh-governance.md) | Deterministic candidate-only review pipeline, real dry run and repeat/failure safeguards; independent exact-head CI, semantic and browser QA, owner-approved publication and separate ledger status. |

## Delivery order

F3-01 and F3-02 contracts plus F3-04 control rubric before research and UI. Pilot F3-05 (Hermes/OpenClaw/Dots). Once reviewed, three research lanes and UI lanes may proceed in parallel from the accepted shared contract. F3-06 tracking registration first; candidate workflow after schema + pilot; final exact integrated checks and independently reviewed publication. See [22-task prioritized backlog](../../engineering/phase3-capability-atlas/tasks.md) and [CI requirements and lanes](../../engineering/phase3-capability-atlas/ci.md).

Product metrics: a researcher can select agents, find a scoped documented capability/control path, inspect the exact evidence and distinguish uncertainty from absence. Record task completion/time to source and correctness in later dogfooding, not claims of measured value today. Compare against documented requirements; no user-generated workspace or ranking in Phase 3.
