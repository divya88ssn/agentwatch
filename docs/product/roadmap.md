# AgentWatch — proposed product evolution and phased implementation roadmap

**Proposed product roadmap, December 30, 2026 (Eastern); Phase 3 UX revised December 31; Phase 3B user-facing intelligence scope added December 31.** Owner requested repository storage; detailed implementation and main publication remain separately gated.
**Inputs:** Owner-supplied curated ideas, December 30, 2026 (10 pages); accepted AgentWatch repository [ef6bc9a](https://github.com/divya88ssn/agentwatch/tree/ef6bc9a263aea62852b2521ceaf79310f93970a1).
**Scope:** Translate all seven idea clusters into one coherent intelligence product, distinguish existing extensions from new features, and sequence implementation by evidence dependencies. Commercial claims in the supplied document are research leads, not newly verified market facts.

## 1. Product vision and decision to be supported

**AgentWatch is an evidence-backed agentic market opportunity intelligence atlas. It connects what personal autonomous agents can do, how people actually use them, what businesses commercialize around them, and which unmet needs could justify a new product.**

Initial user: a product strategist, researcher or 0→1 founder deciding which agent-enabled problem, customer segment and infrastructure opportunity is worth investigating. Primary job: move from a market signal to a traceable product hypothesis and an explicit next validation decision. The intelligence chain is:

    Platform landscape → Technical capabilities → Observed workflows / pain
       → Commercial offerings / demand evidence → Opportunity hypotheses
       → Validation and prioritization

Controllability and expertise portability cut across each layer. Consider them a high-priority research lens, not a separate competing vision.

**Important product boundary:** the long-term candidate business in the supplied document (continuous development and assurance for autonomous AI workers) is a hypothesis AgentWatch helps evaluate. AgentWatch itself should not become a multi-runtime agent execution, monitoring, optimization or workforce management platform in the next roadmap. A real runtime product would be a separately scoped incubation effort after evidence of technical access, reliable improvement and buyer willingness to pay. Avoid building an execution platform simply because we track execution platforms.

## 2. Starting point — what exists and what is missing

| Layer | Existing implementation | Gap and proposed relationship |
|---|---|---|
| Platform landscape | Agent Explorer; 21 agents in three categories, 51 canonical official sources, dated release/roadmap UI | Retain; enrich product identity, deployment/access scope and cross-tab deep links |
| Technical capability | Capability Atlas: 18 capabilities across six themes; release facts, source-backed mappings, current documented observations; five Workflow Explorer templates | Default agent profile uses existing six themes/18 capabilities grouped by mode; retain expanded domain browser, comparison and controls |
| Observed use | Use-case Registry: 25 cases, 52 discovery sources; 11 community reports, 7 vendor reports, 7 tutorials, 20/21 agent coverage | Extend with workflow patterns, user/segment, current alternatives, customization burden, frequency, pains and outcomes when evidenced; explicitly show unknowns |
| Commercial landscape | No dedicated registry in current app | New Commercial Intelligence Registry for commercial products/services, business models, customer segments and independently distinguishable market signals |
| Opportunity discovery | No dedicated research/decision workspace | New Opportunity Atlas with evidence-linked, falsifiable opportunities, competitor analysis, counterevidence and validation plans |
| Controllability / expertise | Several existing governance/coordination/memory concepts | Extend capability model with a dedicated control/optimization comparison lens; later research experiments, not production runtime integration |

Accepted baseline: 746 releases, 106 partially analyzed and 0 fully analyzed; 268 feature changes, 358 mappings, 97 documented observations. 19/21 agents have dated history. Only 2/15 distinct workflow steps have evidence; this is not end-to-end verification. Registry code and bounded curation completed 7/7 tasks; source refresh 9/15, with actual weekly gates awaiting Jan 4 and Jan 11. Source refresh remains an independent operational lane, not a new product phase or proof of full market coverage. Existing weekly official-source schedule is unchanged; use-case curation remains manual unless separately approved.

Current references: [capability definitions](https://github.com/divya88ssn/agentwatch/blob/ef6bc9a263aea62852b2521ceaf79310f93970a1/data/capabilities.json), [workflow templates](https://github.com/divya88ssn/agentwatch/blob/ef6bc9a263aea62852b2521ceaf79310f93970a1/data/workflows.json), [source-refresh implementation](https://github.com/divya88ssn/agentwatch/blob/ef6bc9a263aea62852b2521ceaf79310f93970a1/docs/engineering/source-refresh/README.md), [use-case implementation](https://github.com/divya88ssn/agentwatch/blob/ef6bc9a263aea62852b2521ceaf79310f93970a1/docs/engineering/use-case-registry/README.md).

## 3. Taxonomy audit: six existing themes versus twelve proposed domains

Do not merely rename headings or discard the 18 canonical IDs. Preserve historical release mappings and existing routes, provide a versioned crosswalk, and introduce narrower child concepts with independent definitions and source requirements. Existing broad capability evidence must not automatically migrate into a new narrower capability.

| Proposed horizontal domain | Existing coverage (actual IDs) | Needed detail |
|---|---|---|
| Knowledge management | research: web-research, file-access | Ingestion, parsing, indexing, retrieval/semantic search, RAG, GraphRAG, citations; do not infer from file or web access |
| Memory | continuity: session-context, persistent-memory | Episodic, semantic, procedural, short/long-term; scope, retention, editing, export, separation from archives |
| Reasoning | No explicit canonical domain | Planning, task decomposition, decision rules, reflection; distinguish model behavior from runtime controls |
| Execution | execution: tool-execution; research: file-access | Terminal, browser, code execution, file read/write, and tool call control; permission and environment scope |
| Integration | research: external-connectors | MCP client/server, APIs, connectors, webhooks, permissions; read vs write and exact integrations |
| Automation | automation: scheduled-tasks, event-triggers, notifications | Recurring, event, conditional, retry, time windows, dependency/trigger semantics |
| Orchestration | execution: coding-delegation, multi-agent-coordination | Profiles, specialization, parallelism, handoff, coordination and agent identity boundaries |
| Learning | No explicit canonical domain | Skill authoring/reuse, experience accumulation, feedback-driven refinement, versioned change approval and regression; no assumption of training |
| Persistence | continuity: state-recovery, session-context | Background execution, checkpoint durability, restart/resume, task continuity; distinguish stored preferences from running work |
| System creation | execution: tool-execution, coding-delegation (related only) | Creation of apps, databases, APIs, deployed workflows; distinguish generation from working deployment |
| Governance | governance: evaluation-review, human-approval, access-security, observability | Permissions, approval routes, sandboxing, audit, logs/traces, test/evaluate, configuration changes and rollback |
| Interaction | experience: interface-access; automation: notifications | Chat, voice, email, messaging, dashboards, delivery and inbound/outbound surfaces |

Preserve existing model-provider flexibility explicitly as a cross-cutting platform/controllability attribute or retained domain; it is not subsumed by Interaction. Cross-domain relationships are allowed, but one canonical capability ID must have a defined owner to prevent double-counting.

### Assessment dimensions

One row per agent + capability + applicable version/product/plan/platform scope, with:
- **Implementation path:** native, configurable, integration-dependent, custom-build required, explicitly unsupported, or unverified. These describe the documented path, not the analyst's confidence. Where multiple paths coexist, preserve separate scoped observations; do not force a single category.
- **Evidence state:** official documented direct, conditional/inferred, tested (only with a reproducible protocol and artifact), or unknown. Use-case anecdotes and commercial claims remain separate contextual evidence. Explicitly unsupported requires an authoritative scoped negative or an appropriate reproducible test with a clear limit; missing evidence stays unverified.
- **Availability/lifecycle:** released, beta/preview, planned, removed/withdrawn, unknown; date, version, plan, geography, access, prerequisites, source URL, checkedAt, source or test reference.
- Preserve official release history and separate current documentation observations. Derive UI assessment based on exact evidence and scope rather than storing unsupported global yes/no flags. Expose denominators, gaps and last actual check.

### Cross-cutting lens: Agent controllability and behavioral optimization

Investigate for each agent, using the same taxonomy and its official evidence rather than a second contradictory support matrix:
- editable prompts/instructions/configuration; context construction; model/runtime choice;
- skill lifecycle (create, reuse, approve, version, export), memory inspect/edit/export and data scope;
- tools, APIs/MCP, execution hooks and external integration, profiles/delegation;
- trace/log access, failures, replay/debug, offline simulation, metrics and evaluation;
- human approval, sandbox, policy controls, deployment of approved changes, rollback;
- portability prerequisites, format compatibility, tested versus merely documented.

Show not just whether a feature exists but what an independent product can actually read, change, test, govern and transfer under the stated access conditions. No platform score from undocumented controls.

## 4. Recommended implementation sequence

All gates below are **proposed**, not claimed complete. Phase numbers continue the existing product roadmap. Preserve Phase 1/2 ledgers. [Phase 3 specification](phase3/README.md) and [detailed engineering backlog](../engineering/phase3-capability-atlas/tasks.md) decompose the six roadmap epics; these are the implementation handoff, not a second overlapping task ledger.

### Phase 3 — Expand the Capability Atlas and controllability lens (highest priority)
**Objective:** Agent-first profile for each of 21 existing platforms under six existing themes and 18 canonical capabilities, grouped by implementation mode. Preserve 12-domain granular browser, side-by-side filterable comparison, source drilldown and separate controllability comparison for optimization/portability research.

**Existing feature extensions:** Capability Atlas, Agent Explorer, Workflow Explorer, source tracking. **New subview:** Controllability & Behavioral Optimization comparison, not a new runtime.

| Task | Proposed acceptance gate |
|---|---|
| C3-01 Taxonomy crosswalk and schema | All 18 current IDs and six theme assignments/order preserved in each agent profile; all 12 proposed domains plus model choice represented; separate definitions for knowledge, memory, learning and persistence; no automatic positive inference on split IDs |
| C3-02 Scoped evidence model | Explicit agent/target/path identity, six modes, confidence/lifecycle/scope/source and limitations independently validated; profile mode counts nonexclusive; conflicting/missing/negative evidence handled; historical data unchanged |
| C3-03 Initial three-agent research pilot | Suggested Hermes, OpenClaw and one managed agent (Dots); review all 18 canonical capability targets per agent, 24 frozen leaf targets and control probes against primary documentation; exact sources or explicit unknowns; independent review of each new material claim |
| C3-04 Comparative UI and control lens | Default agent then existing theme/capability and mode groups; retain additional domain browser, comparison and controllability; filter by domain, mode, scope, evidence and agent; direct links from cell to evidence; accessible responsive UI, prior links/behavior retained |
| C3-05 Extend researched baseline to 21 agents | Every roster agent assessed across three matrices (378 canonical, 504 granular, ≥147 control cells separately), source or explicit unknown/partial per cell; no unsupported rankings; report the fraction substantively assessed separately from matrix completion |
| C3-06 Refresh and regression | Update source registry only for official relevant new sources, evaluate feasibility; reconcile with existing weekly audit without expanding live scheduler scope or claiming coverage until approved and observed; validators, CI, semantic review and owner gate |

Prioritize memory/knowledge/learning, control surfaces, integration, observability/evaluation and governance within C3-03 before exhaustive backfill. No attempt to test all 21 runtimes at this stage.

### Phase 3B — Technology & Competitive Intelligence (new user-facing capabilities)

**Owner scope clarification, December 31, 2026 (Eastern):** Phase 3B is an implementation phase, not merely a research agenda. Roadmap retains three user-facing intelligence capabilities using the accepted Agent Explorer, Capability Atlas, historical releases, implementation-mode assessments, agent/category metadata and controllability evidence already available. **Active implementation scope: Technology Landscape only.** The owner must inspect and iterate on the working user experience before Competitive Intelligence or Technology Evolution can be implemented. Their stated questions remain in the roadmap but their implementation is held. Complete and review Phase 3B before beginning Phase 4. The existing Phase 3 capability and evidence foundation is referred to as Phase 3A for roadmap sequencing only; retain its historical task IDs, specifications, routes and completion records.

| Purpose | Questions AgentWatch helps answer | Proposed user-facing capability |
|---|---|---|
| Technology landscape | How do managed, self-hosted and emerging agents differ in their capabilities? | Human-readable Category Landscape view explaining what capability combinations make possible and how managed/self-hosted/emerging categories enable different user-facing behaviors and operating models. Curate concise interpretations over existing capability evidence; source-backed contrasts and limitations are accessible on drilldown. Reuse existing Agent Compare and Canonical Profile; do not duplicate them. |
| Competitive intelligence | Which capabilities are becoming standard across agents? Which differentiate particular products? | Capability prevalence, differentiation and convergence explorer: select agents/categories and see shared, distinctive and unverified capabilities; show historical convergence only where comparable dated evidence supports it. |
| Technology evolution | Which capabilities are vendors introducing, expanding or changing over time, based on their release histories? | Capability evolution explorer with dated releases, feature changes, domain/capability mappings and original sources; distinguish new/expanded/changed/removed capability evidence, planned items and incomplete historical coverage. |

**Deferred objectives:** Technology selection (which agent is a suitable foundation for a specific application or workflow?), Build vs. buy (what is available natively, what can be configured, and what requires an integration or custom development?), and Platform extensibility (which agents expose sufficient memory, skills, execution, integration and governance controls for building products on top of them?) are excluded from Phase 3B by the owner’s December 31 scope reduction. No later phase is assigned yet. Preserve existing implementation modes, comparison functionality and controllability view.

**User experience direction:** The main view must communicate what is enabled, not present verification counts or raw capability groupings as the product. Introduce an evidence-linked semantic intelligence layer with user-readable enabled outcomes, mechanism, applicability and limitations, derived from current reviewed data only. Display the differences between categories as bounded qualitative findings with actual supporting agent examples; avoid universal category claims or inferring real-world usage. Counts and verification detail remain accessible to substantiate the narrative, not the foreground experience. [Technology Landscape first-checkpoint scope](phase3b/technology-landscape.md).

**Shared data boundary:** All three features derive from existing accepted repository datasets and reuse stable agent, capability, assessment, control, release and source IDs. Preserve the original six themes/18 canonical capabilities, 12 domains/56 granular capabilities, six implementation modes, current scope/lifecycle/evidence distinctions, existing left sidebar and detail routes. Do not introduce a new taxonomy, additional agent research, sources, schedule, commercial registry, runtime testing or new source-of-truth copies. Current documented evidence is not automatically evidence of historical availability; do not backdate a current claim or infer an unavailable/unsupported capability from missing evidence. Where comparisons lack qualifying evidence, show the gap and denominator rather than fabricate rankings, trend lines or scores.

**Product outcome:** A researcher can progress from understanding the category landscape, to identifying documented competitive differences, to tracing how those differences evolve over time. Each analytical result links to underlying evidence. The accepted Phase 3A audit reviewed 1,176 granular agent-capability cells, of which 422 have material documentary evidence and 754 do not; coverage is not support or demand. Each proposed analytical view must preserve scope, availability, evidence quality and last-check date, disclose relevant denominators and historical limitations, and remain separate from actual user demand or willingness-to-pay claims.

**Next implementation gate:** Develop the Technology Landscape feature specification, ordered data/domain/UI tasks, machine-readable completion tracking, acceptance criteria and CI/independent review checkpoints before coding; hold the other two feature implementations until owner acceptance of the actual Landscape UI. Reuse existing UI primitives and avoid redundant views or filters; agree on interaction design before implementation. Owner separately authorized Technology Landscape implementation on December 31 at 9:24 PM Eastern after creating the [detailed task backlog](../engineering/phase3b-technology-landscape/tasks.md); continue execution without routine merge approval, but escalate the working-UI review and any material blocker. No new research, automatic publishing or Phase 4 workstream authorized. Phase 4 concerns observed workflow and pain intelligence, not technical capability comparisons.

### Phase 4 — Evolve Use-case Registry into observed workflow and pain intelligence
**Objective:** Understand what users are building repeatedly, what problem they solve, and where do-it-yourself customization creates friction or risk.

**Existing feature extension:** Use-case Registry. Cross-link to Workflow Explorer templates and Capability Atlas requirements as separately reviewed contextual relationships, never official capability proof.

| Task | Proposed acceptance gate |
|---|---|
| U4-01 Evidence schema | Extend cases with user/customer segment, job-to-be-done, workflow pattern, current alternative, custom skills/configuration/tools, frequency, effort, observed failures/pains, output/outcome, reported cost/time if given and provenance; unknown values explicit; tutorials separated from actual use |
| U4-02 Separate source curation | Review existing 52 sources for reuse; add verified relevant user-story/community surfaces (Hermes, OpenClaw, Hacker News, Reddit, Indie Hackers, etc.) only for their respective role; each source has class, product scope, checked date and next check; no new schedule |
| U4-03 Pilot workflow clusters | Reclassify existing 25 records without losing source history; curate bounded new cases to cover reported-use gaps, especially Research; compare similar jobs across agents and capture contrasting examples; avoid duplicate reported events |
| U4-04 Explorer views | Filter by user segment/job/pattern/pain/evidence type; show reports vs tutorials and missing observations; drill through to original source and related capability/workflow |
| U4-05 Review/collection runbook | Execute and independently review a repeat manual curation pass; dedup, source entailment, accurate attribution, outcome limitations, denominator and date; separate manual curation from official release schedule |

Evidence distinction: a report can show what the named person says they did. Evidence of repeated use, actual measured performance, dissatisfaction or willingness to pay is separate and only recorded when sourced. Community activity and raw card counts are not market adoption. A useful candidate lead is a [firsthand public workshop-preparation account by Ryan Kelln using Hermes](https://ryankelln.com/files/tpl/w02/workshop/); verify precisely before adding, and record event date separately from unknown page publication date. Existing Research cases are tutorials, so search specifically for genuine reported use.

### Phase 5 — New Commercial Intelligence Registry / ecosystem landscape
**Objective:** Identify what customers already pay or might pay for, which players monetize the ecosystem, and how the value chain forms around autonomous agents.

**New feature:** Commercial Landscape as a distinct registry, linked many-to-many with existing agent/platform identities and workflow patterns, not a replacement for the 21-agent roster.

Four first-class markets from the supplied document:
1. Agent enablement (creation, customization, skills, expertise development);
2. Agent consumption (data, content, tools, skills, APIs and services used by agents);
3. Agent operations (hosting, deployment, security, observability, evaluation, workforce/governance);
4. Agent-powered services (vertical services or businesses that use agents to deliver outcomes).

Allow multiple categories; distinguish provider, offering, underlying runtime, productized service, marketplace, customer segment, buyer vs user, value proposition, pricing unit, distribution and competitive substitutes. Support adjacent categories such as vertical SaaS, agent builders, implementation agencies, autonomous optimization and agent-to-agent commercial networks without requiring every company to be a personal agent.

| Task | Proposed acceptance gate |
|---|---|
| M5-01 Commercial entity/offer taxonomy | Independent IDs for organizations, offerings and claims; categories and many-to-many platform links; mixed product or brand identity reconciled; no fabricated underlying runtime |
| M5-02 Separate commercial source registry | Track primary pricing/offer pages, official launches, vendor customer case studies, founder accounts, marketplace listings, governance/enterprise case studies and credible independent coverage. HN/Product Hunt/Indie Hackers are discovery leads, not transaction verification; user-story routes stay separate |
| M5-03 Seed comparison | Verified examples across all four groups or explicit search gap. Leads: managed agent hosting, Claw Mart, Claw Sourcing, managed service providers, customer support alternatives Intercom Fin and Zendesk AI, observability/evaluation tools. Reverify identities, dates, offering, prices and business claims; no importing supplied figures as verified |
| M5-04 Commercial evidence model | Existence/listed price, reported pilot/customer, reported transactions/revenue, independent corroboration, renewal/retention/profitability separately typed; exact claim date, scope, amount/currency/time period/source, reported vs verified; distinguish fee offered from payment made and gross transaction volume from company revenue |
| M5-05 Landscape UI | Filter by market, buyer, monetization, underlying agents and evidence; view alternatives and source-linked timelines; no unsupported market-size or revenue ranking |
| M5-06 Repeat research procedure | Independent sample QA, duplicate detection, previous state retention, verified source ledger and publication; propose cadence after actual collection effort/coverage known; no automatic scheduler or publication |

Commercial source candidates in the document (DigitalOcean/Cloudways, founder reports, Hermes providers, markets and existing platforms) are leads only. Confirm exact primary evidence later. Early commercialization does not establish profit, retention, scale or defensibility.

### Phase 6 — New Opportunity Atlas / evidence-to-hypothesis workspace
**Objective:** Prioritize product problems worth customer discovery by combining technical feasibility, observed pain/workflow repetition, paid alternatives and evidence gaps.

**New feature:** Opportunity Explorer. Current app can remain static/read-only with versioned hypothesis cards and source links; avoid introducing private collaborative CRM or persistent editable workspace prematurely.

| Task | Proposed acceptance gate |
|---|---|
| O6-01 Opportunity schema | Each card: segment/buyer, JTBD/problem, existing alternative, observed pain and source refs, commercial signals, relevant capability requirements and limitations, differentiation, risks, falsifiable assumptions, next test, owner/date/status |
| O6-02 Cluster and infer transparently | Join evidence by canonical IDs, distinguish observed facts vs analyst insight vs hypothesis; each link traceable; include counterexamples/competitive overlaps; no fabricated demand from absence or feature counts |
| O6-03 Compare opportunities | Evidence rubric covering problem severity/frequency, demonstrated spending/paid alternatives, addressable access/technical feasibility, substitution/differentiation, repeatability/distribution and risk; categorical anchors, unknowns and rationale. Do not calculate a precise TAM or unicorn probability from qualitative claims |
| O6-04 Pilot decision cards | Candidate areas: portable/managed expert skills, independent agent optimization, agent reliability/observability, governance/workforce lifecycle, agent-consumed infrastructure, vertical support implementation. Compare actual alternatives; each card states a disconfirming observation and a cheapest next test |
| O6-05 Product decision experience | Trace from hypothesis to capability, use case, commercial evidence and original link; compare candidate/validated/rejected/insufficient states; retain decision history and counterevidence; independent semantic review and CI |

**Specific wedge hypothesis:** independent closed-loop optimization that diagnoses a failure, proposes a controlled change, tests it and safely applies it; investigate business-user optimization copilot vs developer reliability vs enterprise governance. Customer support is one bounded beachhead hypothesis, not the whole product. Existing adjacent tools may overlap; differentiation must be validated rather than assumed.

### Phase 7 — Evidence-led feasibility and incubation experiments (gated, not software factory scope)
**Objective:** Test the riskiest assumptions that the evidence atlas cannot resolve through desk research.

| Task | Proposed validation gate |
|---|---|
| E7-01 Runtime access experiment | Two allowed, representative runtimes; identify which prompts/configuration/context/memory/skills/tools/traces are really accessible and modifiable with consent; no private data/external writes; test artifact, version and permissions |
| E7-02 Closed-loop optimization experiment | Synthetic support scenario and frozen evaluation cases; baseline failure, proposed change, holdout/replay, human review, approved deployment/rollback in sandbox; measure quality and material regression, cost and human effort vs baseline; do not claim general improvement |
| E7-03 Expertise portability experiment | Transfer a narrowly defined validated skill/procedure plus required non-sensitive context between runtimes; confirm scope/permission compatibility, compare fresh holdout results and failure modes; no copying private memory or assuming instruction portability implies behavior portability |
| E7-04 Buyer discovery | Compare developer, business owner and governance buyer with actual problem interviews/behavior evidence and their current substitutes; propose bounded paid-pilot or concierge test, not market-size estimate; outreach/experiment authorization separately |
| E7-05 Build/no-build decision | Review evidence around access, reliable improvement, willingness to pay, defensibility and provider-bundling risk; choose pursue, revise, pause or reject. If supported, define separate incubation product/architecture, governance and requirements. No automatic deployment or production execution |

Future workforce management and agent-to-agent commercial networks belong in the landscape and hypotheses today, not in near-term application development. A separate product involving private live runtimes, telemetry, edits or deployment would need a data/control plane, auth, approvals, secret management, observability and isolation; not justified by AgentWatch's current read-only evidence UX.

## 5. Prioritization and execution model

| Priority | Capability | Why now / dependency |
|---|---|---|
| P0 | 3. Taxonomy and control surface lens | Shared technical evidence vocabulary is the prerequisite for sound commercial feasibility judgments; expand existing work |
| P0 | 3B. Technology and competitive intelligence | Convert accepted Phase 3A evidence into three user-facing intelligence capabilities before Phase 4; start with Landscape only and gate further implementation on user review |
| P0 | 4. Observed workflows and pains | Begin after Phase 3B implementation and owner review; connect observed use and pain to the technical landscape |
| P1 | 5. Commercial registry | After entity/evidence contracts and enough cross-linked patterns; commercial source research can start separately when approved |
| P2 | 6. Opportunity explorer | Depends on independently curated demand and feasibility evidence; design the card schema early but populate/rank only after prior evidence |
| Later gated | 7. Research experiments | Requires decision-worthy hypotheses, access approval, synthetic/consented evaluation and credible buyer discovery |

Existing weekly source audit remains an operational parallel activity. Its actual Jan 4 and Jan 11 evidence should close open gates honestly. No need to defer proposal/design work for these new phases until the operational runs, but do not claim their results early.

Once approved:
- Maintain a product-level roadmap and a separate feature spec, engineering tasks.md, machine-readable task-status ledger, README and findings for each feature stream. Add stable task IDs and criterion-level evidence using the existing tracking contract; extend status CLI deliberately to cover the new lanes without changing previous completion denominators.
- Shared contracts before parallel implementation. Then isolate capability/control lane, workflow/pain lane and commercial schema/source lane. Independent reviewers check semantic evidence and the exact PR head; serialize integration, run validators/tests/build and owner-approved merge. Opportunity UI follows verified joins. Preserve independent reuse of data/code rather than duplicate agent metadata.
- Existing Git-versioned JSON, static React and reviewed candidate publication remain sufficient for Phases 3–6. Separate official capability sources, use-case discovery sources, commercial sources and opportunity validation evidence. Opportunity cards reference accepted IDs instead of moving facts or duplicating vendor text.
- UI navigation: retain Agent Explorer, Capability Atlas, Workflow Explorer and Use-case Registry. Add Commercial Landscape and Opportunity Explorer; expose control/optimization as a capability comparison preset/subview. Cross-link views with stable IDs and original source evidence.
- Source coverage and claims: explicitly show freshness, unreviewed cells, candidates vs accepted, separate factual evidence and synthesis, original publication/event date versus check date, missing vs unsupported. No new schedule, automatic publication, production runtime integration, or public commercialization claims until separately approved.

## 6. Definition of product success

Proposed evidence-first success test: a researcher can identify an opportunity from a real cited use workflow, inspect the underlying runtime prerequisites, see existing paid alternatives/unknown economics, capture an explicit counter-hypothesis, and select a low-cost validation test in one traceable path. A later dogfooding test should observe whether they can make a better proceed/decline decision from evidence, not simply count pages or cards. Until then, implementation completion, sample coverage, actual recurring refresh, actual execution and market validation remain separate measures.

### Idea traceability (source document pages)

- pp. 1–2: horizontal capability taxonomy and implementation path → Phase 3.
- pp. 2–4: five research layers, community/discovery sources and commercialization signals → Phases 4–6.
- pp. 4–5: four commercial markets and limits of evidence → Phase 5; opportunity cards in Phase 6.
- pp. 5–6: support-agent competitive overlap and open-runtime differentiation → Phase 3 controllability lens + Phase 5 competitor research + Phase 6 hypotheses.
- pp. 6–7: optimization copilot, reliability platform, governance control plane → Phase 6 alternative hypotheses and Phase 7 access/optimization tests.
- pp. 7–9: opportunity categories, competitive risks and positioning → Phases 5–6; not forecast valuations.
- pp. 9–10: expertise portability and workforce vision → Phase 3 research criteria; Phase 7 experiments and decision, not premature runtime build.

**Recommended next execution decision:** scope and independently review the Technology Landscape feature and its detailed implementation backlog; other Phase 3B features remain on hold until owner review of the actual Landscape UI using the accepted [Phase 3 foundation](../engineering/phase3-capability-atlas/tasks.md). Complete Phase 3B implementation and owner review before commencing Phase 4; commercial research is a distinct subsequent workstream. This proposal does not authorize execution, publication, new scheduled runs or a commercial product build. See [Phase 3 scope and acceptance](phase3/README.md).
