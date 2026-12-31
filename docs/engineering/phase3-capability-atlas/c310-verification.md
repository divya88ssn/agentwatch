# C310 — pilot canonical integration (author candidate)

Exact feature base `724e96805f737485af16a37d38fb08bee7191dfe`, tree `b25a2bbc5b6905998e254e0031dc07ac987d2709`. The three candidate-only PRs are already integrated on the feature branch, with independent [combined packet review PASS](https://github.com/divya88ssn/agentwatch/pull/39#issuecomment-8257239363). C310 canonical integration is a **separate author-partial candidate**, pending independent exact-head review and feature integration. No owner publication.

## Evidence reviewed and exact copies

| Agent | Packet | Candidate PR | Exact reviewed semantic head | Independent disposition | Material records | Cell states |
|---|---|---|---|---|---:|---|
| ChatGPT dots | [packet](../../../data/backfill/phase3/pilot/dots.json), [log](pilot/dots.md) | [#38](https://github.com/divya88ssn/agentwatch/pull/38) | d6ed42837f803cfe93a341a4544ece24d4300510 | [review](https://github.com/divya88ssn/agentwatch/pull/38#issuecomment-8257108667) | 22 | 22 documented, 27 checked-no-qualifying-evidence |
| OpenClaw | [packet](../../../data/backfill/phase3/pilot/openclaw.json), [log](pilot/openclaw.md) | [#40](https://github.com/divya88ssn/agentwatch/pull/40) | c9b7cf15c46cb6408c9f29ec70fcd8726a4b8b30 | [review](https://github.com/divya88ssn/agentwatch/pull/40#issuecomment-8257165558) | 23 | 23 documented, 26 partial |
| Hermes | [packet](../../../data/backfill/phase3/pilot/hermes.json), [log](pilot/hermes.md) | [#39](https://github.com/divya88ssn/agentwatch/pull/39) | 5ab91f10eae70d5468b02fa3ab8c836c9165469a | [review](https://github.com/divya88ssn/agentwatch/pull/39#issuecomment-8257174438) | 42 | 49 partial |

No claim, scope, locator, lifecycle, mode, limitation, source date, evidence reference, reviewer binding, source-check result/time, access outcome, or last-success field is changed from the reviewed packets. The original 1,029 coverage cells remain in exact frozen order. Only the 147 exact pilot target tuples are replaced, once per key `(agentId,targetKind,targetId,controlProbeId,controlAction)`; assessment records copied in frozen coverage-cell order, respecting original assessmentIds. 87 IDs are unique and link to their exact typed cell. Other 882 cells have identical normalized JSON SHA-256 `415db80eb51d66635c0ba140f02a5d29744aa6a037c483ca98f55ea75bf1e04a` before and after; no change to global reviewed manifest or planned denominators. Original assessment envelope was empty. All other existing data, pilot packets, official source scope, release lineage, historical evidence, source refresh and use-case ledgers are untouched.

## Coverage disposition (not support prevalence)

| Axis | Frozen roster denominator | Pilot attempted / assigned | Current material cells | Documented | Partial | Checked, no qualifying evidence | Remaining outside pilot / not attempted |
|---|---:|---:|---:|---:|---:|---:|---:|
| Canonical | 378 | 54/54 | 39 | 23 | 26 | 5 | 324 |
| Granular | 504 | 72/72 | 35 | 16 | 39 | 17 | 432 |
| Control | 147 | 21/21 | 13 | 6 | 10 | 5 | 126 |
| Total | 1,029 | 147/147 | 87 | 45 | 75 | 27 | 882 |

All 87 assertions are scoped documentary positives; zero negative, tested, or unsupported claims. Material can occur in a partially checked cell where precise documentary evidence was accepted but broader checks remain incomplete; **75 partial is not 75 complete**, and no new last-success is claimed for partial checks. 27 completed checks with no qualifying evidence are unknown, not unsupported. The 882 outside-pilot cells are explicitly not attempted, not negative. These are research dispositions, not measurements of adoption, reliability, or actual runtime operation. No source expansion, recurring schedule, runtime testing, or market-wide coverage claimed.

## Author gates

- Deterministic key-set checks: 49 exact frozen cells per packet, 147 unique pilot keys, all 87 exact record IDs referenced once, 882 byte-equivalent normalized untouched cells, initial full coverage order and manifest retained.
- Full and 147-cell pilot scope validation, including previous canonical coverage comparison for chronology and last-success retention. C305/C308 assessment and exact control validation included in C309 validation.
- All prior C301–C309 task records retained, C310 implemented/partial (all criteria partial; no completion credit); product phase gate ledger unchanged. C311+ remain untouched.
- Full CI (six validators, 154 tests and production build), strict task and phase status and diff check are required before draft PR; final exact head and command results recorded in PR description.
- Fresh independent reviewer must compare exact reviewed packet bytes/JSON, canonical integrated copies, prior coverage and historic data, counts and CI before C310 is reconciled. No main merge, deployment, schedules or owner publication authorized.

## Independent acceptance reconciliation

Independent exact-head PASS for author candidate `8dd89488c3f709c593ce0416c5b71f27e8fb98ee`, tree `31947048b2d59454b7338c594075f0226d538c58`: [review disposition](https://github.com/divya88ssn/agentwatch/pull/41#issuecomment-8257320454). C310 alone reconciled to implemented/passed, 3/3 criteria. Accepted canonical assessment and coverage files, frozen manifest/order, source packets and prior data are unchanged byte-for-byte. Evidence remains 147 attempted cells, 87 scoped positives (39 canonical, 35 granular, 13 control), 45 documented/75 partial/27 checked-no-qualifying-evidence, 882 unchanged not-attempted. No additional research, product gate credit, C311+ task credit, or publication. Exact reconciliation-tree CI and strict task/phase status rerun; feature merge requires final exact reconciliation review.
