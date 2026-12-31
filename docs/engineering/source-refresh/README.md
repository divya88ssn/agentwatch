# Release and Capability Atlas — current implementation

**Implementation snapshot:** December 30, 2026, 7:40 PM Eastern (December 31, 2026, 00:40 UTC).

**Accepted implementation reviewed:** [`3343786b470e723347a4a477e206c2d899bfec2a`](https://github.com/divya88ssn/agentwatch/commit/3343786b470e723347a4a477e206c2d899bfec2a). This timestamp describes the documentation snapshot, not a new source audit or deployment. The exact accepted main passed 92/92 tests, all three validators, the production build, and strict task/phase status checks.


This README records the current answers to (1) what is the source of truth for the agent capability registry/atlas across the 21 agents, and (2) what is the refresh schedule for those sources. Read the [task specification](tasks.md), [verified task ledger](task-status.json), [refresh runbook](../refresh-runbook.md), and [phase-progress report](../phase-progress.md) for engineering details. Earlier baseline documents describe historical implementation states; the dated snapshot here reflects accepted Cycle 3.

## 1. Source of truth

There is no single external capability registry covering all 21 agents. AgentWatch constructs an **evidence-backed capability registry** from official vendor sources. The reviewed, versioned datasets on accepted main are the application's source of truth.

| Repository file | What it establishes |
|---|---|
| [`data/catalog.json`](../../../data/catalog.json) | 21 agents and 51 registered official source URLs, with exact retrieval methods. |
| [`data/capabilities.json`](../../../data/capabilities.json) | Canonical taxonomy: 18 capabilities across six themes. |
| [`data/releases.json`](../../../data/releases.json) | Official dated release records, dates, provenance, and availability status. |
| [`data/changes.json`](../../../data/changes.json) | Source-backed individual feature changes, release analyses, and explanations. |
| [`data/mappings.json`](../../../data/mappings.json) | Links feature changes to capabilities, with rationale and direct or inferred classification. |
| [`data/market-coverage.json`](../../../data/market-coverage.json) | Current documented capability observations and market coverage, separate from dated release evidence. |

**Evidence flow:** Official source → reviewed release or documentation fact → capability mapping → independently reviewed data PR → owner-approved accepted main → derived Atlas UI.

The [Phase 2 architecture](../../architecture/phase2-intelligence.md) and [derived assessment implementation](../../../src/intelligence.ts) define the joins and interpretation. The UI calculates direct, conditional, or not-evidenced states from linked release/version/status, change type, and mapping rather than a hand-maintained yes/no checklist. A direct addition or improvement in a released version can establish evidence; inferred or non-stable evidence and relevant later removals remain conditional. Ordinary fixes or security-only changes alone do not establish capability support. Current vendor documentation observations appear in a separate section and are not release history. Neither source-backed documentary evidence nor mappings are independently tested workflow execution. Missing evidence is unknown, not proof that a capability is absent.

For example, [Hermes v1.1.2](https://github.com/NousResearch/hermes-agent/releases/tag/v1.1.2) describes a restricted trial offering to schedule completed tasks. It is mapped to scheduled tasks and human approval as **conditional**, not universally available. The offer is limited to a specified subset of new opted-in installations and requires permission before anything is saved.

### Accepted market evidence coverage

- 746 release entries.
- 106 partially analyzed entries; 0 fully analyzed.
- 268 individual feature changes.
- 358 capability mappings.
- 97 current documented capability observations across all 21 agents (market-wide assessment dated December 25, 2026).
- 19/21 agents have dated history. Instinct and Alien have current documentation observations but no verified dated release history.

The separate [Use-case Registry](../use-case-registry/README.md) records reports and examples of agent use; it is not used to infer official product capabilities.

### Official evidence sources tracked by agent

The following are the source labels and representative primary links from the canonical [source registry](../../../data/catalog.json). Numbers are registered sources per agent, totaling 51. Refer to the canonical registry for the full exact URL and retrieval-method list; linked official evidence can also appear in the documented-observation or release data.

#### Managed personal agents (24 registered sources)

- **ChatGPT dots (3):** [release notes](https://help.openai.com/en/articles/6825453-chatgpt-release-notes), [introduction](https://openai.com/index/introducing-dots/), [getting started](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot).
- **Claude Duet (3):** [changelog](https://claude.com/changelog?product=claude-duet), [introduction](https://claude.com/resources/articles/claude-duet), [support docs](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet).
- **Muse (5):** [Meta Newsroom](https://about.fb.com/news/), [Muse Network](https://about.fb.com/news/2026/12/muse-network-connect-your-muses-and-get-more-done-together/), [introduction](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/), [rollout and controls](https://about.fb.com/news/2026/11/muse-is-rolling-out-to-more-people-around-the-world-muse-does-the-work-you-stay-in-control/), [EU release](https://about.fb.com/news/2026/12/meet-muse-your-personal-ai-agent-now-in-the-eu/).
- **Gemini Spark (5):** [announcement](https://blog.google/innovation-and-ai/products/gemini-app/next-evolution-gemini-app/), [Gemini product news](https://blog.google/innovation-and-ai/products/gemini-app/), [June updates](https://blog.google/innovation-and-ai/products/gemini-app/gemini-spark-updates-june-2026/), [Chrome updates](https://blog.google/innovation-and-ai/products/gemini-app/gemini-spark-updates-july-2026/), [task/workflow documentation](https://support.google.com/gemini/answer/17094507?co=GENIE.PlatformAndroid&hl=en).
- **Grok Bot (1):** [changelog](https://grok.com/product/bot/changelog).
- **Perplexity Personal Computer (2):** [changelog](https://www.perplexity.ai/changelog), [Windows announcement](https://www.perplexity.ai/changelog/shared-workspaces-personal-computer-for-windows-and-model-council).
- **Manus Cue (3):** [Manus 2.0 introduction](https://manus.im/en/blog/introducing-manus-2-0), [Manus 2.0 help](https://help.manus.im/en/articles/17190150-what-is-new-in-manus-2-0), [Cue help](https://help.cue.im/en/articles/17212554-what-is-cue-and-how-do-i-get-started).
- **Siri AI (2):** [Siri AI beta announcement](https://www.apple.com/newsroom/2026/09/siri-ai-a-profoundly-more-capable-and-personal-assistant-is-here/), [Apple Newsroom](https://www.apple.com/newsroom/).

#### Open-source/self-hosted (14 registered sources)

- **OpenClaw (2):** [GitHub releases](https://github.com/openclaw/openclaw/releases), [release notes](https://docs.openclaw.ai/releases).
- **Hermes Agent (2):** [GitHub releases](https://github.com/NousResearch/hermes-agent/releases), [documentation](https://hermesagent.com/docs).
- **Nod (3):** [GitHub releases](https://github.com/n8n-io/nod/releases), [documentation](https://nod.n8n.io/docs/get-started/what-is-nod/), [introduction](https://blog.n8n.io/meet-nod/).
- **Khoj (2):** [GitHub releases](https://github.com/khoj-ai/khoj/releases), [development docs](https://docs.khoj.dev/contributing/development/).
- **Open Interpreter (2):** [GitHub releases](https://github.com/openinterpreter/openinterpreter/releases), [official repository](https://github.com/openinterpreter/openinterpreter).
- **NanoClaw (3):** [GitHub releases](https://github.com/nanocoai/nanoclaw/releases), [changelog](https://github.com/nanocoai/nanoclaw/blob/main/CHANGELOG.md), [official repository](https://github.com/nanocoai/nanoclaw).

#### Emerging personal agents (13 registered sources)

- **Instinct (2):** [product site](https://instinct.com/), [official blog](https://instinct.com/blog).
- **Poke (1):** [release notes](https://poke.com/docs/release-notes).
- **Alien Agent (1):** [official agent privacy article](https://alien.org/blog/agent-privacy).
- **Fo/Wajo (3):** [product site](https://wajo.ai/), [launch article](https://wajo.ai/blog/unveiling-wajo/), [trust research](https://wajo.ai/blog/trust-and-task-completion/).
- **Town (2):** [updates](https://www.town.com/updates), [documentation](https://www.town.com/docs/getting-started).
- **Lindy (1):** [changelog](https://www.lindy.ai/changelog).
- **Tomo (3):** [introduction](https://www.tomo.ai/blog/introducing-tomo), [Link announcement](https://www.tomo.ai/blog/tomo-x-link), [Dachi article](https://www.tomo.ai/blog/dachi-1-0).

## 2. Refresh schedule and publication workflow

**Every Monday, around 9 AM Eastern.** All 51 registered official sources across all 21 agents are included in the same weekly audit. The standing audit has been configured and is active; actual scheduled execution remains unverified as of this README timestamp.

| Date | Scheduled operational milestone |
|---|---|
| January 4, 2027 | First live audit and dated status report. |
| January 11, 2027 | Second audit verifies change detection, deduplication, and recovery. |
| Every Monday thereafter | Continue checking all canonical sources and generating candidate updates. |

Six registered GitHub feeds have existing collector support; all other registered sources are reviewed manually or through independently validated scoped retrieval. Four auxiliary surfaces were explicitly approved for adoption within the **existing** Monday audit in [PR #25 owner approval and verification](https://github.com/divya88ssn/agentwatch/pull/25#issuecomment-8239151839): Grok Bot RSS (existing changelog), Wajo Fieldnotes RSS (Fo launch and trust articles), Tomo Blog RSS (three registered articles, Dachi metadata only), and Meta Newsroom RSS (Muse Network article). These are discovery and bounded evidence retrieval, not 4 new canonical sources, exhaustive feeds, or current product availability. Recheck access and robots policy, preserve previously verified history and actual last success, label unavailable/partial/not-attempted outcomes, use manual fallback, and record real evidence. The verified engineering pilot coverage of 17/51 source IDs is not proof of successful recurring coverage. No additional scheduler is created.

Each weekly report is saved as dated Markdown and JSON on a report-only branch/PR. Retain a separately sanitized auxiliary checkpoint companion for verified repeat comparison, including last-success time, retained item fingerprints and page metadata/fingerprints with no raw source bodies. Changes require actual source-supported analysis, independent semantic review, CI and separate owner approval of a data-only PR before publication. The autonomous rule extractor remains blocked; use the [independently reviewed analyst-assisted protocol](analyst-cycle3-protocol.md) with the [blind evaluation evidence](cycle3-blind-evaluation.md). No unattended release or capability publication.

The accepted Cycle 3 implementation is 9/15 source-refresh tasks (60%) and 51/59 acceptance criteria (86.4%). Six remaining tasks require actual weekly audit evidence (S2, S3, S4, S5, S7, A5). Engineering P0 and P2 implementation gates are verified for bounded adapters and reviewed analyst-assisted extraction/evaluation/publication respectively; P1 still needs real operational verification. Use the [phase progress](../phase-progress.md) and the strict task/phase CLI for updated status after any later reviewed commits.

The Use-case Registry is separate. It has a tested repeatable manual curation process, **no recurring use-case refresh schedule yet**, and is not part of this official-source audit.

## Phase 3 C320 manual candidate rehearsal handoff (December 31, 2026)

The [C320 dated verification and runbook](../phase3-capability-atlas/c320-verification.md) records a single approved Dots Help Center path checked manually against an exact accepted feature snapshot; no change in the scoped documented mechanism, deterministic C319 no-change receipt, separately labeled synthetic partial/failure/replay fixtures. This author-partial rehearsal is pending independent exact-head review and is **not** a weekly audit or new source/schedule activation; no canonical record or last-success update. For a future manual candidate check, select the coordinator-verified accepted commit and exact frozen source/target/path, record actual access status/time/locator, run the read-only fingerprint and candidate validation twice, keep historical records and last-success on partial/failure/no-change, and require independent semantic review and owner approval before publication. Existing Monday ~9 AM Eastern audit of 51 canonical sources and approved bounded auxiliary surfaces, Jan 4 and Jan 11 operational gates, and manual separate Use-case Registry are unchanged. No new collection or publication automation.
