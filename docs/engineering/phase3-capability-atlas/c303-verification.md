# C303 — taxonomy validation and canonical profile skeleton (author candidate)

Base exact integration fe17e32ac0834604aea0435fda4920d6a4d1ec96. C302 frozen hashes unchanged. New validator checks structural schema, IDs, relation/refs, exclusions/definitions, explicit non-transfer rationale and exact reviewed byte hashes. Domain and original theme namespaces have intentional shared slugs; legacy capability/domain/leaf/facet IDs otherwise globally disjoint. Any frozen content drift fails until separately reviewed.

- c303-01: dedicated negative fixtures reject duplicate/unknown IDs, orphan domains, invalid relationships/references, unsupported fields, missing crosswalk, blank rationale, unsupported cardinality, and frozen legacy/v2 drift.
- c303-02: deterministic typed skeleton derives 21 agents × 18 legacy rows, six exact ordered theme groups, every row unverified with explicit reason. Typed discovery link index exposes definitions/relationships only; no support inference. C306 owns scoped evidence projection. Existing legacy data and source/route/assessment code byte-identical; tests verify old release-change-mapping and workflow foreign keys; existing views, intelligence and market regressions pass.
- c303-03: validator explicitly wired into npm run ci. Targeted 3/3 and full CI 106/106, all existing validators, new taxonomy validator, TypeScript and production build. Strict task/phase text and JSON CLI checks run on candidate. C303 implemented/partial pending independent exact-head review.

No change to existing data, shared src/types.ts, route/UI, schedules or publication. No new vendor support or research evidence. Graphical agent UI and scoped mode grouping remain later tasks.
