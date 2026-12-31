# CVR-01 — Checkpoint A frozen capability inventory

**December 31, 2026, 1:06 PM Eastern (18:06 UTC).** Author baseline only; independent exact-head review and owner Checkpoint A decision pending. No CVR-02 browser/DOM audit or presentation implementation performed. No live vendor check, new source, runtime test, deployment, scheduler or canonical data changes.

## Frozen accepted main and method

Fetched actual main `0686b568ef2af7cf64fa7bbad1e175c65c7d14f4`, tree `5182ae26a64cfc1570f5b9af6630ef48b8538414` ([PR59 postmerge CI](https://github.com/divya88ssn/agentwatch/pull/59#issuecomment-8261780979)). Previous [C318](c318-verification.md), [C322](c322-verification.md), [domain-first amendment](../../product/phase3/domain-first-ux-amendment.md) preserved. Inventory derived offline from `data/catalog.json`, `data/capabilities.json`, `data/capability-taxonomy-v2.json`, `data/capability-assessments.json`, `data/capability-assessment-coverage.json`, `data/controllability-lens.json` and existing release/change/mapping/market lineage. The frozen matrix identities distinguish target kind, ID, agent and exact optional control probe/action. Record counts are assertions, not support rates. Source checks verify registered source ownership and exact recorded URLs using repository's `registeredPage`, `urlKey` and accepted release lineage (validated by C305/C309), not source availability or sufficiency anew.

Used a temporary read-only Node script transpiling the existing TypeScript modules as in `tests/capability-atlas-v2.test.mjs`; for each agent and `domainTargets(taxonomy)`, called `evaluateAtlasCell(records, coverage, agentId, target, defaultAtlasFilters)` and `summarizeDomainCell(records, coverage, agentId, target, defaultAtlasFilters, evidenceContext)`. Aggregate distinct per-cell modes from returned marks; inventory counts below describe expected selector output only, not verified rendered UI. Enumerate source/reference tuples via record.evidenceRefs and cell.sourceChecks; count matching same-agent source ID and registered-page or accepted exact-release identity; use official validators for stricter typed scope, review, dates and source lineage. Future CVR-02 must compare against independent record/coverage expectations and selector outputs, not merely test that UI agrees with itself.

## Category inventory

| Category | Agent roster IDs | Canonical / granular / control reviewed | Material scoped cells (same axes) | Documented / partial / no qualifying dispositions |
|---|---|---:|---:|---:|
| Managed (8) | dots, duet, muse, spark, grok-bot, perplexity, manus-cue, siri | 144 / 192 / 56 | 66 / 39 / 9 | 114 / 251 / 27 |
| OSS/self-hosted (6) | openclaw, hermes, nod, khoj, open-interpreter, nanoclaw | 108 / 144 / 42 | 61 / 47 / 19 | 85 / 209 / 0 |
| Emerging (7) | instinct, poke, alien, fo, town, lindy, tomo | 126 / 168 / 49 | 39 / 30 / 7 | 0 / 343 / 0 |

No category-wide support claim. Instinct and Fo have zero material assertions across all three axes, but each of their 49 dispositions is partial; not unsupported. All emerging dispositions partial including material observations; Hermes likewise has all 49 partial with 42 material paths (16/19/7). Dots has 22 documented and 27 no qualifying dispositions, not 27 negatives. No inference from historical canonical records onto granular leaves or from controls onto a generic capability.

## Domain inventory and default mode projection

| Domain | Leaves / frozen targets per agent | Reviewed / material cells | Outside frozen scope | Documented / partial / no qualifying | Expected scoped mode memberships N / C / I / U |
|---|---:|---:|---:|---:|---:|
| Knowledge management | 6 / 2 | 42 / 5 | 84 | 2 / 38 / 2 | 1 / 2 / 2 / 124 |
| Memory | 5 / 2 | 42 / 13 | 63 | 9 / 32 / 1 | 10 / 3 / 0 / 96 |
| Reasoning | 4 / 2 | 42 / 2 | 42 | 0 / 40 / 2 | 2 / 0 / 0 / 84 |
| Execution | 4 / 2 | 42 / 19 | 42 | 11 / 30 / 1 | 12 / 3 / 4 / 73 |
| Integration | 5 / 2 | 42 / 16 | 63 | 9 / 32 / 1 | 0 / 0 / 16 / 96 |
| Automation | 4 / 2 | 42 / 12 | 42 | 8 / 33 / 1 | 2 / 6 / 4 / 76 |
| Orchestration | 4 / 2 | 42 / 3 | 42 | 1 / 39 / 2 | 3 / 0 / 0 / 83 |
| Learning | 4 / 2 | 42 / 5 | 42 | 2 / 38 / 2 | 3 / 2 / 0 / 82 |
| Persistence | 3 / 2 | 42 / 11 | 21 | 9 / 32 / 1 | 10 / 1 / 0 / 54 |
| System creation | 4 / 2 | 42 / 4 | 42 | 1 / 39 / 2 | 2 / 2 / 0 / 83 |
| Governance | 7 / 2 | 42 / 4 | 105 | 1 / 39 / 2 | 4 / 0 / 0 / 146 |
| Interaction | 6 / 2 | 42 / 22 | 84 | 14 / 28 / 0 | 16 / 2 / 4 / 112 |
| **12 domains** | **56 / 24** | **504 / 116** | **672** | **67 / 420 / 17** | **65 / 21 / 30 / 1109** |
| Separate model/provider facet | 1 / 0 | 0 / 0 | 21 | 0 / 0 / 0 | 0 / 0 / 0 / 21 |

N = Native, C = Configurable, I = Integration-dependent, U = Unverified. Custom-build required and Explicitly unsupported each have zero expected default memberships across domains/facet. Actual display remains a CVR-02 check. Modes are nonexclusive agent×leaf memberships; unverified can coexist with a scoped positive. Across all 1176 granular cells: 504 bounded reviewed, 672 outside research manifest; 388 of 504 lack material assertions (17 no qualifying, 371 partial with no material), while 49 further partial with material retain uncertainty; 1109 cells carry a default Unverified mark. Default leaf projection has no empty cells. Native 65 comprises 32 documented, 21 conditional, 12 preview; integration-dependent 30 comprises 28 conditional, 2 preview; configurable 21 all conditional. These are nonexclusive scoped badge memberships, distinct from the raw evidence-state counts. Facet's 21 generic cells all unverified/outside frozen scope; nine *control* facet records are separately scoped and cannot be promoted. Governance is especially sparse: 4 material of 42 targeted and 105 outside, with 146 unverified marks among 147 possible. Reasoning 2/42 material, orchestration 3/42, system creation 4/42; no basis for interpreting omissions as lack of ability. Every domain targets two of its leaves per agent; full 56-leaf hierarchy differs from 24-leaf research scope.

## Independent evidence axes and mode/lifecycle counts

| Axis | Reviewed / material | Documented / partial / no qualifying | Native / configurable / integration-dependent records | Direct / conditional evidence | Released / beta-preview / unknown lifecycle |
|---|---:|---:|---:|---:|---:|
| Canonical | 378 / 166 | 111 / 262 / 5 | 83 / 45 / 38 | 45 / 121 | 129 / 25 / 12 |
| Granular | 504 / 116 | 67 / 420 / 17 | 65 / 21 / 30 | 38 / 78 | 96 / 14 / 6 |
| Exact control | 147 / 35 | 21 / 121 / 5 | 14 / 19 / 2 | 11 / 24 | 31 / 3 / 1 |

Across record corpus only: 317 positive documentary records (162 native, 85 configurable, 70 integration-dependent), zero custom-build/unsupported/unverified **assertion records**; no analyst-inferred/runtime-tested/unknown evidence records, no negative or planned/withdrawn records. 94 direct, 223 conditional; 256 released-labeled, 42 beta-preview, 19 unknown lifecycle. Unverified display placeholders are intentionally not positive/negative assertion records. 378/504/147 reviewed and 166/116/35 material each reconcile exactly to prior accepted C318, no drift. Historical six themes and eighteen canonical IDs intact, 7 exact controls. Do not pool axes to infer support percentages or score categories.

## Offline provenance attribution and limitations

51 canonical catalog source entries. 318 evidence references on 317 records (28 distinct same-agent source IDs, 45 URLs): 315 match registered pages/product-specific collection rules, 3 match exact accepted release lineage (Perplexity and Siri). 1,840 coverage source checks (46 distinct same-agent source IDs): 1,707 registered-page matches, 133 exact-release matches; 1,680 checked, 160 partial. Zero mismatched agent/source/URL in combined checks; all 318 assertion refs have locators; all assertions and coverage dispositions have nonempty review refs (six distinct each); zero coverage rows without source checks. The validator enforces explicit release/change link identity where used; these counts are not current source retrieval. Five catalog sources have no coverage check in this bounded corpus: hermes-github, khoj-dev, muse-news, nanoclaw-notes, spark-news; 23 have no assertion reference (not proof of irrelevance). Remaining partial/no-qualifying and outside-target cells are explicit knowledge gaps, not display defects or unsupported claims. No missing/malformed source attribution surfaced in these offline checks; CVR-02 must distinguish any unresolved selector/UI link or omission from underlying evidence gaps without new source research.

## Proposed automated CVR-02 audit matrix (not executed)

| Audit slice | Proposed checks / denominator |
|---|---|
| Default domain panel | All 21 agents × 56 leaves = 1,176 expected typed agent-leaf cells, plus 21 separate facet cells. Automated browser/DOM projection matrix reconciles independently enumerated record/coverage identities and exact selector badges; absent leaves, hidden badges, extra/inherited modes, wrong attribution/unknown label, unresolved link recorded per identity. 12 headings + facet, all visible even empty. |
| Category and mode overlays | Three category views (8/6/7 roster) plus all-agents view; repeat all six mode choices plus All/reset for all individual and category views. Check exact distinct agent IDs/cells and badge labels, matching membership, no pooled assumptions/scores, no cross-target inheritance; empty custom-build/unsupported expected actual-corpus cases. Compare visible results against expected source-qualified mode memberships, not merely selector agreement or screenshots. |
| Evidence drilldown | Programmatic validation of all material granular path identities and original URLs against accepted refs; representative actual browser drilldowns across categories, modes and lifecycle states, scope plan/platform/version/deployment/permissions, limitations, source/check dates and review context, exact back and focus. No external URL fetch; missing source/locator explicitly itemized as unresolved. |
| Coverage boundaries | Explicit outside manifest vs partial/no qualifying; generic model facet unknown even when control facet has material evidence; historical canonical and controls remain secondary. Use separately labeled synthetic fixture only for negative/unsupported or conflict cases absent from real corpus; never imply actual negative evidence. |
| Viewport / regression | Actual representative 320/375/desktop keyboard focus, no page-wide overflow, category/search/mode/reset, direct deep links/back, secondary canonical/compare/controls routes and historical sidebar. Record machine-readable matrix, expected/actual discrepancies, reproducible command, exact SHA/tree, representative screenshots; no browser run from CVR-01. |

Planned owner walkthrough examples (existing repository facts checked, UI not yet verified):

- OSS/self-hosted → Memory → Long-term memory: Khoj record `khoj-c316-v2-leaf-long-term-memory`, native, documented direct, v2.0.0 released; recorded user switch-off, [original source](https://github.com/khoj-ai/khoj/releases/tag/2.0.0). OpenClaw record `c310-openclaw-v2-leaf-long-term-memory`, configurable, documented conditional, v2026.11.10 released; requires selecting bundled Knowledge provider or configuring `plugins.slots.memory`; default memory-core not assessed, [original source](https://docs.openclaw.ai/releases/2026.11.10). Contrast user paths, not editable-memory proof.
- Managed → choose Dots then Integration: selected sourced positive versus explicit no qualifying or outside-scope examples to be chosen by CVR-02 from actual typed records; no claim of unsourced capability.
- Emerging → Instinct or Fo: no material assertions; retained domain headings with partial/unverified distinctions, no categorical negative; contrast category peer material paths. Separate model facet across all agents and exact control comparison (no inferred generic support). Show concise representative screenshots/local preview and links to exhaustive machine-readable findings, not 1,176 manual clicks.

**Checkpoint A:** author inventory reconciled; independent exact-head docs review and owner decision required before CVR-02. Decisions/status maintained in [separate CVR status](capability-visibility-review-status.md). No UI audit, coding or further research initiated.
