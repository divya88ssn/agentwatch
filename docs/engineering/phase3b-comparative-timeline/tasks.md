# Comparative Timeline — implementation-ready backlog
Baseline main: 392cd48cbda6f55193613f006762349b8665f49b (PR #88).
Owner direction: spec and backlog saved before implementation; commit each implementation iteration; tight UI-only scope. Existing evidence and individual timeline preserved.

| Task | Layer | Deliverable / acceptance | Estimate |
|---|---|---|---|
| CT01 | Scope | Commit product spec + status ledger before code; exact baseline, six canonical groups, all 21 agents in three lanes; no expansion | 1–2 min |
| CT02 | View projection | Derive one row per year/quarter for each named agent via existing validated joins; quarters newest-first, represent gaps honestly, six distinct-change group counts; no data writes | 2–3 min |
| CT03 | UI | Two accessible tabs; old Individual Timeline persists; Comparative Timeline presents managed 8, self-hosted 6, emerging 7 side by side; compact six-count quarter rows, responsive stacking; explicit missing history and coverage | 3–5 min |
| CT04 | QA | Exact all-agent/all-quarter aggregate reconciliation, direct/inferred scope, no false zeros, actual React render including both views, all validators/full CI/build; visual/keyboard checks where runtime permits; record limitations accurately | 2–3 min |
| CT05 | Delivery | Scope-only PR, exact tree/base proof, record task results and publication status; merge when owner authorizes, actual-main CI | 2–3 min |

Total target: 10–16 min, no new research. Every completed iteration recorded in the feature branch. Prior phase task ledgers unchanged. Cloud browser was unavailable for the immediately preceding PR; live review remains separate from SSR if unavailable.
