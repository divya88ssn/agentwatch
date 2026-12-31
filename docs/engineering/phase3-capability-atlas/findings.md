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

## C301 implementation candidate — December 31, 2026

- C301-F01: existing legacy two-stream task registration and Phase 1/2 product report do not contain Phase 3. The new registry reads the independent Phase 3 tracking baseline and separate product evidence ledger; Phase 3 task acceptance decomposition must reproduce the canonical clause exactly. Existing legacy report keys and counts retain their original meaning.
- C301-F02: Phase 3 product requirements are a distinct object; strict report refuses a P3 gate marked passed before its mapped verified task prerequisites, even with a superficially nonempty evidence list. Phase 3 and explicitly expanded totals are separate from the legacy aggregate. Planned canonical 378, granular 504, and controls at least 147 targets are reported independently, with actual reviewed values null: this registration does not implement assessment collection/coverage.
- C301-F03: scoped candidate tests include malformed/absent ledgers, mismatched baseline, duplicate, omitted or altered canonical task/criterion/requirement, and false completion. Actual commands and counts in [C301 evidence](c301-verification.md). Independent exact-head review remains pending; no feature or main merge, runtime, source research or schedule change claimed.
- C301-F04: independent review of first candidate `d31d4db8406ac47ea7d2cd8fd1c061fbfc8f7169` detected two paths to inflated criteria/task completion. The revised validator uses the canonical Phase 3 dependency DAG and criterion/task status consistency checks, with negative fixtures reproducing both cases plus malformed dependency graph tests. Exact revised-tree author CI: 100/100 tests, three validators and build; targeted 15/15 and strict status unchanged. Fresh independent disposition pending.

- C301-F05: independent reviewer PASS of revised code head `ed06384394a3ad4c519f4a0227f8f1cc4d0feee9` (tree `b7580ffcd5a2bf4be12ce8f510491d804f1ba4dc`), [review disposition](https://github.com/divya88ssn/agentwatch/pull/29#issuecomment-8255583258). C301 alone reconciled to 3/3 criteria passed, Phase 3 1/22 tasks and 3/66 criteria; no P3 product gate or research coverage claimed. The reconciliation exposed two tests dependent on live C301 state; negative-test temporary ledgers now begin from explicit pending fixtures, preserving assertions and actual-ledger checks. Reconciliation exact-tree CI and strict status checks rerun; integration and owner publication remain separate.

### C302 author candidate — December 31, 2026
Additive taxonomy with 12 domains, 56 specified leaves, one explicit model-provider facet and 18 unique scoped legacy crosswalk links. Exact candidate and legacy file hashes, relation decisions and test-fixture limitations are in [C302 verification](c302-verification.md). No support inferred by association; independent review required before integration.

- C302-F01: independent exact-head semantic definition, crosswalk, typed identity/collision and freeze-hash review PASS for `e91a61371d9d54d16b10da262479ecb0cd0d6355` ([disposition](https://github.com/divya88ssn/agentwatch/pull/30#issuecomment-8255709120)); frozen bytes unchanged. C302 verification reconciled; C301 unchanged, no P3 product gate or coverage credit. Next: integrate independently verified C302 and start C303/C304 from the accepted integration head.

## C303 author candidate
Frozen taxonomy validator enforces reviewed hashes and structural negative cases; canonical skeleton exposes all 378 rows without asserting support. Typed discovery relations never project evidence. C303 partial until independent exact-head review; C304 remains isolated. See [C303 verification](c303-verification.md).

- C303-F01: independent exact-head review PASS of `edacb4b44f72ae1654b130bd03f1296460881bad` ([disposition](https://github.com/divya88ssn/agentwatch/pull/31#issuecomment-8255815319)); C303 alone reconciled to 3/3 acceptance criteria passed. The exact frozen taxonomy and canonical profile skeleton remain unchanged; no new support evidence or P3 product gate. Next: check reconciliation CI, integrate with the independent C304 lane and execute downstream evidence projection.

### C304 author candidate — December 31, 2026
- C304-F01: additive v1 scoped assessment and coverage data envelopes are empty. A planned 378/504/at-least-147 target scope with null manifest and zero cells is not evidence of any completed check. Freeze exact shape/type/synthetic fixture hashes; independent review before C305 or research. See [C304 verification](c304-verification.md) for identity, provenance, supersession and source-failure rules. All existing data retained; C303/C305/C309 validation and live analysis remain separate.

- C304-F02: independent review of first draft found F3-05 manifest exclusion rationale missing. Revised v1 shape and type require nullable `exclusionReason` and verify a synthetic scoped subset, null no-exclusion and omitted-property rejection. C309 owns actual exclusion validation and manifest freeze. Reconciled C303 accepted integration `442995d5c86a04b46f89eb2dd421263782e18a12`; author-partial until fresh independent review. No accepted assessment or coverage records.

- C304-F03: independent exact-head review PASS of revised `b5402109a78971a6321aafa4b50bfb43e2d0bd1a` (tree `9f3bdd37570024fc7b238ac48a553bd309637f05`), [disposition](https://github.com/divya88ssn/agentwatch/pull/32#issuecomment-8255910517). Reconciled C304 to 3/3 passed criteria with frozen bytes unchanged. No new product gate, support claim or coverage credit; C305/C309 still own downstream validation. Feature integration and owner publication remain separate.
