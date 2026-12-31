# F3-06 — Candidate refresh, review, task tracking and publication

**Requirement P3-06.** Roadmap epic C3-06. Tasks C301, C319–C322. Status proposed.

## Objectives

Make the new taxonomy/assessment/control corpus maintainable and integrated with existing release audit and engineering review, without silently growing the approved scheduler. User can check provenance, date and source coverage after an update and distinguish accepted public intelligence from proposed data and blocked research.

### Tracking

The [Phase 3 task ledger](../../engineering/phase3-capability-atlas/task-status.json) starts all criteria pending. C301 implements safe registration of this workstream and Phase 3 product requirements in existing CLI and CI, using a **separate pinned cycle baseline**; do not change older cycle or Phase 1/2 accepted evidence, counts or meaning. Maintain old aggregate (22 existing tasks, independent of appended scope) plus separately labeled Phase 3 counts and optional explicitly named expanded aggregate; CLI tests confirm denominator reconciliation. Register Phase 3 product phase with exact P3 row acceptance and individual evidence; no generated self-approval. Read [tracking contract](../../engineering/task-tracking.md). Proposal author may create spec only; coding agents update their own scoped status criteria, reviewer independently verifies; final product acceptance recorded from exact approved artifacts.

### Candidate-only workflow

1. Reuse current authoritative-source audit inputs/public approved source IDs and accepted snapshot; no additional automated retrieval or scheduler changes without approval. A change in eligible official evidence may prompt a scoped candidate for a new leaf or control observation. Source-only change candidates and taxonomy/schema changes remain separately reviewed.
2. Normalize source facts, identity, dates, scope and references; record checked status, retained last good state, change classification (new observation, materially changed, explicit correction/removal, no change, inaccessible/partial, needs analyst). Store only minimal paraphrase/section reference and safe fingerprints; no raw vendor pages, secrets or user data.
3. Compute deterministic candidates against exact accepted base. Compare observations first; identical recheck does not create duplicates, inaccessible/partial leaves previous records and freshness caveat. Explicit material change requires atomic candidate revision and retained history/supersession; never infer new release date or negative from absence. Candidate-only artifacts/isolated branch; no direct main write or scheduled publication.
4. Repeat an actual bounded public-source or previously independently reviewed fixture-backed candidate rehearsal with input classification explicitly labeled. For retrieval current-source proof, actual source attempt evidence is mandatory. Test duplicate replay, correction, access failure, stale base/fingerprint, invalid scope/evidence/authorization. Report outcome in scoped findings. Manual rehearsal is not a scheduled audit or independent runtime test.
5. Independent reviewer checks exact data head and source entailment, CI and segregation; owner-approved publication (main merge only after review). Existing audit remains all 51 canonical sources as of Phase 3 baseline, Mondays ~9 AM Eastern, Jan4/Jan11 real run gates separate. New candidate schema may be used with already approved scope only after reviewed operational handoff. No use-case automatic refresh and no unattended main merges.

## Implementation and CI

Proposed candidate CLI `scripts/capability-assessment-candidates.mjs validate|propose|compare` with default safe, nonpublishing output path; `tests/capability-assessment-candidates.test.mjs` and tracking regressions in `tests/task-status.test.mjs`, `tests/phase-status.test.mjs`. CI rejects stale base, missing evidence, invalid references, duplicates, source attribution drift, unsupported inference, no-op correction, attempted write outside candidate path, unreviewed candidate promotion; deterministic output across repeats, retained prior state on inaccessible/partial. Offline fixture tests never require network. A recorded actual bounded source check and independently reviewed rehearsal are separate acceptance evidence.
Final review includes exact-head combined validators, all tests, typecheck/build, task/phase CLI, semantic claims, graphical QA, clean paths, no unintended schedule/settings/data changes, owner decision and post-main exact tree CI. The [CI contract](../../engineering/phase3-capability-atlas/ci.md) is normative and specifies required checks and blocker criteria. Product phase completion cannot be credited before actual acceptance and publication; operational weekly gates are not implicitly passed by these specs.

Candidate identity includes agent, target kind/ID, path key and scope; refresh affects reviewed evidence only. Agent profile groups and companion views derive from same resulting records, preserving distinct coverage counts and historical links. Verify no duplicate paths, legacy/leaf/facet confusion or unsupported inference; no change to existing scheduled audit.
