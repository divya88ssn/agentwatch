# Use-case Registry — current implementation

**Implementation snapshot:** December 30, 2026, 7:40 PM Eastern (December 31, 2026, 00:40 UTC).

**Accepted implementation reviewed:** [`3343786b470e723347a4a477e206c2d899bfec2a`](https://github.com/divya88ssn/agentwatch/commit/3343786b470e723347a4a477e206c2d899bfec2a). This timestamp describes the documentation snapshot, not a new source audit or deployment. The exact accepted main passed 92/92 tests, all three validators, the production build, and strict task/phase status checks.


This README records the current implementation answer for the separate Use-case Registry feature. See [product requirements](../../product/use-case-registry.md), [task specification](tasks.md), [verified task ledger](task-status.json), and [manual curation runbook](curation-runbook.md). This dated snapshot reflects the current accepted Cycle 3, not earlier seed/proposal counts or operational claims.

## 1. Purpose and implemented user experience

The purpose is to discover **what people actually do with personal agents**, independently of what vendors say their products can do. A fourth navigation tab in AgentWatch is implemented by [`src/UseCaseRegistry.tsx`](../../../src/UseCaseRegistry.tsx), with filters for:

- Market category (managed, open-source/self-hosted, emerging).
- Agent (all 21 remain visible, including documented evidence gaps).
- Use-case domain.
- Evidence type.

The UI supports navigating from a case to the corresponding agent's official releases and capabilities, and back, using deep links. Per-agent coverage, disclosed tracked discovery sources, recorded audit scope, and pending candidate counts are visible, including explicit no-qualifying-story and no-filter-match states. A responsive browser test covered all 21 agent routes at five screen widths (105 agent/viewport combinations), source disclosure, filters, links, keyboard interactions, and return navigation. See [browser QA](browser-qa.md).

Every use-case card includes:

- Task title, domain, concise original paraphrased summary.
- **Trigger → inputs → agent actions → output.**
- Public attribution, original publication date (or unknown), source link, and date checked.
- Evidence type and explicit limitations.

Examples:

| Agent | Case | Evidence distinction |
|---|---|---|
| OpenClaw | A team reports using a Slack agent for data operations, alert investigation, PR creation and post-fix checks. [Original report](https://community.openclaw.ai/t/running-openclaw-as-a-data-platform-ops-agent-for-10-months/739). | First-person report; no independently verified uptime or quality metrics. |
| Town | A user reports that their agent prepares the next day's meeting briefs using calendar, email and web context. [Original report](https://community.town.com/t/favorite-workflow-is-a-simple-one/304). | First-person account; accuracy and time savings not measured. |
| Hermes | A documented daily research briefing configuration. [Original guide](https://hermesagent.com/docs/guides/daily-briefing-bot). | Tutorial; not demonstrated user deployment or independently verified execution. |

## 2. Actual curated dataset

**25 reviewed use-case records across 20/21 catalog agents:**

- **11** first-person community reports.
- **7** vendor-published usage stories.
- **7** documented tutorials/examples (not asserted as deployed usage).

Seven use-case domains:

| Domain | Reviewed records |
|---|---:|
| Business operations | 10 |
| Personal productivity | 8 |
| Research | 2 |
| Sales and marketing | 2 |
| Knowledge management | 1 |
| Engineering | 1 |
| Developer productivity | 1 |
| **Total** | **25** |

Alien Agent is visible with a transparent evidence gap: no sufficiently detailed qualifying story was found in the bounded reviewed public evidence. A recurring discovery surface is tracked, but neither absence of stories nor existence of an index proves lack of usage or actual adoption. The registry does not fabricate a case, count tutorials as real deployments, infer ROI, market share, repeated use or outcomes absent evidence, or treat reports as official capability mappings.

## 3. Separate use-case source-discovery registry

**52 use-case discovery sources** are implemented: **21 recurring discovery surfaces, one per agent, and 31 individual evidence pages.** This is independent of the [51 canonical official-release/capability sources](../source-refresh/README.md).

Examples: [Hermes community stories](https://hermesagent.com/docs/user-stories), [OpenClaw Showcase](https://openclaw.ai/showcase), [Town community](https://community.town.com/), [Poke recipes](https://poke.com/recipes?category=integrate), public discussion forums and exact-product app-store reviews. Mixed-product communities are filtered for the exact agent identity. The complete [versioned source registry](../../../data/use-case-sources.json) records source class, exact original public URL, checked date, access/limitations, method, and next curation task. It distinguishes recurring discovery indexes from individual original evidence pages. An index is not itself a story.

## 4. Repeatable collection and independent review pipeline

Discovery sources → identify individual original story → classify evidence → deduplicate → create candidate → independent source/wording review → validated proposal → owner-approved publication.

Two bounded manual collection passes were actually performed. The second pass reopened one recurring surface per agent, added three independently reviewed stories (Tomo recipe retrieval and two Town workflows), detected four duplicates, and preserved prior accepted records. The candidate queue is empty in the accepted snapshot. The review archive binds each reviewed candidate revision to its fingerprint, date and reviewer attestation, preventing silent replacement or promotion of pending/rejected evidence. It is not cryptographic proof of an independent real-world user outcome.

The [curation CLI](../../../scripts/use-case-curation.mjs) validates candidate/source IDs, dates, evidence types, required provenance, normalized deduplication, and review fingerprints. Its proposal command writes a candidate-only artifact rather than silently replacing accepted data. Independent semantic review checks source entailment and wording; owner-reviewed publication PRs and CI gate promotion.

## 5. Repository implementation and verification

| File | Role |
|---|---|
| [`src/UseCaseRegistry.tsx`](../../../src/UseCaseRegistry.tsx) | Browse, filtering, cards, coverage, evidence and source disclosure. |
| [`data/use-cases.json`](../../../data/use-cases.json) | Accepted curated cards and 21-agent coverage. |
| [`data/use-case-sources.json`](../../../data/use-case-sources.json) | Separate use-case discovery register and provenance for each agent. |
| [`data/use-case-curation-audit.json`](../../../data/use-case-curation-audit.json) | Bounded source and candidate-review outcomes by agent. |
| [`data/use-case-collection-runs.json`](../../../data/use-case-collection-runs.json) | Actual repeat collection and deduplication evidence. |
| [`data/use-case-candidates.json`](../../../data/use-case-candidates.json) | Pending/reviewed candidate queue (empty as of accepted snapshot). |
| [`data/use-case-curation-reviews.json`](../../../data/use-case-curation-reviews.json) | Exact fingerprints and dispositions for 16 reviewed promoted candidates. The original nine seed records remain preserved. |
| [`tests/use-cases.test.mjs`](../../../tests/use-cases.test.mjs) and [browser QA](browser-qa.md) | Structural and interaction verification. |

**Implementation verified: 7/7 tasks and 12/12 acceptance criteria (100%).** The owner-approved publication is recorded in [PR #20](https://github.com/divya88ssn/agentwatch/pull/20#issuecomment-8234214608) and reconciled in Cycle 3. Current accepted main passed 92 tests, validators, build and strict task/phase checks. This is implementation completion, not proof every possible use case has been discovered.

**Refresh state:** repeatable manual curation is implemented and exercised. No recurring use-case collection schedule or crawler has been activated, and no unattended candidate publication is configured. The Use-case Registry is deliberately excluded from the Capability Atlas's existing Monday official-source refresh.
