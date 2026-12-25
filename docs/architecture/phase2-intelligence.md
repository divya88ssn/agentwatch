# Phase 2 architecture — static UI and curated intelligence
Extends [Phase 1 architecture](architecture.md); contract is shared across lanes.

```text
Public official release sources -> existing collector / normalized release records
        -> material-note retrieval and fingerprint comparison (candidate)
        -> release-intelligence analyst (official facts, discrete changes)
        -> taxonomy curator (many-to-many capability mappings)
        -> deterministic checks + independent evidence review
        -> data-only candidate/PR -> owner-approved immutable Git snapshot
        -> derived views + React static build (unchanged hosting model)
```

## Contract (schemaVersion: 1 for each intelligence dataset)
Existing data/catalog.json and data/releases.json retain their original schema. The release identity, date, status, original link and Phase 1 source freshness remain source-of-truth; analysis does not rewrite them.

- data/changes.json: {schemaVersion:1,releaseAnalyses:ReleaseAnalysis[],changes:FeatureChange[]}. ReleaseAnalysis fields: releaseId, status (analyzed|partial|no_material_changes|unavailable), summary, checkedAt, sourceUrl, optional sourceFingerprint. FeatureChange fields: id, releaseId, title, summary, kind (added|improved|fixed|removed|security|other), sourceUrl, evidenceNote. Use original wording in paraphrase; evidenceNote identifies relevant fact/section, never instructions. Use stable IDs and official source links anchored to the release. Each change must have a release analysis and release. One analysis per release, distinct feature IDs. No rows for untouched releases.
- data/capabilities.json: {schemaVersion:1,themes:[{id,name,description}],capabilities:[{id,themeId,name,description}]}. Each unique capability ID references exactly one canonical theme. No vendor feature claims in taxonomy definitions.
- data/workflows.json: {schemaVersion:1,workflows:[{id,name,description,requiredCapabilityIds:string[],limitations}]}. Requirements reference taxonomy IDs and describe useful hypothetical workflow conditions, not vendor facts.
- data/mappings.json: {schemaVersion:1,mappings:[{changeId,capabilityId,relevance:'direct'|'inferred',rationale}]}. Many-to-many; unique change/capability pair. Direct = official evidence explicitly documents the capability/operation in scope; inferred = analyst's reasoned interpretation, labeled conditional. Each mapping must identify why the change relates to the capability.

All new types reside in src/types.ts. Keep original public release/source data and intelligence stored independently. Join references in frontend/shared view helpers; do not duplicate derived support flags in JSON. A matching mapping indicates a related historical change, not current product-wide availability. No positive evidence can be created by fixes alone or removals, unknown/withdrawn, unverified announcements or future plans. Positive direct released evidence from added/improved changes can support evidence found; prerelease/beta and inferred positives remain conditional. Security/other changes can remain visible as historical evidence; do not promote patch-only records. A relevant explicit later removal/withdrawal can supersede prior evidence within its known scope; ambiguous scope is conditional. Not evidenced is unknown; never use it to assert lack of support.

## Processing and maintenance
Retrieval and interpretation are distinct. Candidate input collects only scoped public official release text/links in a temporary, ignored workspace file; do not commit raw bodies or send private content to an external model. Hash materially observed note content or equivalent stable source fingerprint where available. A fingerprint change triggers re-analysis rather than blind overwrite. For sources without retrievable text, record unavailable or partial checked status; absence or access failure never removes prior verified history. Explicit correction requires source-backed audit in PR.
- One-time backfill: bounded actual source pilot for OpenClaw + Hermes. Report checked coverage and unreviewed portion, no completeness claim. Other 19 agents stay unanalyzed unless separately approved and sourced.
- Future incremental run: fetch new or materially changed notes, retain untouched records and known prior evidence on failure, analyst creates source-linked candidate, curator applies existing taxonomy, validator rejects malformed/unknown/dangling references, explicit review and approval before publishing.
- Preserve Phase 1 candidate/publish boundary: run source collection and prepare intelligence as separate data-only reviewed candidates. No unconditional in-place rewrite of published data; no schedule active or deployment changes implied.
- UI is pure React/TypeScript over versioned JSON. No new runtime server, database, API, model provider, secrets, or model calls from browser.

## Quality gates
Changes and mappings are deterministic to validate. Require source URLs matching their official release or an approved official source, valid ISO dates, stable reference IDs, nonempty bounded descriptions/evidence, unique pairs/IDs, correct statuses. An unavailable or no_material_changes analysis cannot manufacture new feature changes; preserve prior evidence on retrieval failure and distinguish attempted recheck. Independent reviewer spot-checks official source notes and mapping rationale; automated tests alone cannot establish semantic correctness. All checks and owner approval tied to exact integration SHA.
