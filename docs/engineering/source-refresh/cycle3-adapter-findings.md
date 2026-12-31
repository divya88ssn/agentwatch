# Cycle 3 adapter development evidence — December 30, 2026 (Eastern)

Exact accepted starting commit `9ecfd22f0da4596d50fc9bc019097dd473477c6e`. These checks were executed immediately during backlog continuation. They are **not** a scheduled weekly audit, release publication, complete source/history coverage, or enrollment of recurring collectors. No accepted release/capability records or canonical source IDs are changed.

## Verified scoped source equivalence

[Machine-readable evidence](cycle3-auxiliary-evidence.json) records two actual successful scoped runs (23:55–23:56 UTC Dec 30), original/verified canonical URLs, first and repeat attempt timestamps, repeat actual last success, exact metadata/paragraph fingerprints and scope. The first run's exact completion time was not retained; do not infer it from a later timestamp. The code requested robots.txt and fixed official feed and registered page URLs; no linked item traversals, redirects, credentials or rate-limit workarounds. All four applicable robots controls permitted the exact requested URLs on both runs. This is an observed robots policy result, not legal permission for unrestricted reuse. Non-www Tomo robots redirected during investigation; no request was made to the non-www feed/article paths. The separately verified www feed/page surface was already in the cycle-two feasibility ledger; HTML explicitly advertises non-www canonical links.

