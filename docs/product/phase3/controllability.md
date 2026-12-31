# F3-04 — Agent controllability and behavioral optimization comparison

**Requirement P3-04.** Roadmap C3-03/C3-04. Tasks C308, C313 (and pilots C309/C310). Status proposed.

## User outcome

Ask how much documented control an independent builder has over an agent's behavior: what can be inspected, modified, evaluated, governed and transferred; what is opaque, beta, plan-bound or not verified. User can open a preset comparison from Capability Atlas, select agents/control surface and drill into the actual scoped evidence. This assesses feasibility of future expert-development/assurance concepts; it is not an optimization product, independent runtime test, security audit, risk score or willingness-to-pay signal.

### Lens probes / capabilities

Introduce `data/controllability-lens.json` solely as ordered definitions/probes linked to v2 leaf IDs, legacy IDs or model-provider facet; control-specific attributes use the F3-02 scoped assessment schema (targetKind/targetId, typed controlProbeId/controlAction, assertion, evidence, mode, lifecycle and limitations), not duplicated platform flags. Each probe describes the exact control level/action sought. Probe-specific evidence is required; a general capability link does not establish that control.

| Control group | Research probes and exact distinctions |
|---|---|
| Instructions and configuration | inspect instruction/config; edit within permitted scope; version/change provenance, rollback or support limits |
| Context and memory | inspect, edit, scope, export/import; distinguish conversation context, episodic facts, retained procedures and raw corpus; permission constraints |
| Skills and expertise | author/reuse/share skill, export/import compatible format, approve changes, version/lock; no transfer of validated behavior claim |
| Execution and integrations | MCP client/server, tools/APIs/hooks, permissions, model selection, runtime and profiles; read vs write, documented integration points |
| Visibility and evaluation | trace/log access, tool-call/output visibility, replay/simulation, evaluation, failure artifacts; generic analytics not full traces |
| Governance and deployment | approval gates, policy/permission/sandbox scope, audit trail, approved change apply/rollback; tool-specific vs hard-enforced, optional vs required |
| Portability conditions | export of instructions/skills/data with exact documented format, dependencies, destination compatibility where documented; separate each from actual validated transfer (not tested in Phase 3) |

Control action values `inspect`, `edit`, `export`, `import`, `execute`, `test`, `approve`, `rollback` as applicable; don't assume all actions for all probes. Each selected control probe must have explicit definitions of expected behavior, allowed target types, evidence needed and exclusions. Freeze probe IDs/target links with C308 before research. Mode and evidence come from scoped observations; a probe-specific assertion may reference a documented leaf but must explicitly support the control action. Model provider facet is always retained.

## UX and boundaries

Preset view proposed `#atlas-v2/controls` (reserved route before leaf matching; reject collision). Filters group, action, agent and evidence/scope; show available paths plus explicit unknown, conditional availability and source, not weighted agent rank or broad "controllable" label. Link to same v2 capability detail and original evidence, related historical context when supported. Export/import of a skill format ≠ portable professional expertise; logs ≠ independent observability integration; configuration edit ≠ permission to operate. No real execution, writes or access to runtime/user data in Phase 3. Demo fixtures are synthetic and not published as evidence.

## CI / verification

C308 curator and backend implement `tests/controllability-lens.test.mjs`, extend the assessment validator with probe/target/action validation and ensure it is wired into CI before pilot. C313/C321 add graphical QA. Validate unique probe IDs, target IDs and action enum, no duplicate/conflicting links, no source-less control assertion, reject positively inherited path, explicit limitation/scoped evidence, conditional/unverified/no access and contradictory context. Render groups/filters with keyboard and narrow/wide layouts; deep-link reserved route and browser history; compare the same underlying scope across two platforms, preserve source links. Pilot independent reviewer verifies actual supported action vs adjacent capability. Every published assertion independently reviewed; no unsupported portability/optimization score.

Retain this standalone comparison explicitly: link from the agent-first selected profile with that agent selected, and from domain/comparison views. Do not replace the 18-row profile or domain browser. Control probe target kind and action are explicit; never attach model-provider legacy and facet by a bare slug. Same source can be referenced but no inherited support. QA tests selected-agent navigation/back and multi-agent comparison.
