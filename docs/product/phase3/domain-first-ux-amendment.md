# Phase 3 UX amendment — domain-first main panel
Date: 2026-12-31. Scope: post-acceptance UX correction to Phase 3, not a new research, data or deployment phase.

## User objective
Reduce visual complexity in the newly introduced Capability Atlas main panel. The existing left panel's six historical themes and eighteen capabilities, historical routes, masthead, tab navigation and other views remain unchanged. Keep agent and market category selection, group the selected agent's or category's capabilities under the 12 existing domains, and apply implementation mode as an overlay without replacing the domain hierarchy.

## Main interaction
1. Opening Capability Atlas displays a single compact agent selection strip (category, search, agent and reset). Initially one agent is selected. Choose a market category to inspect all matching agents; choose one agent to narrow. "All matching agents" is explicit and can also be chosen with all categories. Search narrows the eligible agents. No aggregate support assertion is made for a category.
2. All twelve domain sections are visible as collapsible headings, with a distinct separate model/provider facet. The 56 existing leaves are grouped by their owning domain. A heading reports displayed leaf count / total leaves; collapsed initially to expose the full hierarchy. Expand any domain independently. In the category view each leaf has individual named agent evidence links and scoped mode badges; no pooled support score.
3. One implementation-mode overlay select offers All modes, Native, Configurable, Integration-dependent, Custom-build required, Explicitly unsupported, Unverified. Matching badges and rows filter within the unchanged headings. Empty domains remain visible with explicit no-match text upon expansion. Mode memberships are nonexclusive and evidence can be conditional, preview, planned or unknown; an unverified path is not a negative assertion.
4. Clicking a cell opens existing exact typed evidence drilldown with dates, scope, evidence sources, limitations and related history. Back returns to the domain and selected agent/category, overlay and focus within the mounted session. Existing direct leaf/facet links open the relevant domain. Canonical profile (18 original capabilities), Compare and Controllability remain secondary views; advanced evidence filters remain available when deliberately expanded in those views. Existing historical sidebar links are unchanged.
5. No source, catalog, capability taxonomy, assessment, scheduling, phase status, deployment or acceptance ledger changes.

## Acceptance checks
- Default: exactly 12 domain headings plus separate facet; no foreground advanced path controls; 7 overlay choices; historical left panel 18 links unchanged.
- Agent/category/search: six individual agent cells for self-hosted category, narrow to Hermes, no-match state, reset; show domain headings even when mode has no match.
- Mode overlay uses exact evaluated scoped evidence and source resolution; omitted evidence only unverified; no unverified→unsupported, no inherited legacy evidence, no flattened regrouping. Test malformed source references.
- Drilldown exact source, agent, target, back/focus; old canonical profile, comparison, control and direct route compatibility.
- 320/375 and desktop actual browser checks without page-level horizontal overflow or browser errors. All existing validators/tests/build, strict task and phase status, deterministic matrix checks, diff check; independent exact-head review before owner merge.
