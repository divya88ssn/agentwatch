# Phase 2 interaction specification
[P2-01–P2-05](../product/phase2.md)

## Persistent navigation
Keep the Phase 1 catalog as Agent Explorer. Add clear tabs or navigation for Capability Atlas and Workflow Explorer. Preserve search, category, agent selection, stable agent deep-link behavior and responsive layout. Never erase source coverage, release status, or separate official future roadmap. Cross-view links should preserve selected agent/capability where feasible; provide clear return navigation.

## Agent Explorer
- At agent level show actual analyzed release count of recorded releases and an explanation of pilot scope. Distinguish analyzed, partial, no material changes, unavailable and not yet analyzed release states. Other 19 roster agents are unreviewed for intelligence unless accepted data proves otherwise.
- Capability profile groups mapped changes by capability, not a vendor checklist. The card says evidence found/conditional/not evidenced and links to specific supporting changes.
- Dated release cards retain original version/date/status/official source, render richer joined summary when available, expand individual feature title, summary, kind, evidence note and related capabilities. For unreviewed notes, keep Phase 1 metadata with a clear not-yet-analyzed label instead of inventing analysis.
- Official planned/announced notes are not a released capability and remain a separate status/treatment.

## Capability Atlas
- Six named themes, 18 shared capabilities with descriptions; browse/filter by theme, capability, agent. Detail shows time-ordered release/change evidence (agent + version/date/status, kind, mapping type, rationale, source link). Each item jumps to or identifies its originating agent release.
- Compare observed evidence across agents; report missing evidence as not evidenced, not unsupported. Do not use patch counts, raw release volume, unsupported maturity scores or percentages interpreted as product readiness.
- Display removals/withdrawal evidence and fixes honestly as history; never let patch-only records boost support. Distinguish preview and inferred evidence. Exclude planned-only evidence from positive availability assessment.

## Workflow Explorer
- Five initial templates are analytic concepts, not claims of certified workflows. Show description, named requirements and limitations.
- Choose a workflow; per agent and required capability render evidence found (direct positive released evidence), conditional (inference, preview or unresolved limitation), or not evidenced. Show the matching source records for each cell or detail.
- A latest relevant explicit removal or withdrawal supersedes the corresponding earlier positive evidence conservatively; fix-only evidence and removals never independently establish capability availability. Do not infer all implementations of a broad capability were removed where source scope is ambiguous; mark conditional and show actual evidence.
- Feature-to-workflow path traverses capability IDs; no independent availability booleans, no aggregate readiness ranking, no end-to-end validation claim. User workflows may require channel/permissions/outcome verification beyond required capabilities.

## Accessibility and verification
Use buttons/links/landmarks with semantic names and focus, keyboard accessible expansion/filtering, readable no-data and unknown states, text labels in addition to color, no horizontal overflow on narrow screens. Test tabs, filter/select, correct release/source navigation, zero-evidence agent, status distinctions, removal/fix-only/preview, source coverage and responsive interaction. Do not claim graphical QA if browser cannot run.
