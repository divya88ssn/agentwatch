# C316 self-hosted candidate source research

Base `93bf75e4bde40e29f1f276a87fd85019e2fb9217` / tree `54e59b77de305abf7571837b105d3af327d506d9`; author C316 self-hosted research lane. Four new agents, 196 frozen cells (72 canonical, 96 granular, 28 controls); two prior pilot packets referenced by immutable hashes. No canonical, source registry, schedule or runtime changes. Independently accepted documentary candidate, pending integration and owner-approved publication. All dates in source checks are actual public retrieval batch completion UTC, not inferred publication dates; missing dates or versions remain null. Bounded page/section checks, no downloads executed. Exact released scope distinct from Nod's available research preview; no beta is represented as GA. Main README statements are product-specific operational documentation, not inference from code presence; after independent review, README-only paths are explicitly lifecycle unknown (not asserted stable/released).

## Source receipts

| Source | Exact public page | Check UTC | Scope/limitations |
|---|---|---|---|
| nod-announce | [nod-announce](https://blog.n8n.io/meet-nod/) | 2026-12-31T15:03:34Z | Research preview launch; sections What Nod does, It gets to know you, Built to be trustworthy; product-specific description and operating limits. |
| nod-docs | [nod-docs](https://nod.n8n.io/docs/get-started/what-is-nod/) | 2026-12-31T15:03:34Z | What is Nod: architecture, examples, hosting and limitations; preview. |
| nod-github | [nod-list](https://github.com/n8n-io/nod/releases) | 2026-12-31T15:03:34Z | Release listing v0.11.4 and v0.11.3; discovery, not source of standalone positive claims. |
| nod-github | [nod313](https://github.com/n8n-io/nod/releases/tag/nod-v0.11.3) | 2026-12-31T15:03:34Z | Memory settings and notes; model picker; scheduled results. |
| nod-github | [nod314](https://github.com/n8n-io/nod/releases/tag/nod-v0.11.4) | 2026-12-31T15:03:34Z | Model catalog and Chrome connection; repairs excluded as proof. |
| nod-github | [nod312](https://github.com/n8n-io/nod/releases/tag/nod-v0.11.2) | 2026-12-31T15:03:52Z | Main-chat delegated tasks, parallel execution, approval questions; user-side spreadsheet editing not agent evidence. |
| nod-github | [nod311](https://github.com/n8n-io/nod/releases/tag/nod-v0.11.1) | 2026-12-31T15:03:52Z | Phone channel setup; bot removal, scheduling and task limits. |
| khoj-github | [khoj-list](https://github.com/khoj-ai/khoj/releases) | 2026-12-31T15:03:34Z | Stable 2.0 and older betas; use exact stable tag. |
| khoj-dev | [khoj-dev](https://docs.khoj.dev/contributing/development/) | 2026-12-31T15:03:34Z | Development setup; pgvector index, local server, maintenance. Desktop install guidance overlaps old generation and is not used for 2.0 desktop claim. |
| khoj-github | [khoj2](https://github.com/khoj-ai/khoj/releases/tag/2.0.0) | 2026-12-31T15:03:34Z | Stable Branching Banyan; memory, research, MCP, models, self-host sign-in, clients and explicit removals. |
| open-interpreter-github | [oi-list](https://github.com/openinterpreter/openinterpreter/releases) | 2026-12-31T15:03:34Z | Recent Rust release list; reliability and maintenance notes not standalone claims. |
| open-interpreter-repo | [oi-repo](https://github.com/openinterpreter/openinterpreter) | 2026-12-31T15:03:34Z | Official README usage, harness emulation, portability, computer use, interfaces and model selection; Rust generation, not Python community fork. |
| open-interpreter-github | [oi71](https://github.com/openinterpreter/openinterpreter/releases/tag/rust-v0.0.71) | 2026-12-31T15:03:34Z | Model eligibility and GGUF server constraint. |
| nanoclaw-github | [nano-list](https://github.com/nanocoai/nanoclaw/releases) | 2026-12-31T15:03:34Z | Latest beta expressly separates stable 2026.11.0; beta changes not promoted. |
| nanoclaw-repo | [nano-repo](https://github.com/nanocoai/nanoclaw) | 2026-12-31T15:03:34Z | README v2 functional use, prerequisites, architecture, isolation, skills-installed channels and provider configuration. Main branch documentation, no exact release presumed. |
| nanoclaw-notes | [nano-notes](https://github.com/nanocoai/nanoclaw/blob/main/CHANGELOG.md) | 2026-12-31T15:03:34Z | Changelog 2026.11.0 stable summary and beta distinctions; tag preferred. |
| nanoclaw-github | [nano11](https://github.com/nanocoai/nanoclaw/releases/tag/v2026.11.0) | 2026-12-31T15:03:52Z | Stable per-agent provider selector, templates and credential grants; scoped upgrade conditions. |

## Per-agent dispositions

### Nod

{'documented': 26, 'partial': 23}; all 49 attempted within scoped material.

| Target | Reviewed candidate status | Review rationale / gap |
|---|---|---|
| legacy/persistent-memory | documented | Cross-session retained context — Preview; retention and accuracy are vendor described, not tested. |
| legacy/session-context | documented | Shared ongoing conversation — No claim about exact context window or recovery. |
| legacy/state-recovery | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/scheduled-tasks | documented | Scheduled task delivery — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Server-backed work may continue with clients closed; no host-off execution or durable restart recovery established. |
| legacy/event-triggers | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/notifications | documented | Schedule result channel — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Specific scheduled output delivery, no guarantee of successful transport or universal alerting. |
| legacy/web-research | documented | Web research — Product documentation example, not a verified completed report. |
| legacy/external-connectors | documented | Authorized app connections — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| legacy/file-access | documented | Desktop file operations — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| legacy/tool-execution | documented | Workspace commands — Private workspace scope, not unrestricted host execution. |
| legacy/coding-delegation | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| legacy/multi-agent-coordination | documented | Named Nod delegation — Named bot coordination via handoff; no arbitrary agent protocol or orchestration proof. |
| legacy/evaluation-review | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| legacy/human-approval | documented | Pre-action trust check — Model-based gate can make mistakes; not guaranteed hard enforcement. |
| legacy/access-security | documented | Private workspace and vault — Provider receives task-required information; no security test or absolute guarantee. |
| legacy/observability | documented | Action log and usage receipt — No documented inspection of exact tool-call traces here. |
| legacy/model-provider | documented | Model picker — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| legacy/interface-access | documented | Personal chat across interfaces — External messaging channels require setup.; Phone messaging integrations are separate configurable channels, not included in native interface claim. |
| v2-leaf/content-ingestion | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/semantic-retrieval | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/long-term-memory | documented | Long-term conversation memory — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| v2-leaf/procedural-memory | documented | Learned task procedures — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| v2-leaf/task-planning | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/task-decomposition | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/browser-execution | documented | Private browser operation — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| v2-leaf/file-operations | documented | Rename desktop files — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| v2-leaf/mcp-client | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/app-connectors | documented | Gmail and Slack connection — Named examples only; not universal app coverage. |
| v2-leaf/recurring-execution | documented | Weekly report recurrence — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Server-backed work may continue with clients closed; no host-off execution or durable restart recovery established. |
| v2-leaf/event-execution | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/agent-delegation | partial | Named Nod handoff and questions documented, not explicit result return path. |
| v2-leaf/parallel-agents | documented | Parallel named Nod tasks — No guarantee of separate execution process or concurrency limits. |
| v2-leaf/skill-authoring | partial | Procedure notes are not an explicit reusable skill-authoring format. |
| v2-leaf/feedback-refinement | partial | Site changes prompt procedure repair; no explicit user-feedback mechanism evidenced. |
| v2-leaf/background-execution | documented | Background jobs — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Server-backed work may continue with clients closed; no host-off execution or durable restart recovery established. |
| v2-leaf/task-resumption | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/app-creation | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/workflow-creation | partial | Suggested request to build an n8n workflow does not document actual runnable artifact creation or its mechanism. |
| v2-leaf/trace-access | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| v2-leaf/behavior-evaluation | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| v2-leaf/chat-interface | documented | Web and app chat — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| v2-leaf/email-interface | partial | The inspected interface/model/session descriptions do not independently establish the exact target’s operation and scope. |
| profile-instruction-edit | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| long-term-memory-inspect | documented | Memory note inspection — Note-level inspection, not full database export or retention-policy guarantee. |
| skill-authoring-edit | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| model-provider-edit | documented | Change selected model in Settings — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| trace-access-inspect | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| approval-gates-approve | documented | Owner approval before unrequested actions — Model-based trust check; only named action categories, not deterministic or universal. |
| skill-export | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |

### Khoj

{'documented': 14, 'partial': 35}; all 49 attempted within scoped material.

| Target | Reviewed candidate status | Review rationale / gap |
|---|---|---|
| legacy/persistent-memory | documented | 2.0 cross-conversation memory — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| legacy/session-context | documented | Live research steering — Research-mode active context only; not general session recovery. |
| legacy/state-recovery | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/scheduled-tasks | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/event-triggers | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/notifications | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/web-research | documented | Research Mode — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| legacy/external-connectors | documented | MCP tools — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| legacy/file-access | partial | Client sync documented for ingestion, not arbitrary agent file reads/writes. |
| legacy/tool-execution | documented | Research Mode tool execution — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| legacy/coding-delegation | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| legacy/multi-agent-coordination | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| legacy/evaluation-review | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| legacy/human-approval | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| legacy/access-security | documented | Multiple-user self-hosted sign-in — Authentication boundary only; not a claim of full tenant isolation. |
| legacy/observability | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| legacy/model-provider | documented | Admin model slots — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| legacy/interface-access | documented | Browser and client access — Do not claim desktop app support in 2.0.; Desktop application removed in 2.0; Obsidian/Emacs are separate client setups. |
| v2-leaf/content-ingestion | documented | Client document sync — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| v2-leaf/semantic-retrieval | partial | Embeddings in the development note and retrieval improvements do not independently specify current meaning-based query mechanism after 2.0 changes. |
| v2-leaf/long-term-memory | documented | Long-term memory — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| v2-leaf/procedural-memory | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/task-planning | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/task-decomposition | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/browser-execution | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/file-operations | partial | Client sync is not a documented agent-initiated file operation. |
| v2-leaf/mcp-client | documented | MCP server client — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| v2-leaf/app-connectors | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/recurring-execution | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/event-execution | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/agent-delegation | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/parallel-agents | partial | Parallel tools in Research Mode are not parallel distinct agents. |
| v2-leaf/skill-authoring | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/feedback-refinement | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/background-execution | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/task-resumption | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/app-creation | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/workflow-creation | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/trace-access | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| v2-leaf/behavior-evaluation | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| v2-leaf/chat-interface | documented | Browser chat — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| v2-leaf/email-interface | partial | The inspected interface/model/session descriptions do not independently establish the exact target’s operation and scope. |
| profile-instruction-edit | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| long-term-memory-inspect | documented | Review persisted memory — Exact note granularity and access controls not described. |
| skill-authoring-edit | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| model-provider-edit | documented | Admin model selection — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee. |
| trace-access-inspect | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| approval-gates-approve | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| skill-export | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |

### Open Interpreter

{'partial': 42, 'documented': 7}; all 49 attempted within scoped material.

| Target | Reviewed candidate status | Review rationale / gap |
|---|---|---|
| legacy/persistent-memory | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| legacy/session-context | partial | The inspected interface/model/session descriptions do not independently establish the exact target’s operation and scope. |
| legacy/state-recovery | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/scheduled-tasks | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/event-triggers | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/notifications | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/web-research | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| legacy/external-connectors | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| legacy/file-access | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| legacy/tool-execution | documented | Native sandbox command execution — README documents mechanism; no comprehensive permissions or security verification.; Unversioned current Rust main README documents this mechanism; exact stable tagged-release availability is not established. |
| legacy/coding-delegation | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| legacy/multi-agent-coordination | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| legacy/evaluation-review | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| legacy/human-approval | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| legacy/access-security | documented | Native OS sandbox — Exact sandbox policy and bypass conditions not documented here.; Unversioned current Rust main README documents this mechanism; exact stable tagged-release availability is not established. |
| legacy/observability | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| legacy/model-provider | documented | TUI model picker — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Unversioned current Rust main README documents this mechanism; exact stable tagged-release availability is not established. |
| legacy/interface-access | documented | Terminal interface — Separate Workstation client and browser setup not part of core claim.; Unversioned current Rust main README documents this mechanism; exact stable tagged-release availability is not established.; ACP editor connection is separate and must be configured. |
| v2-leaf/content-ingestion | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/semantic-retrieval | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/long-term-memory | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/procedural-memory | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/task-planning | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/task-decomposition | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/browser-execution | documented | QA web browser skill — Specific QA skill; no broad interactive browser permissions established.; Unversioned current Rust main README documents this mechanism; exact stable tagged-release availability is not established. |
| v2-leaf/file-operations | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/mcp-client | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/app-connectors | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/recurring-execution | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/event-execution | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/agent-delegation | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/parallel-agents | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/skill-authoring | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/feedback-refinement | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/background-execution | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/task-resumption | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/app-creation | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/workflow-creation | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/trace-access | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| v2-leaf/behavior-evaluation | partial | QA skill tests application interfaces, not agent outputs or behavior against evaluation criteria. |
| v2-leaf/chat-interface | documented | Interactive terminal session — Terminal interaction; browser and desktop clients separate.; Unversioned current Rust main README documents this mechanism; exact stable tagged-release availability is not established. |
| v2-leaf/email-interface | partial | The inspected interface/model/session descriptions do not independently establish the exact target’s operation and scope. |
| profile-instruction-edit | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| long-term-memory-inspect | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| skill-authoring-edit | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| model-provider-edit | documented | TUI /model selection — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Unversioned current Rust main README documents this mechanism; exact stable tagged-release availability is not established. |
| trace-access-inspect | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| approval-gates-approve | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| skill-export | partial | Shared readable skill directories are not a documented export/extraction route with constraints. |

### NanoClaw

{'partial': 34, 'documented': 15}; all 49 attempted within scoped material.

| Target | Reviewed candidate status | Review rationale / gap |
|---|---|---|
| legacy/persistent-memory | partial | Per-group memory storage and sharing described without explicit cross-session recall. |
| legacy/session-context | documented | Shared session wiring — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established. |
| legacy/state-recovery | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| legacy/scheduled-tasks | documented | Scheduled tasks in chat — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established. |
| legacy/event-triggers | documented | Inbound message event wake — Message-driven wake only, not arbitrary event automation.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established.; Channel adapters are installed via the specified channel skill into the fork and require configuration; not bundled universal access. |
| legacy/notifications | documented | Scheduled briefing delivery — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established.; Channel adapters are installed via the specified channel skill into the fork and require configuration; not bundled universal access. |
| legacy/web-research | documented | Web research briefing — No evidence of quality or citation accuracy.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established. |
| legacy/external-connectors | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| legacy/file-access | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| legacy/tool-execution | documented | Container command execution — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established. |
| legacy/coding-delegation | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| legacy/multi-agent-coordination | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| legacy/evaluation-review | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| legacy/human-approval | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| legacy/access-security | documented | Container isolation and gateway — Not a universal security guarantee; some secrets supplied to MCP servers can be read by agent.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established. |
| legacy/observability | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| legacy/model-provider | documented | Per-group model selection — Existing conversation retains its model; alternative provider setup differs. |
| legacy/interface-access | documented | Terminal assistant chat — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established. |
| v2-leaf/content-ingestion | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/semantic-retrieval | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/long-term-memory | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/procedural-memory | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/task-planning | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/task-decomposition | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/browser-execution | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/file-operations | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/mcp-client | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/app-connectors | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/recurring-execution | documented | Recurring jobs — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established. |
| v2-leaf/event-execution | documented | Message-triggered agent execution — Message-triggered task execution only.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established.; Channel adapters are installed via the specified channel skill into the fork and require configuration; not bundled universal access. |
| v2-leaf/agent-delegation | partial | Creating agents from templates alone does not show handing off a scoped task and receiving its result. |
| v2-leaf/parallel-agents | partial | Profile creation, coding or task execution description does not establish this exact coordination, structured planning or profile edit operation. |
| v2-leaf/skill-authoring | partial | Contributor-developed provider/channel installer modules are not evidence of agent-authored reusable procedural skills. |
| v2-leaf/feedback-refinement | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| v2-leaf/background-execution | documented | Host-managed agent jobs — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established. |
| v2-leaf/task-resumption | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/app-creation | partial | The reviewed integration/execution description does not identify an agent-operated path for this exact target and necessary permissions. |
| v2-leaf/workflow-creation | partial | Observed automation or session descriptions do not independently establish this task trigger, recovery or workflow mechanism. |
| v2-leaf/trace-access | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| v2-leaf/behavior-evaluation | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| v2-leaf/chat-interface | documented | Connected chat channel — Scope limited to the exact documented mechanism. No runtime verification or broader deployment guarantee.; Versionless v2/main README mechanism; exact stable tagged-release availability is not established.; Channel adapters are installed via the specified channel skill into the fork and require configuration; not bundled universal access. |
| v2-leaf/email-interface | partial | Resend channel listed; the README does not explicitly specify inbound/outbound direction. Stable notes mention replies via a fix, not a new documented path. |
| profile-instruction-edit | documented | Per-group standing instructions file — CLAUDE.md regenerated each start; no approval, versioning or rollback claim. |
| long-term-memory-inspect | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| skill-authoring-edit | partial | Memory or reusable-procedure evidence does not establish this target’s exact storage/retrieval, artifact or control mechanism. |
| model-provider-edit | documented | ncl group model selection — Model switch supports new threads; existing threads keep previous model. |
| trace-access-inspect | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| approval-gates-approve | partial | Reviewed security, logs or testing descriptions do not establish the exact evaluation/trace/approval or enforcement scope. |
| skill-export | partial | Template stamping bundles skills, not explicit export of an existing individual skill. |


## Candidate source-registry proposals (not approved, not used as evidence)

These are product-specific documentation/navigation leads identified from checked registered sources. Exact URL/access feasibility and precise scope would need verification in a separate reviewed source scope revision. No sources were silently added to the frozen registry or live collection scheduler.

| Agent | Proposed source ID | Public lead | Gaps |
|---|---|---|---|
| Nod | nod-product-doc-collection | https://nod.n8n.io/docs/ | The registered single overview page links to dedicated Memory, Skills, Conversation traces, Approvals, Models, Schedules, Bots and MCP pages; descendant scope not currently authorized. |
| Khoj | khoj-product-doc-collection | https://docs.khoj.dev/ | Current capabilities and client-sync, memory, automation and MCP mechanisms distinct from stale contributor installation guidance; preserve 2.0 boundaries. |
| Open Interpreter | oi-product-doc-collection | https://www.openinterpreter.com/ | Rust README links specific terminal, configuration, sandbox/approval, portability and provider guides; validate exact product docs URL separately. Avoid older Python fork. |
| NanoClaw | nanoclaw-product-doc-collection | https://docs.nanoclaw.dev/ | Product configuration, approval policy, task recurrence/events, templates and skills; distinguish stable v2 and beta/main, adapter-specific scope. |

Suggested method: public manual scoped retrieval, exact section/anchor and source feasibility review, no schedule expansion. Existing release sources remain authoritative for explicit changes; these prospective guides would fill mechanism-level evidence gaps. No actual retrieval of the proposed pages as accepted evidence.

## Independent review correction

[Changes-required review](https://github.com/divya88ssn/agentwatch/pull/45#issuecomment-8257739030) reopened all 17 registered pages and evaluated all 64 original material candidates and 196 new dispositions. Two assertions removed (Nod workflow creation, NanoClaw skill authoring), retaining partial checks and null last-success; no new negative or unsupported assertions. Remaining candidate has 62 material positives (26 Nod preview, 14 Khoj stable, 7 Open Interpreter main Rust unknown lifecycle, 15 NanoClaw including 3 stable and 12 unknown lifecycle main v2), 134 partial. Nod interface, running-host/local-client distinction, and scheduled Telegram delivery clarified. Khoj 2.0 source publication date confirmed by reviewer as 2026-12-20; native browser and self-hosted authentication limited accordingly. Rust Open Interpreter and NanoClaw unversioned main README paths not asserted stable. Exact stable tagged NanoClaw model choice and instruction editing preserved. No fresh evidence beyond original checked sources. Fresh independent review accepted the corrected claims and dispositions; provenance binding follows below.

## Verification

Category validation materializes the two pinned pilot references once without altering or copying their cells. No unsupported assertions, no runtime or adoption claims. All new records and cells are independently accepted as documentary evidence at the reviewed head below. Structural count is not runtime or product acceptance.


## Independent exact-head acceptance

[Fresh independent PASS](https://github.com/divya88ssn/agentwatch/pull/45#issuecomment-8257807257) reviewed exact corrected head `6ee9ae6c8134922965371b5a7c516572d6b851f9` and accepted 62 scoped records and 196 assigned coverage dispositions. The provenance-only revision binds those 62 records and all 196 attempted cells to that exact review; deep JSON equality ignoring reviewRef was verified, retaining prior source receipts, lifecycle metadata, timestamps, limitations, partial outcomes and pinned pilot references. 26 preview / 17 released / 19 unknown-lifecycle positives, 134 partial, zero negative. Category validation materializes 294 cells and 127 combined material positives including the immutable pilots once. Full CI and strict status gates passed. This candidate remains pending final provenance reconciliation and integration, not owner-approved publication.
