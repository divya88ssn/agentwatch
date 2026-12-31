# F3-01 — Expanded taxonomy and backwards compatibility

**Requirement P3-01.** Roadmap epic C3-01. Tasks C302–C303. Status proposed.

## Behavior

Agent-first is the default: show all 18 canonical capabilities under their six existing theme headings for each selected agent. Users also browse twelve horizontal domains and granular leaves as a companion view. Maintain the original Phase 2 taxonomy ([`data/capabilities.json`](../../../data/capabilities.json)) as the immutable compatibility vocabulary; introduce `data/capability-taxonomy-v2.json` as an additive canonical presentation/assessment contract, with the existing 18 IDs as legacy capability references. V2 is an approved crosswalk, not vendor data. A legacy capability may be broad, related to several leaves or retained as a platform facet; legacy mappings are **not** evidence of a new leaf. No release, mapping, workflow requirement or use-case fact is rewritten. Existing capability routes must continue resolving to legacy detail or a reversible compatibility view, never silently redirect to an unjustified narrow capability.

### Minimum v2 domain/leaf contract

Use globally unique kebab-case IDs, immutable once approved, definitions with inclusion/exclusion, and one canonical owner per leaf. Allow additional cross-domain tags for browsing, not duplicate concepts or counts. These are the proposed minimum leaves; any rename or split before pilot requires a reviewed contract diff, updated tests, and preserved aliases for already-accepted IDs.

| Domain ID / display | Proposed minimum capability IDs and boundaries |
|---|---|
| knowledge-management | `content-ingestion` (bring external material in), `content-indexing` (durable index), `semantic-retrieval` (meaning-based query), `rag` (retrieve to generate), `graph-rag` (graph-based retrieval/generation), `source-citations` (source-specific attribution); web search/file access do not imply these |
| memory | `short-term-memory`, `long-term-memory`, `episodic-memory` (prior experiences/events), `semantic-memory` (retained facts), `procedural-memory` (retained procedures); context length and document storage not proof |
| reasoning | `task-planning`, `task-decomposition`, `decision-rules`, `reflection` (explicit review of agent output/process); model intelligence not runtime evidence |
| execution | `terminal-execution`, `browser-execution`, `code-execution`, `file-operations`; distinguish read/write, tool invocation and sandbox |
| integration | `mcp-client`, `mcp-server`, `api-integration`, `app-connectors`, `webhook-integration`; exact direction and permission scope |
| automation | `schedule-execution`, `recurring-execution`, `event-execution`, `conditional-execution`; notification is not trigger proof, schedule definition not successful execution |
| orchestration | `agent-profiles`, `agent-delegation`, `parallel-agents`, `agent-coordination`; distinguish profile/config from separate running agent |
| learning | `skill-authoring`, `skill-reuse`, `experience-accumulation`, `feedback-refinement`; not model retraining, mere memory or an unreviewed self-modification claim |
| persistence | `background-execution`, `durable-checkpoints`, `task-resumption`; distinguish retained information from work that continues or actually resumes |
| system-creation | `app-creation`, `database-creation`, `api-creation`, `workflow-creation`; generation vs working/deployed artifact; do not assume tool access proves deployment |
| governance | `permission-controls`, `approval-gates`, `sandbox-controls`, `audit-trails`, `trace-access`, `behavior-evaluation`, `controlled-change-rollback`; version-level or documented enforcement limitations |
| interaction | `chat-interface`, `voice-interface`, `email-interface`, `messaging-interface`, `dashboard-interface`, `result-delivery`; inbound/outbound distinguishable |

Preserve legacy `model-provider` by explicitly linking it to the new `platform-model-provider` cross-cutting facet, with model selection/routing and documented scope; not a thirteenth domain or hidden interaction feature. Maintain related legacy capabilities such as `web-research`, `file-access`, and `tool-execution` even if no one-to-one v2 leaf exists.

## Proposed data contract (F3-01 shared path owner: taxonomy curator)

```ts
type Domain = {id: string; name: string; description: string}
type Leaf = {id: string; domainId: string; name: string; definition: string; excludes: string[]}
type LegacyLink = {legacyCapabilityId: string; leafIds: string[]; facetIds?: string[]; relation: 'broader'|'related'|'equivalent'|'facet'|'retained'; rationale: string}
type TaxonomyV2 = {schemaVersion: 1; domains: Domain[]; leaves: Leaf[]; legacyLinks: LegacyLink[]; facets: {id: string; name: string; description: string}[]}
```

A retained link may have zero leaves, with rationale; facet links must reference an existing facet ID explicitly and may have zero leaves. Equivalent requires exactly one leaf and still no automatic transfer of evidence. Each old ID exactly once in legacyLinks; reference validation, unique globally disjoint IDs, 12 domain IDs, nonempty definitions, aliases resolved, no orphan leaves. Dataset `data/capabilities.json`, existing mappings, release identities/dates, workflow requirements and source rows remain unchanged in the contract PR. Define separate review for later semantic mappings and new evidence; crosswalk alone never marks a leaf supported.

## CI / acceptance requirements

Proposed tests: `tests/capability-taxonomy-v2.test.mjs`, existing `tests/intelligence.test.mjs`, `tests/market.test.mjs`, all app tests. C302/C303 must introduce deterministic validator `scripts/validate-capability-taxonomy-v2.mjs` and add to the CI chain (see [CI contract](../../engineering/phase3-capability-atlas/ci.md)). Fixtures reject duplicate IDs, orphan domains, missing legacy IDs, invalid references, unsupported relation, missing rationale, collision with preserved IDs, silently changed old IDs/relationships. Regression compares existing accepted 18-ID set, release→mapping references, all five workflow IDs/step evidence and legacy routes. Independently review all crosswalk definitions for distinction between knowledge, memory, learning and persistence and verify no child receives support from a parent mapping. Green structural tests do not prove semantic equivalence.

## Agent-first profile contract
The existing data/capabilities.json is the sole authority for six theme names/order and 18 capability IDs/order. Every one of 21 agents derives exactly 18 rows, even with zero evidence. Within each row group explicit reviewed scoped implementation paths by mode. No leaf replaces a canonical ID, and no positive support transfers via crosswalk in either direction; source reuse requires independently reviewed assertions for each scope. Preserve the 12-domain/56-leaf inventory, model-provider facet and existing legacy history. Key selectors/routes by (targetKind, targetId) to avoid collisions such as legacy model-provider vs facet. Test 21×18 ordered skeletons, unknowns and unchanged old joins; separately test domain/leaf crosswalk.
