# Cycle 3 independent blind analyst evaluation

Engineering baseline: 9ecfd22f0da4596d50fc9bc019097dd473477c6e (accepted main). Independent reviewer baseline clean CI: 69/69 tests, all validators, build and strict task/phase CLI. The reviewer selected and labeled actual public source records separately from the analyst; sent only packet records after sealing gold. Received locked analyst submission before accessing it for scoring. Only original paraphrases, bounded source scopes, public links, fingerprints, and judgments are committed; raw fetched bodies remain ignored local evidence.

## Attempt 1 (frozen original protocol)

Selection: 12 distinct official records, five structured GitHub (OpenClaw/Hermes/Khoj), seven website (Town/Lindy), no overlap with cycle 2 calibration or holdout. Twelve GitHub release bodies were retrieved with verified metadata; one truncated record excluded from candidate selection. Larger releases are explicitly bounded to complete paragraphs/sections/bullets, never whole-release analysis. Website scopes are exact parsed date-bound named entries. Includes one packaging/process negative, explicit scoped removal, ordinary fixes, published beta-named versus actual prerelease and explicit rollout transition, and scoped source/role/condition qualifiers. This is a purposive bounded evaluation, not a random market sample or general production reliability claim.

Before author access, sealed source packet SHA256 ea49ecec25615479f17295b23735b97576b8eb5b82ba935a60f0b6bac35b9d06 and exact [gold file](cycle3-blind-gold-1.json) SHA256 d4c28be99521c90bfb7b48b516835aab7698c5380e00cedac5cea3ee00ce9e4c. After frozen baseline and before analyst lock, [rubric](cycle3-blind-rubric-1.json) SHA256 56e6af08ba1aff9aabd7bd0a95847d9dbb449fd5a5ca119013aa4e1b535fed47. Analyst submission file SHA256 87ca249be006b0acfea11ef74d0b0b2a58b1dd06641c9456b06b17510bfed2bd, canonical submission fingerprint aa75f5d7f7478b4626ff696c0bd1a654cd8efdeddeda6ba0da80dd2451d942fe, independently confirmed after receipt. All 12 exact row identities/date/source status metadata, 21 fact evidence spans and one explicit candidate status evidence span verified against original packet hashes.

| Metric | Untuned frozen rule extractor | Independent analyst |
|---|---:|---:|
| Dates correct | 12/12 | 12/12 |
| Candidate status correct | 11/12 | 12/12 |
| Exact record kind | 1/12 | 11/12 |
| Full expected material facts recovered | 0/18 | 16/18 |
| Partially recovered gold facts | 0 | 2 |
| Entirely missing gold facts | 18 | 0 |
| Fully supported submitted claims | 0 submitted | 19/21 |
| Partial submitted claims | 0 | 2 |
| Wholly unsupported submitted claims | 0 (abstained) | 0 |
| Optional conditional mappings supported | none | 7/7 |
| Abstained records | 12/12 | 1/12 (correct negative) |

Frozen deterministic extractor SHA256 remains 765273e74b21dd3531587742b2500de4013982c9c7c5f37deb5c8a02cb5518f4; no rule modifications or tuning. It abstained on all 12 and omitted all 18 precommitted scoped facts. Analyst improved useful recall substantially. Independently reviewed [per-record judgments](cycle3-blind-result-1.json) preserve exact fact splits and material qualifiers without double-counting. The 21 submitted statements split three gold facts into accurate finer-grained components.

**The first blind analyst attempt is review-blocked.** A correct paraphrase about hiding already-retired legacy workflows was wrongly classified as a new removal; this can incorrectly retire capability history. Two facts were partial: promotional sender vs message category, and top-priority source-channel scope omitting explicit email/Slack. One banner notice was categorized as documentation vs release fact; narrower evidence retained, recorded non-material disagreement. No unsupported entirely invented claim or mapping detected, but material misclassification and qualifier omissions fail the bounded zero-material-error gate. A5/S7 live weekly operations remain pending; no publication authorized.

The reviewer requires generalized temporal/withdrawal and source/role/channel/time qualifier guardrails, evidence spans, independent semantics vs classification assessment, split/merge alignment and optional mapping entailment (not exact gold list memorization). Old locked submission remains immutable; a new blind sample must be selected after freezing the revised contract. Never re-label, re-score a tuned first packet, or mark automatic quality complete using calibration.


## Attempt 2 (new untouched packet after contract freeze)

