# CVR-04 — Owner walkthrough: capability intelligence in existing UI

**December 31, 2026, 1:23 PM Eastern.** Actual tested app commit `5feb21b89c9a5cc937dddb996baca4e065e8845a`. These captures are from a local production build of that exact tree, not a deployed release. The linked [full audit](capability-visibility-review-gap-report.md) validates all 1,197 cells/200 filter configurations and 116 material granular detail routes; no need to click all cells.

### 1. What agents can do and how

Open Capability Atlas → Category Open-source and self-hosted → All matching agents → expand Memory → Long-term memory. [Actual screenshot](cvr02-audit/screenshots/oss-memory-all.png).

- Choose Native: Khoj's v2.0.0 documented memory path persists previous conversation context and may be switched off. It is native, not automatic evidence of editable memory. [Actual scoped detail](cvr02-audit/screenshots/oss-khoj-detail.png), [original source](https://github.com/khoj-ai/khoj/releases/tag/2.0.0).
- Choose Configurable: OpenClaw's v2026.11.10 bundled Knowledge memory provider must be selected/configured; default memory-core not established by this record. [Actual scoped detail](cvr02-audit/screenshots/oss-openclaw-detail.png), [original source](https://docs.openclaw.ai/releases/2026.11.10).
- Native/configurable overlays retain other domains and filter differently; each path and original source stays attributed to its agent. Tested back restores category, mode, and originating link focus.

### 2. Contrast a managed agent and an emerging category

Choose Managed → ChatGPT dots → Integration. [Actual screen](cvr02-audit/screenshots/managed-dots-integration.png). App connectors show an integration-dependent documented path, with scope visible on drilldown; Unverified overlay exposes other gaps instead of asserting absence.

Choose Emerging → all matching → Memory. [Actual screen](cvr02-audit/screenshots/emerging-memory.png). Instinct and Fo are explicitly unverified/partial, while other named agents may have distinct material evidence. Choose Custom-build required or Explicitly unsupported: no qualifying actual records, headings stay visible. Do not read empty filters as a market-wide negative.

### 3. Don't infer beyond evidence

Open model/provider facet for Hermes: [generic facet screenshot](cvr02-audit/screenshots/generic-facet-unknown.png). Outside frozen research scope; separate [actual exact control detail](cvr02-audit/screenshots/control-facet-hermes.png) describes documented named-agent/provider access and edit action, not general facet support. The historical sidebar still contains 18 links, and Canonical profile, Compare, Controllability remain accessible. [Actual 320px detail](cvr02-audit/screenshots/mobile-320-khoj-detail.png); 320 and 375 viewport checks passed.

### Checkpoint B — decision

No reproducible presentation/selector defect found within the specified audit scope. Most remaining limits concern factual research depth rather than rendering: 24 of 56 leaves per agent researched, 672 granular cells outside research scope and 388 targeted cells lacking material evidence. [Prioritized findings](capability-visibility-review-gap-report.md#prioritized-findings) distinguish these from defects and explicit unsupported status.

Owner may:
1. Close the visibility review without coding: CVR-05 skipped/closed, prior Phase 3 implementation stays intact.
2. Identify an exact presentation defect (agent/domain/mode/detail route and desired correction); only specifically approved defect IDs can proceed to CVR-05.
3. Request a separately specified research or feature expansion, outside CVR-05.

No new work beyond the audit and this review packet has been authorized.
