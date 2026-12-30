# Interaction specification
## Layout (P1-01, P1-06)
Desktop: catalog/category/search controls at left, agent details at right. On narrow screens stack sections, with readable controls and no horizontal overflow. Overview communicates source coverage and last actual refresh; never labels provisional roster as exhaustive. Each category shows count, each agent shows name and provider when verified.
## Flows
- Select category or enter search; filter constituent records without editing catalog. Clear search/filter to show all.
- Select agent (keyboard or pointer) -> agent detail with provider/classification, selected state, release timeline, roadmap notice and sources. Stable hash permits sharing an agent selection; invalid hash falls back to overview.
- Select a release status filter -> matching evidence newest first; distinguish released, beta/preview, prerelease, announced, planned and withdrawn without relying solely on color. Clear filter returns all evidence.
- Follow an official link in a new tab; text describes source destination.
## States (P1-02–04)
Timeline empty: no verified entries in this view. Missing sources: source identity/coverage requires verification. Unknown future roadmap: no verified public roadmap recorded, not a claim vendor has none. Source partial/failed: show last actual attempt status/date; retain prior evidence and avoid presenting a failure as freshness. Distinguish initial snapshot from a successful scheduled source audit.
## Quality
Visible focus indicators, semantic navigation/buttons/headings, labels, legible status contrasts, responsive layout, no hover-only essential information. Test overview, category search, click/open via hash, status filtering, no-source record, empty timeline, source links, narrow view and keyboard operation.
