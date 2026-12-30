# Phase 2 — release intelligence / capability atlas
Status: proposed implementation on a feature branch; release only after owner acceptance. Phase 1 requirements remain applicable.

## Goal
Turn an official release catalog into an evidence-backed view of what changed, how agent capabilities evolve, and what user workflows the evidence suggests might be possible. This is a research/market-intelligence application, not an execution service or independent certification of agent readiness.

## User flows
1. Agent Explorer: retain category/agent selection and dated release/roadmap views; add release summaries, individual changes and links to related capabilities. Preserve links to the original release and evidence notes. Explicitly distinguish not yet analyzed, partial, no material changes, and unavailable.
2. Capability Atlas: browse a shared six-theme, 18-capability taxonomy. Select any capability to see associated agents and a chronological, status-labeled change trail. Show direct evidence versus analytical mapping; absence is not a lack of support.
3. Workflow Explorer: browse five initial workflow templates, their required capabilities and limitations. Select a workflow and compare agent-level requirement evidence (evidence found, conditional, not evidenced); navigate back to the underlying change and original release. Never claim end-to-end validated or rank agents by inferred readiness.

## Acceptance criteria
| ID | Requirement | Acceptance evidence |
|---|---|---|
| P2-01 | Preserve source backbone and provenance | No mutation of existing release identities/status/date/source; new intelligence joins stable releaseId. Unanalyzed release and no source evidence explicitly unknown. Every displayed feature change links official source and evidence note. |
| P2-02 | Release understanding | Pilot data for OpenClaw and Hermes contains genuine source-checked original paraphrases and discrete changes with change kinds added/improved/fixed/removed/security/other. Analysis coverage is counted by actual releaseId and status, not total catalog entries. |
| P2-03 | Capability taxonomy | 18 stable unique capability IDs under six themes, definitions, many-to-many change mappings (direct/inferred plus rationale), reject dangling/duplicate references. Taxonomy changes separate from vendor claims. |
| P2-04 | Workflow templates | five independent user workflow templates; require one or more known capability IDs, clear limitations and supporting evidence. For each agent and requirement, show evidence found, conditional or not evidenced; do not report feature absence or end-to-end validated status. |
| P2-05 | Explorer experience | preserve category/agent and original Phase 1 release/roadmap behavior; capability and workflow navigation and source traceability; responsive accessible controls, keyboard use, explicit empty coverage states. Comparisons distinguish superseded, prerelease or roadmap evidence. |
| P2-06 | Incremental processing | external collector records useful source inputs for new/materially changed notes. Intelligence is an explicit reviewed candidate analysis, never auto-generated from missing text. Detect repeat observations without duplication, preserve verified history on failure, separately flag partial and unavailable. One-time pilot backfill and weekly incremental audits have distinct scopes. |
| P2-07 | Data validation and tests | deterministic validation rejects unknown release/feature/capability IDs, invalid enum/duplicate data, bad or missing provenance, invalid workflow references; tests include direct stable evidence vs conditional prerelease/inference vs missing/removed/fix-only; build/QA at exact reviewed SHA. |
| P2-08 | Governance | specs/task lanes and review profiles in repo; same static hosting model, no browser-side vendor/model calls. No schedule, merge, deployment or authorization changes as part of Phase 2 implementation. Owner sees exact coverage and reviews PR before integration. |

## Scope and limits
Initial pilot: OpenClaw and Hermes only; target a bounded subset of traceable actual releases. UI must display analyzed release count, status distribution, and explicitly mark remaining 19 agents and older unreviewed pilot releases as not yet analyzed. A source note with no material feature changes may be analyzed without a feature record; unavailable means evidence missing, not no changes. Multiple changes per release and multiple mappings per change are permitted. No fabricated records, planned releases inferred from changelog text, historical release rewrite, bulk vendor-content copying, paywall bypass, new database, LLM service, hosted job, deployment, or automated publication. Future full historical backfill or refresh of the other agents is separate approved work.
