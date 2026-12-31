# F3-03 — Expanded Capability Atlas comparison experience

**Requirement P3-03.** Roadmap epic C3-04. Tasks C311–C312; C321 independent QA. Status proposed.

## User journeys

1. Open existing Capability Atlas navigation; select domain and leaf, see the canonical definition and exclusions, model/provider facet where applicable, existing legacy comparison entry point and history.
2. Select one or several agents (or all 21), filter by category/domain/capability/implementation mode/evidence/lifecycle and choice of applicable scope. Compare documented and uncertain paths side-by-side without rankings or a single aggregate score. Show the denominator of selected target cells and actual reviewed/documented/unknown/partial/not-in-scope separately. Do not count a tutorial or a not-attempted cell as supported.
3. Inspect each cell: open stable agent/capability/context detail; display modes, scope, lifecycle, evidence confidence, dates, reason/limitations, exact original source, historical records where applicable, freshness and conflict/unknown state. No one-color-only indicator.
4. Navigate between new comparison and existing Agent Explorer (release/roadmap, original release feature change) and Workflow Explorer (legacy requirements and step proof). Preserve legacy URLs and data; workflow template remains hypothetical, not end-to-end capability certification. Use-case tab unchanged. For unresearched platforms, keep roster and clear unknown explanation.

## Interaction and routing contract

Use existing fragment routing (see [main.tsx](../../../src/main.tsx)); retain `#<agentId>`, `#agent/<agentId>`, typed capability/workflow/use-case routes and any accepted release deep links. Before changing routing, enumerate actual current parser/serializer and test exact valid hashes. Proposed new typed routes `#atlas-v2`, `#atlas-v2/<leafId>`, `#atlas-v2/<leafId>/<agentId>` (canonical URL-safe IDs, decode safely, fallback with clear valid route on unknown, no arbitrary HTML). Filter state can be reset with explicit controls and stable return navigation; scope context detail keyed by canonical ID when supported. Browser back/forward, keyboard traversal, focus restoration, screen-reader labels, mobile horizontal scrolling or stacked rows, no page-wide overflow. Unknown/noncomparable cells are explicit and visually legible. Source URLs are safe HTTPS anchors and no automatic third-party fetch from browser.

UI implementation consumes shared types and deterministic selector; React pure rendering of reviewed local data, fixtures for tests; no runtime call, new service, user accounts or hidden scoring. Use existing styles/design as baseline. Proposed components `CapabilityAtlasV2.tsx` and reusable accessible assessment detail; frontend owns assigned UI paths only.

## CI / verification

Proposed `tests/capability-atlas-v2.test.mjs` route/filter/derive tests and actual graphical browser QA script `scripts/capability-atlas-browser-qa.py` based on existing use-case QA conventions. Exercise all 21 agents and the frozen minimum probes, all twelve domains and facet, all mode/evidence/lifecycle values through deterministic fixtures and representative accepted records, multi-agent comparison, filter combinations, empty/no results/insufficient data/unknown/unsupported/conflict/stale, correct source href, navigation/back links, legacy links. Test safe malformed/unknown hashes and keyboard focus. Actual graphical QA at 320, 375, 768, 1024, 1440px (or documented equivalent) with per-width assertions that there is no page-wide overflow, text/source accessible, at least one representative route each category plus all 21 agent routes on all widths; verify legacy capability, agent/release, workflow, and use-case paths. Record exact SHA, URL/viewport, assertions and images/DOM observations (no private data). Full CI + strict ledgers. Test success demonstrates delivered UX, not vendor usage/quality.
