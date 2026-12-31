# C320 — bounded actual source and candidate rehearsal (author-partial)

**Trusted feature input:** `e38775f03345ebc0925ac19183bd9779c537a33e`, tree `5a49b9be174c08b7c836f65f3113db56951cd422` (verified C318 complete, full CI 183/183). This is a **manual scoped documentary check**, not a live scheduled audit, runtime test, a canonical refresh or owner-approved publication. Independent exact-head review pending.

## Actual approved source check

- Registered source ID **dots-help**; exact [official Help Center article](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot), requested URL = final URL. Public HTTPS GET completed **2026-12-31 15:33:51 UTC**, HTTP 200, text/html UTF-8. Exact downloaded page SHA-256 `788ad4e2ec8704ab76d293225c11e2fda4a32684d06b85b5f4f92fae99b6c04f` (raw page not retained in repo; hash identifies this actual response, not proof of authenticity or future repeatability).
- Exact locator: **Controls and approvals / How do I tell my dot when to ask for approval?**; corroborating **Which plans include dots?** and troubleshooting **I approved an action, but it’s still blocked**. The current article still describes editing Custom Instructions in the mobile app under Customize > Behavior, selecting the dot name if multiple tabs exist, entering instructions and saving. It confirms eligible Pro users aged 18+ in supported regions. It also says instructions do not grant app/device access or override built-in safeguards; do not imply global control. Relative update indicator cannot establish exact publication date; sourcePublishedAt and observedEventDate not inferred or changed.
- Exact previously accepted [record](../../../data/capability-assessments.json) `dots-c310-v2-leaf-profile-instruction-edit`; agent `dots`, target kind v2-leaf / agent-profiles, probe profile-instruction-edit **edit**, pathKey `dots-profile-instruction-edit`. Scope: eligible personal ChatGPT Pro, mobile app, supported regions, owner modifies instructions; active personal dot and mobile app prerequisites. Qualified **configurable / documented-conditional / released / positive**, not native or global. Evidence source/locator remains identical. No versioning, rollback, export or multi-profile creation inferred. [Prior independent acceptance](https://github.com/divya88ssn/agentwatch/pull/38#issuecomment-8257108667).
- **Classification: no-change** for this precise path, not global source or agent-wide no-change. Original accepted record and cell check/last-success `2026-12-31T14:40:14Z` retained. Current successful path check `2026-12-31T15:33:51Z` belongs only to candidate receipt; never overwrite accepted cell freshness or issue new assessment for identical evidence. No nonapproved source retrieved/proposed; all 50 other registered sources outside this rehearsal, not counted as checked.

## Deterministic and failure/recovery evidence

[Machine-readable rehearsal](c320-rehearsal-2026-12-31.json) includes observed HTTP/date/locator/hash, trusted base fingerprint, input hashes, exact stdout receipts, and accepted-data/derived-path invariants. Original reviewed history remains. The synthetic fixtures are adapted from independently reviewed C319 offline partial/failure tests; their inputs are explicitly marked `reviewed-fixture` with synthetic check times. A real fetch succeeded; neither synthetic failure occurred on the internet. This is not a second real source check.

| Receipt | Classification | Path check success | Retained last-success | Proposed assessment | Promotion |
|---|---|---|---|---|---|
| Actual source check and deterministic repeat | no-change | true | 14:40:14Z | null | false |
| Synthetic incomplete-source fixture | partial | false | 14:40:14Z | null | false |
| Synthetic inaccessible-source fixture | failure | false | 14:40:14Z | null | false |
| Recovery replay of same actual input | no-change | true | 14:40:14Z | null | false |

Actual first, second and recovery-replay stdout bytes SHA-256 **f62d6c629408cd57316a0cdddaa3574f6dc38f359a1548442353a5c8e08eee2b**. They are byte-identical. Each retains the original exact record ID, returns pending independent review, and never promotes. C319 structural validation verifies stale base/scope/evidence invariants against immutable trusted snapshot. Recovery replay reuses the actual preceding receipt, not a newly claimed network fetch or scheduled run.

Reproduce from trusted base accessible in feature repository using:

```sh
BASE=e38775f03345ebc0925ac19183bd9779c537a33e
PREFIX=data/backfill/phase3/candidates/c320-2026-12-31-dots-profile
VALID=scripts/capability-assessment-candidates.mjs
node "$VALID" fingerprint --base "$BASE"
node "$VALID" validate --base "$BASE" --candidate "${PREFIX}-actual.json" > /tmp/c320-first.json
node "$VALID" validate --base "$BASE" --candidate "${PREFIX}-actual.json" > /tmp/c320-repeat.json
cmp /tmp/c320-first.json /tmp/c320-repeat.json
node "$VALID" validate --base "$BASE" --candidate "${PREFIX}-partial-fixture.json"
node "$VALID" validate --base "$BASE" --candidate "${PREFIX}-failure-fixture.json"
node "$VALID" validate --base "$BASE" --candidate "${PREFIX}-actual.json" > /tmp/c320-retry.json
cmp /tmp/c320-first.json /tmp/c320-retry.json
```

Fingerprint `8d2647f7aec1658b39d0e455d8a81d9b7e7f3dc9ea7e41f549a2a27273faa9f1` matches exact independently coordinator-supplied base; CLI cannot establish organizational authorization of arbitrary SHA. Proposal inputs are three isolated files under approved candidate path. All output is read-only; no full scratch canonical aggregate returned or written.

## Exact derived path and unaffected siblings

Pure C306 selector and C308 mode grouping, with explicit matching product/plan/platform/geography/deployment/prerequisites/permissions, confirmed one exact control path in configurable group, applicability matched, status conditional, freshness recorded, released lifecycle; documentedCurrent false because evidence conditional (not unconditional support). Active record is exact reviewed ID; history unchanged. The accepted coverage remains documented at former timestamp. The unrelated legacy scheduled-tasks and granular recurring-execution paths each remain independently configured documentary paths; their full projection objects were deep-equal before/after all receipts. They are **not** rechecked by this rehearsal. All accepted assessment and coverage objects deep-equal before/after C319 exported validation; SHA-256 of actual repository files unchanged. Selector transpiled using same isolated ts.transpileModule approach in existing `tests/capability-assessment-selectors.test.mjs` (no source/test changes), then invoked `selectCapabilityAssessment` and `groupAssessmentModes` pre/post on exact control query and sibling queries. Detailed projection outputs and corpus hashes in rehearsal JSON.

## Runbook handoff and acceptance boundary

C319 may be used manually with the existing approved source scope after independent review. [Existing source refresh README](../source-refresh/README.md) receives a C320 manual rehearsal handoff appendix; Monday ~9 AM Eastern audit, all 51 canonical source IDs, separately approved auxiliary source safeguards, Jan 4/11 real-run gates, and manual Use-case Registry remain exactly as before. No scheduler changes, independent runtime tests, source additions, publication, or main merge. New source discovery needs separate reviewed registry/manifest revision before use; no new source was required for this rehearsal.

Author-partial: independent exact-head review must reproduce source entailment, candidate outputs, selector qualifications, failure labeling and data/schedule invariants. Full CI, strict task/phase, partition and canonical validation, diff check required prior to feature integration. C320 only, all three criteria partial until independent acceptance; C321/C322 and product gates untouched.

### CI fixture hygiene

Starting C320 (author-partial) exposed one existing C318 phase-report test coupling: it temporarily marked C318 unverified but copied the now-started C320 ledger row, which correctly failed the C320→C318 prerequisite validator before the intended test assertion. The temporary synthetic test baseline now resets C320 and downstream C321/C322 to explicit pending only inside the fixture. All original phase-report baseline/verification/tampered-corpus assertions remain; no production validation semantics, accepted data, real C318 state or dependent real task state changed. Targeted phase3 integration tests and full CI rerun.

## Independent acceptance reconciliation

Independent exact-head PASS for author candidate `c5d8b2aec1e8cbd509db0475967b7caefd9f7e99`, tree `e0b89cdffca5f771cdbc1744fcf166fe3cc52644`: [review disposition](https://github.com/divya88ssn/agentwatch/pull/52#issuecomment-8258439231). C320 alone reconciled to implemented/passed, 3/3 criteria. Merged latest verified C313 feature base `249165193d06bc8bd2738ae019b90c4d2f057ee3` (tree `91af1b12031828fa7d93e8ddb7b13d546cb7b345`) into this candidate branch, retaining C313 UI/tests/ledger and all other task rows. C320 artifacts, actual and synthetic input/receipt JSON, implementation and synthetic fixture test unchanged byte-for-byte; accepted C318 assessments/coverage/catalog/lineage and weekly audit/use-case scope unchanged. Actual dated rehearsal stays pinned to independently verified input `e38775f03345ebc0925ac19183bd9779c537a33e` because accepted data/context unchanged. Re-run original-trusted-base actual receipt and exact combined CI/status/diff and C318 matrices validation before feature merge; no product gate, C321/C322 credit or main publication.
