# Quarter-first comparative correction — implementation backlog
Accepted main baseline `48f5e6b87da161edd1b0719163def004c7f38154` (PR #89). User correction: time is dominant, not agent-first; change only comparative tab; save each iteration and merge eligible PR without repeated approval.

| ID | Layer | Implementation and acceptance | Estimate |
|---|---|---|---|
| QF01 | Scope | Commit owner correction, this backlog, and task status before code | 1 min |
| QF02 | Projection | Build lane → quarter → canonical theme → agent → release → change/capability from existing joins; unique exact associations; six groups always; gap and coverage states; reconcile all records | 2–3 min |
| QF03 | UI | Preserve individual tab and controls; replace comparative agent cards with latest-first quarterly sections per lane, six colored groups with agent/release/change/capability and official link; compact desktop columns and responsive mobile; no extra filters | 3–4 min |
| QF04 | QA | Exact all-lane/quarter/group/agent/release/mapping reconciliation, explicit missing history and inferred statuses, actual SSR and full CI/build, other data/routes unchanged; record unrun live checks | 2–3 min |
| QF05 | Delivery | One scoped PR, each iteration committed, exact-head proof, merge to main under standing authorization, actual-main CI and full test log recorded in PR conversation | 2–3 min |

Target 10–14 minutes. No new backend or source research.
