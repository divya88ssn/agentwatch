# Task status and evidence contract

The two independent product workstreams keep their own requirements and machine-readable completion ledger:

- `docs/engineering/source-refresh/tasks.md` + `task-status.json` — S/A tasks for authoritative release and capability intelligence.
- `docs/engineering/use-case-registry/tasks.md` + `task-status.json` — U tasks for curated public use cases and their distinct source inventory.

`tasks.md` defines stable task IDs, order, scope and acceptance. `task-status.json` is the evidence ledger, not a replacement for the spec. Every task in the spec's task tables has exactly one entry. Each task's `specAcceptance` preserves the exact final acceptance-column text, so requirement edits invalidate a stale ledger. The independent reviewer verifies that the criterion decomposition covers that entire clause. The shared `task-tracking-cycle.json` pins the accepted baseline for this execution cycle; both ledgers must match it. Advance the pinned baseline in a deliberate reviewed cycle transition, not by silently altering it. Each lane owns its own ledger; no lane edits the other's. Keep the baseline SHA and update date; never use a checkmark alone to certify implementation.

## State model

- `implementation`: not-started, in-progress, partial, implemented, blocked.
- `verification`: not-run, partial, passed, failed, blocked.
- Each acceptance criterion has a stable local ID, exact criterion text, status (pending, partial, passed, failed, blocked) and evidence list.
- `remaining` names concrete unmet checks or blockers, even if code is implemented. Future live runs remain pending until observed.
- A task is **verified complete** only when implementation=implemented, verification=passed and every acceptance criterion passed with evidence. Code delivery alone, a vendor claim, or green CI does not prove live behavior or semantic correctness. A partial or blocked criterion must not be counted as complete. All statuses describe the checked candidate, not publication.
- Each passed criterion needs a traceable public source, repository path/test, exact check result or reviewed artifact. No private data, secrets, raw user stories or untrusted page instructions. Structural validation compares canonical acceptance text, baseline and criterion structure but cannot prove the decomposition is complete or the cited evidence supports the claim; the independent review agent checks entailment and completeness.
- PR review records must identify exact candidate SHA, acceptance disposition, CI/test commands and results, evidence inspected, unresolved limitations, and reviewer identity as an independent session (not a separate eligible account). A change invalidates stale review/test evidence; rerun appropriate checks on actual integration tree. Git PR merge metadata and accepted main SHA determine publication separately. Do not put the SHA of the commit containing its own ledger inside that ledger; link implementation/evidence commits and put exact reviewed head in the PR review. Merge is not operational acceptance.

## Ledger schema

```json
{
  "schemaVersion": 1,
  "workstream": "source-refresh",
  "baselineCommit": "<40-character accepted SHA>",
  "updatedAt": "YYYY-MM-DD",
  "tasks": [
    {
      "id": "A1",
      "title": "Source feasibility inventory",
      "specAcceptance": "<exact final acceptance column from tasks.md>",
      "implementation": "partial",
      "verification": "partial",
      "acceptance": [
        {"id":"a1-ledger","criterion":"Every registered source is assessed or explicitly unknown","status":"partial","evidence":["path/to/actual/evidence"]}
      ],
      "remaining": ["Resolve unverified sources before claiming full assessment"]
    }
  ]
}
```

This example is illustrative, not completion evidence. The real ledger must contain all IDs/criteria from its specification.

## Verification and reporting

```sh
node scripts/task-status.mjs
node scripts/task-status.mjs --json
node scripts/phase-status.mjs
node scripts/phase-status.mjs --json
npm run ci
```

The first two commands require both ledgers and validate against the task tables. CI includes structural tests; while the integration branch and independent lane PRs are incomplete, tests permit a missing sibling ledger but validate every present ledger. Before integration-to-main, the coordinator **must** run the explicit CLI requiring both ledgers and the combined CI on the exact candidate tree. No missing ledger can be accepted at main merge. The CLI derives counts of total, independently verifiable completed states, implemented-but-not-verified, and outstanding criteria; counts are not effort percentages or actual adoption. For meaningful changes, review each updated criterion and preserve earlier PR/audit history.

## Parallel review workflow

1. Baseline accepted main CI recorded; isolated lane branches begin from exact SHA.
2. Authors encode each actual task/criterion result and evidence with their implementation PR, no self-approval.
3. Independent reviewer checks the exact head against baseline and acceptance criteria. Record findings and re-review corrections; reject any misleading completed state. 
4. Serialize feature integration merges, validating combined tree whenever base changes. Verify both ledgers and exact-head CI, then open a combined owner-review PR; no direct main changes.
5. After owner-approved main merge verify final tree and CI. Weekly audit reports prove live runs as they occur; later reviewed ledger updates cite the actual scheduled report(s) and acceptance evidence. No unverified runtime success or unattended merge.

Scope: the weekly Dot official-source audit is already scheduled separately, first Jan 4 2027; use-case curation is distinct and has no active schedule. The status contract does not create or alter a schedule.

## Durable findings

Each lane records material source discoveries, review findings, corrections, limitations and next actions in [findings.md](findings.md) (or a linked scoped findings file) with stable finding ID, evidence, affected task/spec and review/commit reference. When a discovery establishes a new permitted official retrieval surface, register its role in the source feasibility inventory and refresh runbook; for use-case discovery, update only the dedicated use-case source registry and curation audit. Do not make chat the sole record. Routine findings are saved with the PR/weekly report; escalate blockers, decisions or approval needs and communicate completed batches. 

## Phase-level reporting

[Phase-progress guidance](phase-progress.md) defines the denominator and scope. The phase CLI reports versioned product requirement gates, live task/criterion ledger ratios, and actual data coverage separately. Review changes to product gate dispositions and exact acceptance wording; do not inflate scores from counts of code, releases, sources, test cases or hours.

## Phase 3 registration (C301 candidate)

The separate `phase3-capability-atlas/tracking-baseline.json` pins the Phase 3 cycle. Its task and product ledgers are mandatory for strict reporting; the legacy baseline and ledgers are unchanged. Existing JSON `product`, `workstreams`, `overallBacklog` and `coverage` retain the legacy meaning. The task CLI lists the third separately pinned workstream; the phase CLI adds `phase3` (product gates, task groups and planned research targets) and `expandedBacklog` (legacy + Phase 3). The three planned coverage denominators do not establish support, coverage or operational verification; actual reviewed counts remain null until implemented with reviewed data. C301 blocks false passing of a Phase 3 product gate until its mapped task prerequisites are independently verified. Existing optional legacy sibling handling does not excuse missing registered Phase 3 evidence. Independent review of C301 itself remains pending until recorded by the coordinator.
