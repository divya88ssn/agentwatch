# F3-05 — Bounded market evidence research across all 21 agents

**Requirement P3-05.** Roadmap epics C3-03 and C3-05. Tasks C309–C310, C314–C318. Status proposed.

## Coverage design: no quota-based claim generation

Use vetted official release/documentation sources and exact product identity from [catalog](../../../data/catalog.json), not anecdotes or commercial evidence for official support. Introduce frozen `coverage manifest` (schema version, baseline accepted SHA, taxonomy/controls version, target agent/probe IDs, date, scout/source scope, review status, exclusion reason). All 21 agents visible. Existing broad legacy observations remain accessible as distinct records, not upgraded by a relabel.

Primary profile baseline is 21 × 18 existing canonical capabilities = 378 distinct cells in six theme groups. Also retain the following 24 leaf targets (two per domain) plus selected controllability probes:
- knowledge-management: content-ingestion, semantic-retrieval
- memory: long-term-memory, procedural-memory
- reasoning: task-planning, task-decomposition
- execution: browser-execution, file-operations
- integration: mcp-client, app-connectors
- automation: recurring-execution, event-execution
- orchestration: agent-delegation, parallel-agents
- learning: skill-authoring, feedback-refinement
- persistence: background-execution, task-resumption
- system-creation: app-creation, workflow-creation
- governance: trace-access, behavior-evaluation
- interaction: chat-interface, email-interface

All other leaf concepts still exist and can be explicitly unreviewed/outside target scope; any additional claims require independent evidence, not denominator changes. C308/C309 freeze the **minimum one representative probe per seven control groups**, with the Execution/integrations group covering model provider/choice, before the pilot; document exact action/probe IDs and rationale, no moving target after results. This yields three separately counted denominators: 378 canonical profile cells, 21 × 24 = 504 leaf review cells, and at least 21 × 7 = 147 control review cells (control probes may overlap capability leaves but are not extra unique capabilities). Implementation path classifications require source-supported evidence; tested status is not a Phase 3 research target.

### Coverage statuses per cell

`not-attempted`, `checked-no-qualifying-evidence`, `partial`, `documented`, `conflicting`, `unavailable`. Every attempted cell records actual checked date, checked source IDs/URLs, search scope, limitations, next action, and any linked reviewed assessment IDs. A checked-no-evidence outcome is not unsupported. If policy/access prevented checking, record unavailable or not attempted accurately and preserve last success, not a successful check. Completeness means every target cell has an honest assessed or blocked disposition with recorded scope, never every agent supports all leaves. Report reviewed fraction, positive/negative scoped claims, gaps and date separately; no usage, market share or readiness inferred.

### Pilot then full baseline

1. Freeze contract and manifest; pilot Hermes, OpenClaw and ChatGPT dots to cover open/self-hosted and managed models. Research all 18 canonical targets + 24 leaf targets + frozen controls per pilot agent (54 canonical, 72 granular, ≥21 control cells); sources and limitations recorded; no minimum positive matches. Source reviewer examines every material assertion and checks all probe/cell outcomes against actual scope. Resolve disagreement or downgrade to unknown, preserve original insufficiency. Pilot is accepted into feature integration before scale work; not product-wide proof.
2. Expand the same manifest to 21 agents in disjoint lanes based on canonical catalog categories: managed (8, including Dots), open-source/self-hosted (6, including Hermes/OpenClaw), emerging (7). Retain pilot evidence; reuse reviewed pilot cells unless source changes, not counted twice. For each targeted cell perform bounded official source review or explicitly record actual access blocker/not attempted; independently review every material new positive/negative/conditional/withdrawal assertion, exact source and agent, date, mode, scope, status, plus completeness and honest blocked disposition. Sample unknowns with explicit reason and source log. Zero fabricated records; allow real coverage gaps. Candidate batches separate branch/paths, no common accepted file writes by parallel research lanes.
3. Integrate deterministic candidate batches with uniqueness, reference validation, preserved legacy data and frozen denominators. Report whole vs reviewed target cells, actual material coverage, disjoint agent counts and blockers. Publish only via independently reviewed data PR with owner approval.

## Source tracking

Reuse exact permitted official sources; candidate additions require canonical source ID, official identity, reason, scope, retrieval feasibility/access and last check. Proposed alternate surface ≠ new scheduled collector. Community sources, public workshops and other use-case research are outside this official capability corpus. New source IDs and changes to collection scope require separate reviewed source registry/feasibility decision. Do not enable a crawler, add unapproved runtime access, or imply actual scheduled source coverage. Store material research decisions in Phase 3 findings and source feasibility/registry proposals, not routine chat alone.

## CI / review

C309 backend must implement `scripts/validate-capability-coverage.mjs` and `tests/capability-coverage.test.mjs`, wiring the validator into combined CI before C310 begins. C318 owns the deterministic data batch integration CLI. Explicitly separate validator modes: pilot/category candidate mode checks exactly every assigned frozen agent and its leaf/control targets, rejecting a missing assigned cell or any extra other-agent cell; strict combined mode requires the full frozen all-21 target set across each separate dimension and rejects absent sibling batches. Subset validation cannot be represented as full baseline coverage. Reject missing/duplicate target cells, unknown references, cross-agent mismatch, malformed dates, fabricated reviewed status without evidence/source outcome, coverage double count when pilot reused, changing denominator without versioned manifest review, invalid status on unavailable/not attempted, overwrite of published history, unsupported from lack of evidence. Validate exact manifest and source traceability; all source wording checked independently, and CI cannot prove it. No label of reviewed, tested or supported solely from cell existence. Report no claim of newly active scheduled monitoring or live agent test.

Coverage keys include agent, target kind/ID and optional probe identity. Primary 18-row profile always displays, including not attempted; remaining 32 leaves outside the 24-target baseline display unreviewed unless explicit separately reviewed observations exist. No artificial denominators by linking records. Reuse source checks across targets only with independently reviewed explicit mode/claim scope. Strict per-lane and combined validation reconciles all three denominators independently; pilot reused once. No extra crawler or scheduler.
