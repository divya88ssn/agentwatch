# Technology Landscape: working implementation for owner UX review

**December 31, 2026 (Eastern), actual working candidate; not merged into main.** Phase 3B.1 is the only active feature. Competitive Intelligence and Technology Evolution remain held. Main publication is separately tracked in TL14; the owner already authorized exact independently reviewed Landscape merge following UX acceptance, with no additional merge-approval prompt.

## What you can see

[Overview (desktop)](qa/overview-1440.png) · [Overview (mobile)](qa/overview-375.png) · [Scheduling category comparison](qa/scheduling-comparison.png) · [Evidence disclosure](qa/evidence-detail.png)

A new **Technology Landscape** entry leads with four human-readable, bounded category contrasts, a featured outcomes comparison, then twelve expandable domains. Twenty-four independently reviewed editorial findings explain enabled behaviors and practical implications, compare named documented mechanisms and expose limitations; each has exact scoped evidence with links to the existing Atlas. No new taxonomy, source research, capability assertions, source registry, schedule or backend runtime. Inspect category coverage and gaps as supporting detail rather than the default evidence matrix. Original Atlas sidebar and routes are retained.

## Verified preview

- Actual code/head `18660314d28bcb2c3d9a522c3b12d384fd5da9d8`, tree `692faca4e469691344eaa98139d701c05091642a`: `npm run ci` **235/235 tests, 0 failures, 0 required skips**, all validators, build, explicit strict Landscape validation, strict original task/phase CLIs and CEE status; original CLI outputs byte-identical to execution baseline. [Actual CI](qa/exact-candidate-ci.txt), [strict validator](qa/strict-validator.json). Source-of-truth bytes and existing schedules unchanged.
- Browser check used actual built candidate `d3b99e98357f166b1ecb4371f18bb3bd36f0b869`, final source/data/dependencies exact same bytes (later correction changed only validator/tests), matching production JS/CSS digests independently reproduced by final CI. [109/109 actual browser checks](qa/browser-results.json), all 76 exact evidence routes, all 12 domains, five widths, no overflow, errors or external requests. Original 18-link Atlas sidebar matches exact baseline at every width. Independent frontend review separately checked 24 findings/76 refs/252 domain rows and exact route semantics; [independent UI review](qa/independent-ui-review.md). Screenshots are actual candidate not mockups.
- [Independent semantic review](semantic-review.md) of 24 findings, 72 agent examples, 76 unique exact references; all 252 agent-domain combinations and 1,176 granular cells included in evidence coverage (422 material, 413 qualifying current/preview, 754 no material). Coverage is not support, adoption or runtime validation. [Backend final independent review](backend-final-review.md): 10/10 scoped tests, current and stale authority guards. Legitimate future source refresh may produce a withheld stale Landscape narrative without blocking the existing UI; strict feature publication still requires scoped review/validation.

## Owner UX checkpoint (TL13)

From the working Technology Landscape view, inspect the overview and expand a domain. In the featured scheduling comparison, can you tell which example illustrates a morning calendar review, and what setup allows a scheduled Hermes run to skip invocation of the model based on a supplied predicate, without opening the underlying capability matrix? Town's example establishes chosen start time only; it does not rule out recurrence. Check whether the takeaway wording and comparison cards help answer **how managed, self-hosted and emerging agents differ in what they enable**. Provide adjustments or accept the experience. Keep other Phase 3B features blocked until explicitly authorized.

**Status:** TL01–TL12 verified for the reviewed candidate, TL13 owner UX review outstanding, TL14 publication/post-main verification outstanding. [Detailed backlog](tasks.md) and [ledger](task-status.json). Exact candidate publication to main is not yet performed. No source or scheduling changes, no Phase 4 implementation.
