# TL06 — Landscape semantic lane A candidate
**Candidate only; authored January 1, 2027 UTC (December 31 Eastern). Independent review pending.**
Source-of-truth baseline: `870e5ecefdda5b451d3e8ac2b75a31aecdfaa070`; local contract/pilot commit `b5778787adabd64248f9fb8810f9d7df80f1f32e`; accepted composed fingerprint verified `46daf63209f7ad8aab4f1dfcbfeb1023ec40be37c9c6fd1a0a1d50002a26642a`.

## Inventory reconciliation
Ran `node /workspace/shared/landscape-lane-a/inventory.mjs` against the actual frozen catalog, taxonomy v2, base assessments/coverage and accepted expansion. It transpiles the existing pure TS selector as done by the repository tests; no network, new source, or code/data change to the repo. For each of 21 agents × four domains, inspected every unique granular leaf’s coverage, material records and actual current scoped path projection. Each eligible path must match exact modeDetail.recordIds, have recorded freshness, documented/conditional/preview status, permitted applicability (not-filtered or matched), positive released/preview claim. Material count follows the prior audit (historical documentary-positive or negative record); released/preview count is a narrower historical material count; eligible path count applies selector freshness, status and applicability, not a new source check. All counts below are distinct cells, not path counts or support scores.

| Domain | Agent-domain rows | Reviewed leaves / total | Material cells | Documentary released or preview | Current qualifying cells | Agent-domain rows with no qualifying current path |
|---|---:|---:|---:|---:|---:|---:|
| Knowledge management | 21 | 126/126 | 33 | 32 | 32 | 9 |
| Memory | 21 | 105/105 | 37 | 37 | 37 | 6 |
| Reasoning | 21 | 84/84 | 16 | 16 | 16 | 10 |
| Learning | 21 | 84/84 | 26 | 26 | 26 | 10 |
| **Total** | **84** | **399/399** | **112** | **111** | **111** | **35** |

Coverage dispositions: 83 documented, 256 partial, 60 checked-no-qualifying-evidence. These are not availability ratings. 287/399 have no material record; 288/399 have no qualifying current released/preview record. One material-only cell, Personal Computer/source-citations, has planned record `cee-high-perplexity-source-citations` (March Finance traceability planned for Computer, no qualification as released). Excluded from current narrative claims. No managed eligible episodic-memory path, no emerging eligible task-planning path, no self-hosted eligible decision-rules path in this reviewed inventory. These are evidence gaps only; no absence or unsupported claims.

## Candidate editorial output
Eight bounded-synthesis cards, 24 individually named examples, 27 exact existing granular assessment record references. All review metadata pending (no author self-approval).
- Knowledge: `knowledge-use-existing-business-information`, `knowledge-trace-the-origin` — different contexts for retrieved information and distinct attribution mechanisms.
- Memory: `memory-reuse-facts-and-preferences`, `memory-revisit-a-specific-previous-decision` — distinguish reusable facts/preferences from retained specific events or conversations.
- Reasoning: `reasoning-see-a-plan-or-assign-a-job`, `reasoning-define-decision-boundaries` — visible plans vs plan-only mode vs assigned jobs, and bounded action/time-offer/credential rules.
- Learning: `learning-save-and-reuse-a-procedure`, `learning-retain-corrections-to-a-task` — distinguish creating/loading reusable skill artifacts from feedback-based refinement and narrow correction memory.

The cards articulate functionally possible behavior, not actual user outcomes, category-wide attributes, guaranteed performance or comparable implementation cost. All named examples retain exact scope/mode/lifecycle/source links in underlying accepted records and material restrictions in their narrative. Preview is explicit for Gemini Task planning and Nod learned-skill refinement. The evidence gap notes are bounded by the precise assessed leaf, not full product coverage. Authoring/reuse combinations describe individually documented mechanisms and conditions, not a demonstrated end-to-end or portable workflow.

## Artifacts
- `packet.json` (lane A, candidate; SHA-256 `51f28737105cb58ca815c0913037c500746fdfe1adf5acd91fa61b579a3f46b9` before any independent corrections): findings and all 84 agent-domain dispositions, including explicit per-leaf gaps. Schema follows shared contract.
- `coverage.json`: 84 rows; `leaf-audit.json`: 399 unique granular cells; `eligible-records.json`: material currently eligible source-backed records for review; `eligible-summary.txt`: compact listing.
- `inventory.mjs`, `curate.py`: reproducible extraction and authored packet generation.
- No remote writes or changes to accepted data, sources, schedules, prior ledgers. TL06 remains pending until pilot prerequisite and independent review are verified. Coordinator may integrate only accepted findings after recording exact reviewer disposition.

## Lane B independent review corrections
Original candidate SHA-256 `51f28737105cb58ca815c0913037c500746fdfe1adf5acd91fa61b579a3f46b9` held for wording; author applied requested changes only:
- Town: saved conferencing preference applied on a later scheduling request, not necessarily the immediate next request.
- Hermes: retained facts/preferences are injected into the session prompt at session start.
- Reasoning planning card: heading distinguishes a visible plan from an ongoing assignment.
- Grok Bot: specific private-library reuse example can load saved skills when its computer is unavailable.

Amended `packet.json` SHA-256 `c2a40c8344eeaff884bf0501c5b9c4e91b91422874839c74feaa82a254f0e06c`; coverage and all exact references unchanged. Lane B re-review requested; author metadata stays pending.
