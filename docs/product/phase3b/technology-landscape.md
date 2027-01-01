# Phase 3B.1 — Technology Landscape: semantic category intelligence

**December 31, 2026 (Eastern); owner-authorized Landscape implementation, working UI review pending.** This is the only active proposed Phase 3B implementation. Do not implement Competitive Intelligence or Technology Evolution until the owner has reviewed the actual working Landscape UI, iterated on it and authorized continuation. Preserve Phase 3A as accepted.

## User question and outcome

**How do managed, self-hosted and emerging agents differ in their capabilities?** Help the researcher understand what kinds of work, behaviors and operating models each category enables and how the categories differ. Do not merely re-display the capability support matrix, counts or raw domain headings; the product is digestible, human-readable intelligence derived from reviewed evidence.

User-facing illustrative pattern (not a factual category claim):
- Capability inputs: procedural memory, reusable skill authoring, feedback-driven refinement.
- Enabled behavior: develop and reuse expertise across tasks rather than teaching the same procedure from scratch.
- Where evidence supports it, explain how agents accomplish this differently (built-in reuse, user configuration, external connection, bespoke code) and where restrictions apply.
- Evidence: named contributing agents, exact scoped assessment and source links. No claimed workflow outcome, profitability, productivity gain or actual adoption from documentation alone.

## Proposed experience

Add a Landscape entry to the existing interface without modifying the original Capability Atlas sidebar, Agent Compare, Canonical Profile, control view, release routes or Use Case Registry. Default to an overview of all three categories; a small number of readable comparative takeaways orient the user. Expose category summaries and outcome-oriented comparative cards. Examples of card content:
- **What this enables**: clear functional possibility or behavior.
- **How it differs across categories**: compare documented approaches; name supporting agents and scope rather than universalizing.
- **Why it matters**: direct practical implication, not a measured business value claim.
- **Inspect evidence**: progressive disclosure of domains, granular capabilities, implementation modes, applicability, lifecycle, source and check date; display evidence gaps/denominators here where relevant.

The 12 existing domains provide an organizing input and drilldown structure rather than a raw default table. Do not introduce an unrelated taxonomy. All 21 agents must be in scope; all 12 domains must be represented or explicitly described as having insufficient material for a differentiation claim. No blanket group-wide assertion from a single agent. Do not make missing evidence the main experience; do not hide uncertainty if it materially affects a finding. Maintain mobile and keyboard access. No additional foreground filter wall. Proposed layout and wording remain subject to review of the working UI.

## Candidate comprehension example (existing accepted evidence only)

