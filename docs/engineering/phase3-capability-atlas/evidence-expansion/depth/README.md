# CEE-05/06 depth candidate — source research, independent review, and integration

December 31, 2026, Eastern. **Candidate-only; not published or consumed by the app.** Actual accepted base `028413a6c2f631fb7e5ffd3ad2c79bca048a8a32`. Pilot acceptance and owner E4 start are [recorded in PR72](https://github.com/divya88ssn/agentwatch/pull/72#issuecomment-8266546380). The 425-cell depth cohort is fixed; no new source identity, later breadth, or scheduler scope is authorized here.

## Results

| Category | Planned/attempted/accessed/reviewed | Documented | Partial | Checked no qualifying | New material cells | New paths | Prior material unchanged | Blocked |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| managed | 149/149/149/149 | 15 | 122 | 12 | 38 | 38 | 0 | 0 |
| self-hosted | 112/112/112/112 | 37 | 75 | 0 | 21 | 22 | 16 | 0 |
| emerging | 164/164/164/164 | 36 | 86 | 42 | 6 | 6 | 30 | 0 |
| **Total** | **425/425/425/425** | **88** | **283** | **54** | **65** | **66** | **46** | **0** |

37 native, 13 configurable, 15 integration-dependent, 1 custom-build-required paths; 55 released and 11 preview. All 66 positive assertions remain scoped and documentary. 23 new managed material cells are partial because broader evidence remains unresolved. 314 of 425 cells still have no material scoped assertion (425 minus 65 new and 46 prior material); 337 outcomes remain partial or checked-no-qualifying, including those 23 material-with-unresolved cells. No explicit unsupported claim, no runtime test, no positive quota.

## All 21 tracked agents

| Agent | Attempted/accessed/reviewed | Documented | Partial | Checked no qualifying | New material cells | New paths |
|---|---:|---:|---:|---:|---:|---:|
| dots | 13/13/13 | 0 | 13 | 0 | 2 | 2 |
| duet | 18/18/18 | 0 | 18 | 0 | 2 | 2 |
| grok-bot | 18/18/18 | 6 | 12 | 0 | 6 | 6 |
| manus-cue | 21/21/21 | 9 | 0 | 12 | 9 | 9 |
| muse | 19/19/19 | 0 | 19 | 0 | 2 | 2 |
| perplexity | 22/22/22 | 0 | 22 | 0 | 12 | 12 |
| siri | 22/22/22 | 0 | 22 | 0 | 0 | 0 |
| spark | 16/16/16 | 0 | 16 | 0 | 5 | 5 |
| hermes | 20/20/20 | 19 | 1 | 0 | 3 | 4 |
| khoj | 20/20/20 | 0 | 20 | 0 | 0 | 0 |
| nanoclaw | 20/20/20 | 5 | 15 | 0 | 5 | 5 |
| nod | 15/15/15 | 3 | 12 | 0 | 3 | 3 |
| open-interpreter | 22/22/22 | 0 | 22 | 0 | 0 | 0 |
| openclaw | 15/15/15 | 10 | 5 | 0 | 10 | 10 |
| alien | 24/24/24 | 4 | 11 | 9 | 0 | 0 |
| fo | 24/24/24 | 0 | 18 | 6 | 0 | 0 |
| instinct | 24/24/24 | 0 | 12 | 12 | 0 | 0 |
| lindy | 24/24/24 | 14 | 9 | 1 | 2 | 2 |
| poke | 20/20/20 | 4 | 13 | 3 | 0 | 0 |
| tomo | 24/24/24 | 1 | 12 | 11 | 0 | 0 |
| town | 24/24/24 | 13 | 11 | 0 | 4 | 4 |

## Source and review records

51 canonical source identities inspected across 21 agents, plus approved descendants and seven exact frozen release lineages where applicable; 1,135 per-cell source check entries (591 managed,236 self-hosted,308 emerging), not equivalent to distinct page requests or additional cells. OSS logged 78 requests: 75 successful, 3 failed, retained as access failures, not classified as unsupported or blocked cells; managed actual original content verified on 31 unique URLs after three initial rewritten-only page responses were re-read; emerging 13 actual HTTP 200 retrievals. No unauthorized added source identity. For each lane, source author and independent reviewer distinct; review receipts bind packet fingerprints, with reviewed head/tree recorded only after actual integrated independent PR review.

- [Managed findings](findings/managed.md), [source access](findings/managed-access.json), [independent review](reviews/managed-review.md).
- [Self-hosted findings](findings/self-hosted.md), [source access](findings/self-hosted-access.json), [independent review](reviews/self-hosted-review.md).
- [Emerging findings](findings/emerging.md), [source access](findings/emerging-access.json), [independent review](reviews/emerging-review.md).

## Proposed composition

All three exact packet validators PASS; 425 assigned keys are disjoint and already covered by the original baseline, and no pilot key is revisited. Prospective composition fingerprint `537c6222a0ae5008d1524806a67a3d1e86745cfac396420cd9da3f5a1fa6a925`, 394 records and 1,044 coverage cells. Actual accepted pilot remains 328 records and 1,044 coverage cells, so 519/1,176 granular reviewed keys stays 519 if depth passes and is later accepted; 124 existing material cells would become 189. Canonical/control/facet and 67 previously documented excluded keys remain unchanged. 657 breadth cells remain beyond the candidate (366 high-priority,291 remaining). The candidate is not imported into the main UI; actual status remains 27 expansion dispositions accepted, 1,082 not attempted in the accepted overlay, until actual owner stage and activation gates.

## UI and integrated CI verification

Candidate-only isolated production-style Vite build, orange preview-only banner; actual accepted main never imported the proposed depth packet. Raw oracle derived from previously independently verified pilot actual projection and all exact depth record/coverage values (positive scoped records only, no supersessions). 200 filter/reset configurations, 10,854 expected and actual cell observations, zero discrepancies/errors/external requests; 193/193 scoped record drilldowns, 5,405/5,405 fields, all 425 depth detail routes and six walkthroughs passed. All 21 agents and three category filters, mode filters, historical 18 canonical sidebar/profile, compare/controllability and mobile direct navigation preserved.

First harness run identified two *test expectations* needing update: substring matching selected both Hermes event path identities; exact DOM `data-path` identity now used, and Dots content-ingestion disposition legitimately changed from no-qualifying to partial under the fresh depth check (still unverified, old last-success retained). Re-ran all raw projection, detail and walkthrough checks after correcting only the isolated harness; app/packet bytes unchanged. Actual committed app will continue to show pilot until separate staged/activated depth approval. [Browser summary](qa/browser-summary.json), machine audits `qa/dom-audit.json.gz`, `qa/drilldown-results.json.gz`, and `qa/expected.json.gz`. Representative *candidate-only* screenshots: [Dots unresolved](qa/dots-content-ingestion.png), [Town ingestion](qa/town-content-ingestion.png), [self-hosted native overlay](qa/self-hosted-native.png).

Actual accepted-base candidate report CI: 211/211 tests, seven validators/build, strict task/phase, C318 matrix and partition checks passed. Combined assessment validator and exact source adjudication checks passed; actual accepted overlay stays one wave. Independent exact report tree gate pending. This is not a publication or owner approval.
