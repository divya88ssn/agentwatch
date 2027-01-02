# Phase 3B.3 — Technology Evolution

**Current UX:** [January 2, 2027 canonical timeline amendment](technology-evolution-timeline-amendment.md) supersedes the Experience section below. The historical implementation and evidence contracts are retained.

Authorized December 31, 2026, 11:36 PM Eastern, after Landscape acceptance. The owner will review the integrated implementation in the morning; complete independent review and merge without another owner gate. Competitive Intelligence is a distinct companion feature; leave Phase 4, technology selection, build vs buy and extensibility out of scope.

## Research question

**Which capabilities are vendors introducing, expanding or changing over time, based on their release histories?**

The researcher should understand what became newly possible, what was expanded, and what the documented change means for how work can be done. A dated note is not necessarily the first date a capability existed; an improvement is not a new capability launch. No claims about usage, adoption, competitive leadership, real-world outcomes, production validation, or completeness of vendor histories.

## Experience

Open Technology Evolution from the app navigation. Default to all agents and a short selection of reviewed dated stories, with chronological ordering. Filter by agent category, named agent, one of the existing 18 canonical capabilities, date range and event kind/status. Show human-readable milestone cards with the documented mechanism, enabled behavior, practical consequence, limitations and exact date. The same selection controls filter the complete joined historical change inventory. Display direct historical capability links and exact release page/source on demand. Distinguish explicit additions and improvements from fixes, changes of unclear significance, security, removals, prereleases, beta, announcements and plans. Show unmapped/inferred history separately from direct links. Analysis coverage is secondary, not the story itself; preserve all 21 roster agents including ones with no dated history or no reviewed change, and display release records without necessarily implying a capability change.

Example sequence, to be validated against existing change IDs: Hermes June 19 named automation setup (forms/commands/conversation rather than writing cron syntax), August 31 scheduled-run continuity (retaining outputs when enabled), December 23 suggestions for scheduled jobs require a person's acceptance before saving. Each event has a supporting release/change/mapping record. The sequence illustrates three distinct documented capabilities, not a universal sequence for all products or proof that the feature remained available afterward.

## Architecture and evidence

Keep existing catalog, releases, feature changes, analysis statuses and canonical capability mappings authoritative. Build a deterministic read-only projection of joinable IDs and validated URL references. A change maps to zero or more canonical capabilities, not to Phase 3 granular leaves implicitly; deduplicate events even when multiple mappings exist. No extrapolation from current documentation, inferred mapping, prerelease or negative findings. Stale reviewed narrative is withheld on changes to the authoritative snapshot, while the current underlying history remains accessible and honestly labeled. Versioned reviewed semantic metadata is a citation-backed interpretation layer only. Use React/TypeScript and checked-in JSON, no network runtime, LLM, new source, cadence, database, deployment, or modifications to authoritative input data. Strict standalone feature validator and offline tests; ordinary app startup must tolerate legitimate source refresh without implying that previous editorial findings were re-reviewed. Preserve prior routes and UI.

See [tasks](../../engineering/phase3b-technology-evolution/tasks.md) and [CI requirements](../../engineering/phase3b-technology-evolution/ci.md).