**Have work start when it is useful, without asking again.** Lead with three named product examples, not mode labels, demonstrating different user choices in the Automation domain. Resolve these exact accepted paths against the baseline [evidence expansion](https://github.com/divya88ssn/agentwatch/blob/15aacf7d12e4ec1517ef293be7be66ad362c2a7f/data/capability-evidence-expansion.json) during implementation.

- **Managed — Dots:** Set a recurring check; the [official getting-started guide](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot) illustrates a morning calendar review. Path `cee-pilot-dots-schedule-execution-scheduled-tasks`.
- **Self-hosted — Hermes:** Schedule work on the running gateway; a user-supplied pre-check can skip invoking the model when the input state does not justify a run. The scheduler and the bespoke pre-check are distinct. Paths `hermes-cee03-schedule-execution` and `hermes-cee09-conditional-execution`; [official cron documentation](https://hermesagent.com/docs/user-guide/features/cron#skipping-the-agent-entirely-wakeagent).
- **Emerging — Town:** Schedule a task for a chosen start time. Path `cee-remaining-breadth-town-schedule-execution-01`; [official updates](https://www.town.com/updates). This evidence alone does not establish a recurrence restriction or a particular delivery mechanism.

The comparison is between named, scoped examples, not category-wide defaults, mutually exclusive alternatives, evaluated performance or observed end-to-end workflows. During the owner review, ask whether the reader can identify (a) which example illustrates a morning calendar review and (b) what setup allows a scheduled Hermes run to be skipped based on a supplied predicate, without opening the capability matrix. Fail the sample if the reader infers Town cannot recur or generalizes one example to an entire category. This is one optional comprehension fixture within the existing checkpoint, not an expanded source or feature scope.

## Semantic data layer (proposed contract, not current implementation)

Use the accepted catalog, taxonomy, assessments, accepted evidence expansion and coverage. Existing records remain the source of truth. The new semantic metadata is a reviewed interpretation layer, not another capability assessment, use-case claim or source registry. For a concise immutable finding store:
- Stable finding ID and owning domain or explicit cross-domain references; category IDs and contributing agent IDs.
- Human-readable heading, enabled behavior/functional possibility, mechanism, bounded contrast and material limitations.
- References to exact existing assessment record IDs and scoped paths; source references resolved via existing detail views.
- Explicit interpretation classification (direct paraphrase or bounded synthesis), lifecycle/scope qualifiers, date of interpretation, reference snapshot/fingerprint, reviewer status.
- If combining capabilities, explicitly distinguish individually documented components from a documented end-to-end integration. If only the components are documented, mark the combined outcome as a plausible possibility contingent on integration; do not claim it is an existing workflow.

Do not introduce a new official source, model call from browser, external runtime, new database, use-case registry entry or refresh schedule. Use validated versioned JSON for reviewed narrative metadata and deterministic TypeScript analytics/selectors to support it; no new source-of-truth copy of existing assessments. Reference accepted record identity rather than copying evidence text. Recompute or mark stale when relevant evidence changes; no silent changes or auto-publication. Unknown and disclosure semantics follow existing assessment contract. An LLM is optional during offline curation and its output must be checked for entailment; no expert chat in this implementation.

## Implementation and review checkpoints

Execution is authorized for Landscape only. See the [detailed 14-task backlog](../../engineering/phase3b-technology-landscape/tasks.md), [CI and lane requirements](../../engineering/phase3b-technology-landscape/ci.md), and [initial 42-criterion ledger](../../engineering/phase3b-technology-landscape/task-status.json). Continue approved tasks immediately; escalate actual owner UX review and material blockers, not an additional merge approval for the exact reviewed feature. Other Phase 3B tasks remain held. 

1. Contract and UX: freeze accepted data inputs, define semantic record schema, scoped evidence joins and readable example cards grounded in accepted records. Set stable IDs and exact acceptance checks.
2. Candidate semantic synthesis: review evidence across all 21 agents and 12 domains using the already accepted dataset; derive qualified category comparisons, enabled behaviors and limits. No new source research. Record insufficient evidence without fabricating a contrast; independently verify claim entailment and composability.
3. UI: implement the overview and detail views, preserve existing routes and sidebar, and show actual grounded examples. Review against the three categories, all 12 domains and navigation. Use provided source-linked data, not a mock-only demonstration. Provide screenshots and a runnable feature preview.
4. **Owner UX checkpoint:** user inspects the actual experience, reviews whether takeaways communicate enabled capabilities and category differences, and can request adjustments. Keep other Phase 3B implementations blocked. Only proceed after owner acceptance.
5. Regression and publication: unit tests for aggregation, deduplication, scope, unknown and stale semantics; validator rejects dangling references, unsupported synthesis and mismatched snapshot (semantic review required in addition to structural checks); existing tests/validators/build, actual browser checks at desktop/mobile, exact-head independent review and owner-approved merge. Record task and criterion completion using the existing repository contract.

Acceptance includes at least one useful explanation of enabled behavior grounded in named actual agents and more than one category; no unsupported comparative conclusion; every displayed finding resolves to exact evidence; all 21 agents and 12 domains included in the coverage inventory, including explicit gaps; no data/code regressions outside the intended feature. The owner must be able to answer the stated landscape question using concise qualitative takeaways without reading the raw matrix first. Evidence coverage remains a supporting trust mechanism, not the primary user-facing outcome.

**Deferred:** competitive intelligence and technology evolution remain Phase 3B roadmap items but are not assigned for coding at this checkpoint. Technology Selection, Build vs. Buy and Platform Extensibility are excluded. Phase 4 observed use/pain remains separate.