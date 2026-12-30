# Use-case registry tasks (separate from refresh)
Base: 55c980c344a8886d403b27171f0bd05e8fa9a9dd. Scope: proposed feature branch, static app, no deployment/schedule. See [product requirements](../../product/use-case-registry.md).

| Task | Owner lane | Verification / acceptance |
|---|---|---|
| U1 Define evidence and coverage model | Product/data | Explicit separate community, vendor-story and tutorial types; date unknown distinct from checked date; all 21 catalog IDs represented; no synthetic usage claims. |
| U2 Seed representative source-linked records and separate discovery source registry | Research | Original public source and attribution on each record; paraphrase and limits; no user-level adoption assumption; leave gaps explicit. Track source IDs, classes, recurring index versus individual page, exact URL, check dates/access, limits, method and next task for every agent; link each story to matching source ID. |
| U3 Registry browse UI and deep links | Frontend | Fourth navigation tab; all agents and categories visible; filter agent/domain/evidence type; empty states and tracked-source disclosure per agent; existing agent detail links to registry and back. |
| U4 Structural tests | QA | npm test validates schema, unique IDs, source protocol, required fields, coverage consistency, dates, types, and story-to-discovery-source references; npm run ci runs prior gates and build. |
| U5 Independent exact-head review | Reviewer / coordinator | Review each source for entailment and wording, all filter/deep links and responsive layout; tests/build at exact reviewed commit; owner decides merge. |
| U6 Broaden researched coverage | Research lanes (future) | Sample remaining catalog agents by category; report reviewed-no-story separately from not researched. Search official showcases then public first-person sources; do not pad with inferred use cases. |
| U7 Repeatable use-case collection | Future data/research | Expand verified recurring discovery surfaces (9/21 agents covered; 12 still need recurring-source search); record explicit gaps if none are verified, establish deduplication; review date, evidence class, revisions and case limitations; candidate-only publication with independent semantic review. |

U1–U4 delivered as bounded seed for review. U5 pending exact-head independent review and verification. U6–U7 follow-up; no scheduler or automated crawler activated. The official release/capability update mechanism remains [separate](../refresh-runbook.md).

## Follow-up priority and exit gates

1. **P0 — U6/U7**: widen the bounded source pass across every agent, fill explicit recurring-source gaps where public evidence permits, and log reviewed-no-reported-story separately from unpublished candidates. Independent semantic review of source-linked candidates precedes publication.
2. **P1 — U7**: repeat manual candidate collection; validate exact original source and product identity, revisions, evidence classes, limits, dedup, review fingerprint, and candidate-only output. Record source failures without deleting history. Demonstrate a reviewed publication PR before any automation decision.
3. **P2 — U3/U5**: after reviewed evidence is published, improve domain and comparative browse, source freshness and defensible workflow links. Verify exact-head CI, interactive and responsive behavior, and avoid implying capability or adoption from examples.
4. **Later owner decision**: only activate recurring scheduling after a verified end-to-end manual run and explicit owner approval. Release/Capability Atlas sources remain a separate workstream.

Task-level implementation and verification evidence is maintained in [task-status.json](task-status.json). A merged implementation is not automatic evidence of operational recurring refresh or completed semantic review.