The generalized temporal/withdrawal/qualifier validation and review schema v2 was frozen (source-analyst-session.mjs SHA256 b92d997afba403bed20e664206320fa821ddfa3cb354435d1d941922550b6b1e) before this second sample was selected. Eight fresh actual source records: four structured GitHub (Open Interpreter and Khoj), four exact Town/Lindy official web entries; all identity-disjoint from all prior calibration, first holdout and attempt 1. Eight additional GitHub API release-body checks succeeded. Includes a genuine scoped picker-option removal, retained existing picker option, user-admin remove/uninstall vs product withdrawal, prerelease role/condition scope, external connector read-only condition, Outlook channel/timing/fallback qualifiers, and release-process-only negative. Purposive scoped sample; no complete-history, population reliability or autonomous production certainty.

Sealed fresh packet SHA256 953d2463b9cff0a536730b7e6ed1a55a9c26a0432dd19e3e4c0d63a8ad5899aa; precommitted [gold file](cycle3-blind-gold-2.json) SHA256 bfad14d5e19b4983a726ee9344195cfe1595a9ef6a89c8718f102cc15b08f9d2 before handoff. Analyst locked file SHA256 24b4bdefb4929c14e01ce922af34c8032d1f5dbae22ca3e3e925f640e59a1faa, canonical submission fingerprint d0d2e47f457991633119397ee9dd40669bce1f9b1dcab6f99e62e12ca0792d40. Independent verifier confirmed all body/row/source metadata hashes, 15 exact fact spans, 26 qualifier spans and one withdrawal span. The label file remains byte-identical.

| Metric | Untuned frozen rule extractor (same fresh packet) | Analyst v2 |
|---|---:|---:|
| Dates / statuses correct | 8/8 each | 8/8 each |
| Record kind correct | 1/8 | 8/8 |
| Full gold material facts recovered | 0/16 | 16/16 |
| Fully supported submitted facts | 0 submitted | 15/15 |
| Partially supported or unsupported | 0 (abstained) | 0 |
| Conditional mappings supported | none | 4/4 |
| Scoped negative abstention | 1/1 (all 8 abstained) | 1/1 |
| Material classification / qualifier errors | 7 positive records missed | 0 |

One submitted fact correctly combines two expected atoms (addition of named Anthropic picker models plus explicitly retained existing model with historical-context qualifier). No double-counting; safer downstream machine handling may retain distinct temporal atoms but the draft expressly states retention is not new. **Reviewer gold defect:** the sealed C01 gold incorrectly recorded nine removed picker choices and inadvertently omitted claude-3-5-sonnet-20241022. Actual exact source body specifies ten, all correctly included in the analyst's locked draft. The original gold and hash are preserved; the source-grounded adjudication records the discrepancy explicitly. No analyst misclassification. For C05 the source-faithful word "remove" is preferable to "delete" for potential promotion; the bounded team-admin operation is supported, with no claim of irreversible deletion or product feature withdrawal. All other material conditions and documented scope are preserved.

**Disposition: sample-passed-not-publication-authorized.** Independently reviewed exact [result](cycle3-blind-result-2.json). This meets only the proposed bounded analyst-assisted draft quality threshold, not the failed deterministic extractor or automatic intelligence publication. Every future candidate still requires actual source-grounded independent review and owner-approved publication. No real scheduled weekly audit was performed.

## Machine aggregation and reproducibility

The final frozen v2 evaluator was executed against both exact locked submissions, packet fingerprints, reviewer normalizations and adjudications. This is machine aggregation of independent semantic judgment, not automated semantic verification; the machine input schema adaptation occurred after locks and does not replace the original sealed label hashes. Attempt 1's prerelease-only optional mapping examples are omitted from normalized mapping coverage because script forbids such hypotheses; all original labels, fact scope and results retained. Attempt 2's reviewer gold defect is recorded separately, no revision to sealed gold. The original rules were not tuned.

- [Attempt 1 machine evidence](cycle3-blind-machine-1.json), SHA256 157bf59ae9cb7cdb6d394ab537f868021ddee70aedd218e718877952f8f5e938: review-blocked; 19/21 full precision, 16/18 full recall, 2 partial facts, 2 material classification counts (one row and its fact), 2 qualifier errors.
- [Attempt 2 machine evidence](cycle3-blind-machine-2.json), SHA256 664a4ee00040a3e2ed9e05dd5f6a581641d6a452549393b1e051f32956ec8628: sample-passed-not-publication-authorized, 15/15 supported, 16/16 gold full, 4/4 included conditional mappings, no material errors; one optional mapping not submitted is not an error.

Use the v2 protocol for future evidence-grounded analyst drafts, independently review each candidate and block unresolved material errors. Continue using separate explicit access/scope checks; do not automatically treat broad feeds, title-only metadata, unknown availability or prereleases as verified capability gains. Actual January 4 and January 11 scheduled reports and PR idempotence remain future operational checks. All candidate-only material remains unpublished by these evaluator artifacts.
