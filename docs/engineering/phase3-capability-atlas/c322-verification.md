# C322 — Owner-reviewed publication and acceptance reconciliation

**Dated December 31, 2026, 11:35 AM ET / 16:35 UTC.** Actual Phase 3 publication complete; acceptance documentation follows as a separate docs-only PR pending exact-head independent review and merge. No second implementation release.

## c322-01: Owner approval and exact publication

- Owner approved the reviewed feature/data PR sequence and separate acceptance-only follow-up at 11:34 AM Eastern on December 31, 2026. [Approval and actual postmerge verification record](https://github.com/divya88ssn/agentwatch/pull/55#issuecomment-8259767502).
- [Release PR #55](https://github.com/divya88ssn/agentwatch/pull/55), [independent exact release preflight](https://github.com/divya88ssn/agentwatch/pull/55#issuecomment-8259057178). Exact previously accepted base `63ad640f528356cbf79f648111fbfc7deef79814`; expected reviewed head `e94396a3bea8e63224b3e70f8f6f69de0d154a9e`; prospective merge tree `7a58330fac11634b1dcf5269f09c4190dac398f4`. Main was an ancestor, so prospective tree exactly matched the reviewed feature tree.
- Serialized merge with expected head succeeded. Actual fetched [main commit](https://github.com/divya88ssn/agentwatch/commit/a82d3224ff79bde3109429e7f77aba4ad84a144c) `a82d3224ff79bde3109429e7f77aba4ad84a144c`, tree `7a58330fac11634b1dcf5269f09c4190dac398f4`, parents precisely accepted base and reviewed head above.
- Prior feature PRs serialized with separately reviewed research lane packets C315–317, integrated deterministic C318 corpus and explicit scoped actual-source C320 rehearsal. PR55 is cohesive additive schema/UI and reviewed initial data publication (UI and validators require that schema/corpus together); it is not an ongoing data-only promotion. Subsequent scoped material changes follow separately reviewed candidate data PRs as appropriate. No automatic promotion or direct main push.

## c322-02: Actual post-publication CI and exact evidence

Coordinator independently fetched and checked out the actual main merge, verified tree and parents, and ran the following at 16:35 UTC ([record](https://github.com/divya88ssn/agentwatch/pull/55#issuecomment-8259767502)):

| Command/check | Result |
|---|---|
| `npm run ci` (six validators, test, build) | PASS, 191/191 tests, 0 fail/skipped; TypeScript/Vite build passed. Vite large chunk warning nonblocking. |
| `node scripts/integrate-phase3-matrices.mjs check` | PASS, exact deterministic corpus |
| `node scripts/validate-phase3-partition.mjs --all` | PASS, combined candidate validation |
| `node scripts/task-status.mjs`, `node scripts/phase-status.mjs` | PASS, prior to reconciliation 21/22 tasks, 63/66 criteria and 0/6 final product gates |
| `git diff --check`, `git status --short` | PASS, clean |

Six validators: validate, validate-intelligence, validate-market, validate-capability-taxonomy-v2, validate-capability-assessments, validate-capability-coverage. The accepted tree is identical to the independently reviewed release, including the unchanged legacy data and tested graphical implementation; no claim of a new browser run on main. Prior [independent graphical review](https://github.com/divya88ssn/agentwatch/pull/54#issuecomment-8258888017) and [final reconciliation](https://github.com/divya88ssn/agentwatch/pull/54#issuecomment-8258991753) provide 140/140 integrated actual browser checks, controlled actual-corpus age 1/1 and isolated synthetic conflict 5/5. See [C321 graphical evidence](c321-verification.md) for exact screenshots and scope; no runtime observation of vendor claims.

## c322-03: Reconciled requirements, evidence and limitations

All 21 preceding tasks and 63 criteria were independently verified before the owner approved publication; C322 records the three final publication criteria and the six product gates against the actual accepted main implementation. Canonical acceptance text and original pinned separate planning baseline remain unchanged. Product evidenceCommit is actual main implementation SHA, not a draft or future documentation commit.

| Gate | Task scope / primary evidence |
|---|---|
| P3-01 taxonomy | C302–303, [taxonomy freeze](c302-verification.md), [validator/profile](c303-verification.md), [full roster](c318-verification.md) |
| P3-02 scoped evidence | C304–307, [contracts](c304-verification.md), [validator](c305-verification.md), [derivation](c306-verification.md), [provenance](c307-verification.md), [mode counts](c308-verification.md) |
| P3-03 Atlas UI | C311–313, C321 [agent-first](c311-verification.md), [drilldown](c312-verification.md), [groups](c313-verification.md), [browser](c321-verification.md) |
| P3-04 controllability | C308/C313/C321 [control contracts](c308-verification.md), [comparison](c313-verification.md), [graphical QA](c321-verification.md) |
| P3-05 research | C309–310, C314–318 [scope](c309-verification.md), [pilot](c310-verification.md), [partition](c314-verification.md), [all lane reviewed evidence](scale-verification-2026-12-31.md), [integration](c318-verification.md) |
| P3-06 governance | C301, C319–322 [tracking](c301-verification.md), [candidate-only](c319-verification.md), [bounded real rehearsal](c320-verification.md), [integrated QA](c321-verification.md), owner/main record above |

Ledger reconciliation records 22/22 tasks, 66/66 criteria and 6/6 product requirements; candidate documentation status is not an assertion that its own merge has occurred. Exact-head reviewer and coordinator must still test the actual documentation tree and merge it before treating the reconciled ledgers on main as published.

See [current implementation](README.md) for separately reported 378/504/147 reviewed canonical/granular/control dispositions, 166/116/35 material cells, 317 scoped documentary positives and qualified nonexclusive canonical mode memberships. Zero runtime tests or documented negatives; reviewed partial and no-qualifying evidence is not unsupported. Release lifecycle and evidence quality remain separate. Scope, lifecycle, controls and unknowns are not market readiness or rates of general availability.

[Existing Monday audit](../source-refresh/README.md) remains independent with six unfinished operational tasks (9/15 verified, 51/59 criteria); Jan 4/Jan 11 actual reports pending. [Use-case Registry](../use-case-registry/README.md) unchanged (7/7, 12/12), with separate sources and manual collection. No scheduler, source expansion, deploy, runtime test or Phase 4 authorization/credit. Legacy canonical sources, releases, use-case and workflow evidence, prior ledgers and specs intact.
