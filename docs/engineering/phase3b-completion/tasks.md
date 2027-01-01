# Phase 3B.2–3 completion — integration backlog

Owner direction (Dec 31, 2026, 11:36–11:37 PM Eastern): implement the other two of the three shortlisted Phase 3B features, merge to main when independently verified, no interim approvals or notifications. Owner will inspect the actual UI in the morning and give corrections. Keep the scope tight and stop execution within two hours of the request (Jan 1, 2027, 1:37 AM Eastern). This is explicit publication authorization for this scoped implementation, not an authorization for automatic future source publication or Phase 4. Landscape was already accepted and verified. Baseline main: `15909636d4f954f647f4c9d6f75ed5474c0fdfc7`.

Two separate feature lanes work in parallel; the coordinator owns shared navigation, CI, and merge. Each lane first commits detailed data/domain/UI tasks, exact acceptance and CI. Both are independently reviewed before the consolidated PR. Do not touch previously accepted authorities, source collection/schedules, prior ledgers, existing sidebar or routes; do not add new research, database, model calls, market registry or runtime evaluation.

| ID | Task | Layers | Acceptance criteria |
|---|---|---|---|
| B301 | Freeze baseline and authorize execution | governance/data | Exact main SHA and actual baseline CI; preserve data inventory checksums and prior status outputs; document explicit owner scope and deadline |
| B302 | Integrate both distinct views | UI/domain | Seven navigation entries, strict exact competitive/evolution routes with stable hash navigation and safe fallback; exact evidence links and prior views preserved; consistent styling, scoped sidebar guidance and linked next/previous research steps |
| B303 | Enforce feature gates | CI | Both dedicated offline feature validators/tests and existing full CI pass, app-safe stale narrative behavior; reject invalid provenance and stale reviewed claims; verify scope/authority and existing status outputs |
| B304 | Independent exact integrated QA | UI/semantic/CI | Independent reviewers verify both features against actual data, wording, limitations and acceptance; real Chromium desktop/tablet/mobile checks, selection and evidence interactions, prior sidebar unchanged; no blocking findings or regressions |
| B305 | Authorized publication and task closure | merge/tracking | Reviewed exact tree and base published through PR (no direct main push); actual accepted main CI and route/asset proof; dated feature README, criterion-level evidence and clear scope limits, report both together only on completion |

Task ledgers for individual features are kept separately. A clean candidate does not count as publication. If the deadline arrives with unresolved blockers, stop rather than relax tests or invent status; immediately record exactly what was completed and remaining in repository. No new phase is authorized.
