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
