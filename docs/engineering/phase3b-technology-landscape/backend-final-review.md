# TL03/TL04 independent backend review
**PASS — exact commit code/fixture review.** Actual corpus integration and full CI remain required before final verified completion. Reviewer did not author these files.

Reviewed head `0d04f78298ab962d2b135bbee3445897d84b1e41`; parent `b5778787adabd64248f9fb8810f9d7df80f1f32e`; tree `b068a4f3f2d4af8ef8d36ac8c783a7074d5f7da5`. Isolated clone fetched canonical local `refs/remotes/origin/main` from accepted root, matching `870e5ecefdda5b451d3e8ac2b75a31aecdfaa070`. No remote network lookup or repo changes. Scope is only four changed files:

| File | SHA-256 |
|---|---|
| src/technology-landscape.ts | 099dd99f145dbce674d19329e5d4b721a9044c34319f2e5cc79b683431a691d8 |
| scripts/validate-technology-landscape.mjs | 268074cede87032f5206527f30f0ee4c22f93eb7c4cde2f787d637dfa32847c9 |
| tests/technology-landscape.test.mjs | e9c92cd9c0dfcc2b76f659d66e7594b77cbbb90819e4d8c131fa7fbbe8fe3de2 |
| package.json | d2274cc7780b4897ab8107c6ae8ac2d57b55228098b8513cf31731f3845d3e94 |

## Findings / fixes
- TL03 composition delegates to existing accepted expansion verification. Exact input pins and composed fingerprint enforce actual accepted snapshot. Projection uses current selector by typed granular identity, excludes control/legacy/facet rows, keeps one distinct agent/leaf cell and independent mode record IDs. Reconciles 21 agents (8/6/7), 12 domains, 56 leaves, 252 agent-domain rows, 1176 total/reviewed, 422 material, 413 qualifying current released/preview, 754 no material; 378 canonical and 147 controls are separate, 21 facet cells outside scope. Deterministic ordering, no duplicate path/leaf credit or absence-to-unsupported.
- TL04 eligibility requires positive released/preview, documentary states, exact typed record ID/original path key and normalized scope, actual active record and modeDetail.recordIds, permitted applicability, recorded path/mode freshness, eligible path/mode status. Existing source drilldown enforces authorized HTTPS/source/release resolution; foreign path, unreleased/stale/conflicting/source-failed/withdrawn, unsafe or unresolved reference cannot qualify. Strict semantic schema rejects duplicate IDs/references, cross-domain/agent/category, invalid fields, pending review and stale fingerprint. Structural checks do not certify prose entailment.
- Initial HOLD (working-tree review): strict feature validation not yet wired to dev/build; direct Vite startup could bypass stale snapshot check. Closed at reviewed exact head: package.json dev/build run both accepted CEE and strict Landscape validator; CI invokes build. Missing final dataset fails, candidate-only option is explicit; hence no direct stale editorial display through normal start/build. No separate source refresh or dependencies.
- No actual new source research, claims of runtime behavior, altered assessment data or prior ledgers. Final author/integration corpus and independently reviewed claims need actual strict validator/full CI.

## Executed exact-head checks
- `node --test tests/technology-landscape.test.mjs`: 8/8 passed, 0 fail/skipped. Tests cover exact coverage and dedup, input reorder, invalid/duplicated IDs, pilot source links, same original path in distinct scope, stale/unknown/withdrawn/failure and unsafe URL, malformed dataset and input-byte drift. Initial clone missing origin/main; fetched verified local canonical main ref and reran; pass required provenance, no bypass.
- `node scripts/validate-technology-landscape.mjs --candidate docs/engineering/phase3b-technology-landscape/candidates/pilot.json`: PASS; one candidate finding, three named examples, four records, all three categories; candidateOnly true, publishedFindingCount zero, exact composed fingerprint.
- `node scripts/validate-technology-landscape.mjs` with final publication file deliberately absent: exit nonzero ENOENT (expected strict guard).
- `node_modules/.bin/tsc --noEmit`: PASS. `git diff --check`: PASS.

