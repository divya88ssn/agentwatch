# Phase 1 architecture
[Decision ADR-0001](adr/0001-static-refresh.md) records static frontend plus external refresh.
```text
Official releases / changelogs / announcements
  -> weekly Dot audit (scheduled; successful live runs pending) -> normalized evidence
  -> validation + deduplication + coverage results
  -> data-only Git branch / review -> approved main commit
  -> optional Amplify build -> static application
```
The React/TypeScript/Vite browser bundles versioned JSON, no runtime vendor fetch, credential, server or database. Git preserves history and rollback. Git repository is public; curate summaries and public links only.
## Boundaries and contract
- data/catalog.json: schema version, categories, stable agent IDs, source IDs, URLs, method, optional repository and roadmap information. New identity/source requires verification.
- data/releases.json: schema version, last actual run (nullable), per-source coverage, normalized entries with stable ID, agent/source foreign keys, ISO date, optional version, status, summary, link and checked date.
- src/: frontend only; data and ingestion are separate. scripts/: collection/validation; tests/: deterministic checks independent of live fetch.
- Status vocabulary: released, prerelease, beta, announced, planned, withdrawn; avoid classifying announced as released without evidence.
- Freshness status must distinguish registered/unchecked, checked, partial, failed. Latest attempt differs from last successful check.
## Reliability and security
Keep prior records on unavailable source; never perform destructive resets. Deterministic ID/dedup rules must prevent duplicate release evidence. Official source URLs validated; fetched text treated as data; avoid executable HTML and source-instructed actions. No tokens in source, app code, output logs or commits. Verify malformed data is rejected. Track known gaps rather than infer coverage.
## Delivery
Local `npm run validate`, `npm test`, `npm run build`, combined `npm run ci`. Build output dist/; optional Amplify connected to approved branch (not configured). Update automation only after approved configuration and a real dry run. [Runbook](../engineering/refresh-runbook.md).
