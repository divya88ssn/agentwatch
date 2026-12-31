# Phase 3 — durable implementation findings

**December 30, 2026 planning findings (not implementation evidence).**

| ID | Finding / evidence | Affected spec and task | Next action |
|---|---|---|---|
| F3-F01 | Current `data/capabilities.json` has exactly 18 stable IDs across 6 themes; horizontal domain proposal is broader, especially memory/knowledge/learning, reasoning and persistence. | F3-01 C302–303 | Approve additive versioned crosswalk; retain original mappings and workflow semantics, no inherited child evidence. |
| F3-F02 | Legacy `src/intelligence.ts` derives direct/conditional/unknown from historical release/mapping records, while current documentation is separate. New implementation mode and scope are not available in current model. | F3-02 C304–307 | Model independent modes, lifecycle, evidence, source and scope; preserve legacy semantics. |
| F3-F03 | Current workflow templates and use-case registry are independent of official capabilities; existing Phase 2 workflow step evidence is partial. | F3-03/F3-04 | Maintain separate evidence types and ensure deep links do not imply workflow execution or controllability/portability. |
| F3-F04 | Current status scripts fix streams to source-refresh/use-case-registry and product phases to 1/2, pinned shared previous cycle. | F3-06 C301 | Register new separate baseline; retain old outputs/counts as historical active scope; add explicit expanded output and corresponding tests. |
| F3-F05 | Existing weekly audit tracks 51 official sources, with scoped pilots and real runs Jan4/Jan11 pending; use-case curation is manual. | F3-05/F3-06 C309–320 | Use exact existing source identities; proposal for new sources/access scope only after independent review, owner approval for live schedule expansion. Keep operational evidence separate. |

Future agents append stable findings IDs with source/test/PR/accepted SHA, affected spec/task, reviewer disposition, limitation and next action. Changes to accepted research assertions go through reviewed candidate data PR, not this file alone. Record material findings in repo rather than relying on chat updates.

## December 31 owner clarification
F3-F06: Agent-first canonical profile and within-capability mode grouping are the default; retain domain browser, agent comparison, evidence drilldown and controllability. Existing taxonomy is six themes/18 IDs; preserve all 18 rows per agent. F3-F07: 378 canonical cells in separate denominator; stable targetKind/targetId/path identity, no crosswalk transfer, nonexclusive distinct-ID mode counts. CI tests collisions, overlaps, all 18 unknown placeholders and outside-target leaves. Previous approved specification preserved in Git history; no implementation credit.