| Official auxiliary surface | Actual bounded returned metadata | Verified equivalence to exact registered source(s) | Scope / outcome |
|---|---:|---|---|
| [Grok Bot RSS](https://grok.com/product/bot/changelog/rss.xml) | 69 valid / 69 returned | [Registered changelog](https://grok.com/product/bot/changelog): 12/12 scoped HTML dates, anchors and titles match RSS | Product-scoped metadata equivalence only; not 69 reviewed release facts. Existing 1 source ID, not a new source. |
| [Wajo Fieldnotes RSS](https://wajo.ai/blog/rss.xml) | 3 valid / 3 returned | [Unveiling Wajo](https://wajo.ai/blog/unveiling-wajo/) and [trust/task completion](https://wajo.ai/blog/trust-and-task-completion/): canonical/title/original date match; 23 and 35 scoped paragraph fingerprints respectively | Broad publisher discovery; no inferred Fo capability or release status. Two exact registered article IDs. |
| [Tomo Blog RSS](https://www.tomo.ai/blog/rss.xml) | 5 valid / 5 returned | [Introducing Tomo](https://www.tomo.ai/blog/introducing-tomo), [Link](https://www.tomo.ai/blog/tomo-x-link), [Dachi](https://www.tomo.ai/blog/dachi-1-0): canonical/title/original date match; 14 and 4 scoped paragraph fingerprints from first two articles; Dachi metadata only | Publisher-wide announcements/research/company news. Keep original www retrieval and verified canonical non-www link distinct; don't traverse non-www links. Dachi custom page needs human body interpretation. Three exact registered article IDs. |
| [Meta Newsroom RSS](https://about.fb.com/feed/) | 10 valid / 10 returned | [Muse Network](https://about.fb.com/news/2026/12/muse-network-connect-your-muses-and-get-more-done-together/) canonical/title/original UTC publication timestamp match, 12 scoped paragraph fingerprints | General publisher news feed includes other products and unrelated stories. One exact registered article ID, never classify remaining items solely by vendor/title. |

Each repeated run found **zero metadata fingerprint differences and zero scoped page fingerprint differences**. This proves deterministic repeat on those snapshots; it does not prove no material vendor change across the entire source. Unreviewed articles, unreturned history, JS content, body/status semantics and actual rollout/capabilities remain undetermined. Fingerprints concern normalized bounded article paragraphs, excluding embedded/nested articles and recommendations; no raw paragraphs are committed. No observed live vendor body/date/status correction occurred during these repeats; existing reviewed historical publication #19 is separately recorded. Fixture tests produce a review-required change with prior and candidate date/body retained rather than claiming an observed correction.

## Coverage denominator and remaining constraints

The previously verified development baseline remains six existing GitHub collectors + five scoped research body pilots, 11/51 sources and 11/21 agents. Cycle 3 adds **six exact registered article metadata comparisons**, of which five have scoped article paragraph fingerprints; the Grok RSS verification overlaps its already-counted HTML pilot.

- **17/51 (33.3%)** registered source IDs / **14/21 (66.7%)** agents have existing collector or scoped development pilot code and live evidence. Of the 45 research IDs, **11/45 (24.4%)** have a scoped pilot (ten body/paragraph-fingerprint, one metadata-only Dachi).
- **16/51 (31.4%)** IDs have an existing collector or scoped body/paragraph-fingerprint pilot; **34/45** research IDs remain manual/unknown for any additional collector. All 45 research sources still require human semantic/status review. A broad feed is never counted once per vendor story; only these explicitly compared registered article IDs count, and no canonical sources are added.
- **Recurring enrollment:** still only six existing GitHub collectors. The other development pilots are candidate retrieval implementations, not active automated weekly source adoption; weekly job remains separately scheduled and real first two executions are future-dated. Owner must approve any recurring auxiliary scope and exact source-registry change. No source is declared permanently unautomatable from one failed or absent check.

[Feasibility registry](feasibility.json) retains all earlier 51 source-row classifications and source-specific next actions and records cycle-three checks only for the seven scoped source IDs (one overlaps). The broad feeds may discover new item URLs, but the CLI does not fetch them; analysts must individually verify relevant source facts and exact status/availability manually.

## Implementation and verification

```sh
node scripts/source-auxiliary-cli.mjs grok wajo tomo meta
node --test tests/source-auxiliary-feeds.test.mjs
npm ci
npm run ci
node scripts/task-status.mjs
node scripts/phase-status.mjs
```

The adapter uses fixed HTTPS URLs, no arbitrary network traversal, bounded UTF-8 streams, explicit MIME and strict publication-date round trips, duplicate/identity/URL validation, conservative applicable robots rules for collector and relevant AI retrieval agents, no access/rate-limit retry, no automatic source status. Records are discovery metadata/paragraph fingerprints only. The local ignored CLI retains prior evidence when a retrieval fails, a page is missing, a body layout drifts or a feed window truncates; change events require independent materiality/semantic review. No accepted data write. Fixture checks cover new/changed/unchanged, malformed publication dates/URLs, duplicate feed identity, source metadata mismatch, pagination/link non-traversal, robots restrictions and ambiguity, rate limit, redirects, oversized body, MIME/type failures and retained prior success/history. The exact-head independent reviewer must verify the PR, including the bounded live evidence and test results, before integration.

**Acceptance evidence:** A2 now has actual previously missing Grok non-GitHub feed/HTML equivalence, verified exact registered article metadata across Wajo/Tomo/Meta, repeat and explicit robots-gated adapter; remaining owner-approved recurring scope and full history/rollout are not established. A3 repeat/no-duplicate/failed-fetch preservation and metadata/body correction paths are exercised; actual changed official vendor body in repeats remains unevidenced, and historical owner-approved review is separate. A4 adds six exact registered source IDs to bounded pilot coverage and validates their original/canonical URLs, not four new canonical feeds; adoption/recurring scope awaits owner decision and review. All 34 other research IDs retain explicit prior source-specific manual/unknown fallback. A5/S7 require actual January 4 and 11 runs; nothing in this file marks either completed.

### Additional direct feasibility (no new pilot)

Three other already-registered listing sources were tested without guessing new endpoints: Instinct blog returned a 3,762-byte HTML shell with a module script but no RSS/Atom link, dated article/time tags; retain manual research rather than claiming the blog is empty. Apple newsroom was not requested because its robots policy syntax exceeded the conservative parser; ChatGPT release notes was not requested because an applicable crawl-delay requires separate access/cadence review. These results are explicit source-specific next actions, not access failure of the actual pages or evidence of permanent ineligibility; none changes the 17/51 bounded development coverage.

### Final parser replay and exact evidence boundary

After the two live adapter runs, local final-code replay against the earlier 23:52 UTC bounded direct response captures reproduced all four metadata digests, all six registered article title hashes/canonical-date matches, all five paragraph fingerprints, and the Grok 12/12 comparison. No third live adapter run was needed. The initial code recorded first/second event timestamps but not the exact first completion; the final CLI now stores a bounded check-history record even for unchanged or failed attempts and a separate feed-success/finish timestamp. These are implementation improvements, not retrospective claims about missing timestamps.

### Independent-review correction

The reviewer identified first-match ambiguity for duplicate required RSS fields and an HTML document with multiple title elements. The adapter now fails closed on duplicate title/link/GUID/publication-date fields and missing/duplicate HTML title elements; synthetic regressions verify refusal. The sanitized `metadataDigest` algorithm is explicitly reproducible: SHA-256 of UTF-8 strings `identity + " " + metadataFingerprint`, sorted, joined with LF and no trailing LF. Each record fingerprint is SHA-256 of `JSON.stringify([url,guid,title,publishedAt])`. The exported helper reproduces all four existing saved digest values exactly and ignores order. Final corrected parser replay on prior captured official feed and page responses again reproduced all four digests, seven exact page comparisons and five scoped paragraph hashes. No extra network requests were made after this correction.
