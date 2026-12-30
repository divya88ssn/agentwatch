# Phase 1 product requirements
Status: accepted direction for implementation; deployment, source completeness and scheduling remain unverified.
## Scope
Read-only category and agent navigation with evidence timeline and source registry. Initial watchlist is provisional:
- Managed: ChatGPT dots, Claude Duet, Muse, Gemini Spark, Grok Bot, Personal Computer, Manus Cue, Siri AI.
- Open-source/self-hosted: OpenClaw, Hermes Agent, Nod, Khoj, Open Interpreter, NanoClaw.
- Emerging: Instinct, Poke, Alien Agent, Fo, Town, Lindy, Tomo.
These are 21 seed records; name/provider/classification may need verification. In particular no inference about Fo without verified identity/source.
## Requirements and acceptance
| ID | Requirement | Acceptance evidence |
|---|---|---|
| P1-01 | Browse categories and all constituent agents | All 21 records visible, 8/6/7 grouped; selection opens correct detail; search/filter no-result state. |
| P1-02 | Agent release timeline | Entries sorted newest publication date first; each shows date, title, summary, status and official link; optional version; no fake dated events. |
| P1-03 | Forward roadmap evidence | Explicit separate roadmap treatment; planned status only with official supporting source; absent verified future plans display unknown rather than claim none exist. |
| P1-04 | Official source registry | Each registered source visible with rationale/method and refresh status; unresolved agents have explicit no-source state; all displayed evidence attributable. |
| P1-05 | Periodic source updates (weekly audit replaces original monthly proposal) | A documented, repeatable retrieval/validation/deduplication process preserves prior history on failure; missing data is not interpreted as deletion. Timestamp actual runs and per-source outcomes. Activation remains a separate decision. |
| P1-06 | Static build | Browser renders repository data, no vendor calls from browser; `npm run ci` and preview acceptance checks pass before integration. |
| P1-07 | Governance and provenance | Source records are public-safe; changes carry commit, tests and review; owner authorizes merges/publishing. |
Cross-reference [design](../design/interaction-spec.md), [architecture](../architecture/architecture.md) and [refresh](../engineering/refresh-runbook.md).
## Non-goals
Accounts, personalized lists, live streaming, database/API service, automated prediction, exhaustive market coverage, paid/private source access, deployment or activating monthly schedule as part of this change.
