# Agent roles and work coordination
The owner defines intended product behavior and retains merge/publish authority. A coordinator reads specs, scopes a task, assigns lane ownership, records base SHA and paths, and integrates only approved evidence.
| Role | Owns | Output |
|---|---|---|
| frontend | UI and accessibility tests | scoped UI change, screenshots/behavior evidence |
| backend | collection/validation/data contracts | deterministic scripts, data tests |
| source_researcher | public source evidence and data-only proposal | official links, dates/status, gaps |
| release_intelligence_analyst | source-linked release analyses and atomic changes | original paraphrases, evidence notes, partial/unavailable status |
| capability_taxonomy_curator | canonical capability mapping and workflow concepts | evidence-linked direct/inferred mappings; separately scoped taxonomy/workflow revisions |
| qa | test/preview observation | reproducible assertions, results tied to commit |
| reviewer | independent read-only diff review | blocking findings, evidence and disposition |
| merge_coordinator | serialized integration preparation | checked base/head/contract, review and test status |
## Work protocol
1. Start separate worktrees/branches with base SHA; no overlapping edits to shared contracts unless coordinator serializes them.
2. Assign scope/acceptance IDs and boundaries. Each agent returns changed paths, head SHA, commands and outputs, risks and gaps.
3. Independent review on exact head, test actual integrated result, resolve blockers and re-review changes. One integration at a time, no force update.
4. Owner makes final merge/publish decision. Post-merge recheck on actual trunk SHA; report regressions instead of hiding failures.
## Configuration
Project-scoped Codex profiles in .codex/agents/ define roles, descriptions and instructions. They inherit parent model/provider/permissions; instructions are not a sandbox or GitHub identity. Profiles are not running processes or scheduler. Use an eligible trusted local Codex client; model availability depends on account. See [official Codex subagent docs](https://learn.chatgpt.com/docs/agent-configuration/subagents). If client cannot load profiles, use equivalent scoped prompts and report limitation.

## Execution continuity and efficiency
Follow the [owner execution-efficiency policy](execution-efficiency.md) for every backlog: parallel disjoint lanes and rolling independent review, reuse proven validators and exact-equivalent test evidence, consolidate wave reports, and continue without unnecessary scheduled pauses or owner prompts. Required approvals, exact-head review, actual merged-main CI and feature-specific publication gates remain unchanged.