## Stale-safe revision review (6ab15f3)
Revised head `6ab15f38eaf4794555d51b3fbeeac6ed459b1a6f`, parent `0d04f78298ab962d2b135bbee3445897d84b1e41`, tree `b23d49bc03bb021c95cb86dd0c11a4af0f0299dd`:
- src/technology-landscape.ts `78a0d6fc9ba35749d13c5df23912dfc6a2cdfacd759852d7b600d9be96d589c8`
- scripts/validate-technology-landscape.mjs `4c71c8b1c313c233afa3891c0ba00497f8c374b9604aa64f0f4da50651580fbc`
- tests/technology-landscape.test.mjs `2e004a1bdafc61b59d7a3d97301eeadeeab663ac34db27932e738b281ad83d5e`
- package.json `f16dd295db3081eb64436b8c117dd4cb09ed4fe3886cb7d802172273b3875a67`

Independent isolated checkout tests 10/10, candidate pilot, TypeScript and diff check all PASS. Runtime SHA-256 uses WebCrypto over canonically sorted parsed catalog/taxonomy/composed records/coverage, matching server pin `c12912d2d3c9973d28d13cbf9676ba1c54ba04ef876e680059dd8f82604db70e`; stale roster/taxonomy/record/coverage, unavailable crypto or failed digest rejected. Frontend working implementation reviewed for contract coordination: useEffect checks actual props, identity guard prevents one-frame stale result and only valid verification reaches projection/narrative. No findings before valid digest.
 
Narrow HOLD in direct --app-check path: input pins checked before loading/validating authoritative source data. Any byte drift is classified stale, even syntactically invalid or unaccepted authority if called standalone; normal dev/build CEE precheck and CI validators mitigate, but direct command should not downgrade malformed current authority. Requested accepted CEE verification and catalog validation before classifying pin mismatch. Dedicated strict publication validation stays separate.

### Final stale-safe correction — PASS
Exact head `ca99e07262d22be87b2527617ded62d944097de4`, parent `6ab15f38eaf4794555d51b3fbeeac6ed459b1a6f`, tree `222840bda6ad4fdae142a23a78f9f379aa8620d6`.
- src/technology-landscape.ts `78a0d6fc9ba35749d13c5df23912dfc6a2cdfacd759852d7b600d9be96d589c8`
- scripts/validate-technology-landscape.mjs `b1b6e6ce2abcba23fd88b8b2cfd50b8135273c21a0914cadee1eeb240ac7506a`
- tests/technology-landscape.test.mjs `e38e7e647b0362602e14334ac652db27d653803c2e3089fecd806aee6983d783`
- package.json `f16dd295db3081eb64436b8c117dd4cb09ed4fe3886cb7d802172273b3875a67`

Earlier narrow HOLD resolved: `loadLandscapeContext` reads actual authority, validates ordinary catalog and release schema and verifies accepted CEE provenance before pin comparison. Thus malformed or unaccepted changed authority fails independently instead of being misclassified as legitimate staleness; only typed stale errors from the subsequent snapshot checks are eligible for ordinary app tolerance. New adversarial fixture confirms empty catalog positioning rejects in real shared authority validator. Revised warning distinguishes byte-pin staleness from parsed-snapshot verification; no claim of immediate withholding solely on whitespace. Runtime UI guard confirmed before projection in frontend working code. Strict feature validator remains mandatory for publication. Exact isolated re-run 10/10 tests passed; actual candidate pilot validation has 1 finding, 3 examples, 4 refs, all three categories, 252 rows/1176 leaves and both expected fingerprints. Typecheck and git diff check PASS. No reviewer edits. Integration full CI, strict actual corpus and browser checks still required; no outstanding backend-review blockers.
