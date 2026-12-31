# CVR-02 / CVR-03 — Actual capability visibility audit and gap report

**December 31, 2026, 1:23 PM Eastern (18:23 UTC).** Audited accepted main `5feb21b89c9a5cc937dddb996baca4e065e8845a`, exact tree `c69e55306df3443d887374d370f9e8885b43cbe7`. Owner approved Checkpoint A after [independent baseline review](https://github.com/divya88ssn/agentwatch/pull/60#issuecomment-8261870742) and [actual merge/CI](https://github.com/divya88ssn/agentwatch/pull/60#issuecomment-8262092919). Read-only audit against accepted code/data, no vendor retrieval, no runtime execution, no application/deployment changes. Author evidence pending independent review of this evidence PR and owner Checkpoint B.

## Actual verification

| Slice | Actual result | Artifact |
|---|---|---|
| Independent raw typed evidence/coverage reconstruction versus selectors | 1,197/1,197 agent×target default cells (1,176 leaves + 21 separate facet); zero differences | [Expected machine-readable matrix](cvr02-audit/projection/expected.json.gz) |
| Domain panel in actual Chromium at desktop | 200/200 case configurations across 21 agents, 3 categories, all agents × All, six modes, return to All; 10,920/10,920 expected/actual cell observations, 2,600 domain/facet heading/order/count checks; exact identities, per-agent attribution, badges, deep-link href and accessible label; zero discrepancies | [DOM results](cvr02-audit/projection/dom-audit.json.gz) |
| Reset all filters | 3/3 category+no-search-match+native reset to all categories/blank search/All modes/Dots, 57 cells and 13 groups | [Reset result](cvr02-audit/projection/reset-audit.json) |
| All material granular detail routes | 116/116 actual routes; 3,248/3,248 raw-field comparisons including identity/scope/prerequisites/permissions/mode/evidence/lifecycle/limitations, exact source URL/locator, checks and review context | [Detail results](cvr02-audit/drilldown/drilldown-results.json.gz) |
| Owner representative journeys | 6/6: OSS memory filters/details/back/focus; managed Dots Integration/unknown; emerging unknown/empty modes; generic facet vs explicit control; Dots checked-no-qualifying; historical navigation/compare/controls + 320/375 mobile detail and back | [Results](cvr02-audit/drilldown/drilldown-results.json.gz), [walkthrough](capability-visibility-review-walkthrough.md) |

Zero page errors and zero attempted external requests blocked by the projection and drilldown lanes. DOM exhaustive checks include collapsed domain bodies; representative visible expansions and selected detail routes actually exercised, not a claim of manually expanding every row. All 21×56 leaves plus separate facet were checked; detailed source/metadata assertions cover all 116 *material granular* records, not all legacy or control claims. Source URL checks match accepted local records, not live link availability. No actual-corpus custom-build/unsupported assertion to test a positive card; both modes verified empty and headings retained. No additional synthetic fixture run in CVR-02; prior isolated C321 synthetic conflict is separate and not vendor evidence. Audit harness initially required corrections to selectors and scenario isolation; final runs against unchanged build are the reported results. Harness artifacts are preserved without production code changes.

## Prioritized findings

All comparisons above passed after harness correction. **No reproducible presentation/selector defect against the accepted corpus was identified.** No hidden omission, false category aggregation, unknown→unsupported conversion, generic facet/control inference or unresolved source link on tested material granular paths. This finding is bounded by tests above, not a claim of universally bug-free UX. The actual limits below are knowledge/evidence gaps, not instructions for new work.

| Finding | Priority for future investigation | Type and evidence | Next decision (not authorized) |
|---|---|---|---|
| CVR-G01 | High | Granular research breadth gap: 672/1,176 leaf cells outside frozen research scope (32 of 56 leaves per agent), plus 21 generic facet cells outside scope. The app exposes all 56 leaves; separate exact model/provider control records cannot establish generic facet support. [Baseline](capability-visibility-review-baseline.md); [actual projection](cvr02-audit/projection/dom-audit.json.gz); [facet example](cvr02-audit/screenshots/generic-facet-unknown.png). | If broader factual coverage is desired, separately specify and approve additional source research and denominators; no UI fix implied. |
| CVR-G02 | High | Evidence depth: 504 researched leaf dispositions include 420 partial and 17 checked no qualifying; 388 targeted cells have no material path, while partial material may also show Unverified. Sparse domains: governance 4/42 material, reasoning 2/42, orchestration 3/42, system creation 4/42. Actual Unverified memberships 1,109 leaves + 21 facet (nonexclusive). [Baseline](capability-visibility-review-baseline.md); [actual badges](cvr02-audit/projection/dom-audit.json.gz). | Owner may prioritize separate research by domain/use case rather than treating absence as capability failure. |
| CVR-G03 | Medium | Agent coverage: Instinct and Fo each have 49 partial dispositions and zero material records, all emerging category dispositions partial. Actual emerging Memory screen preserves named agents and Unverified; no blanket category claim. [Screenshot](cvr02-audit/screenshots/emerging-memory.png), [baseline](capability-visibility-review-baseline.md). | Separate approved source identity/scope research if strategically useful; do not fill quotas or infer unsupported. |
| CVR-G04 | Medium | Evidence modes: actual corpus contains no custom-build-required or negative/unsupported assertions; both overlay filters return no agent cells with 13 headings intact. Cannot conclude these mechanisms are absent from the market. No vendor/runtime tests and no production behavior guarantee; 42 preview and 19 unknown lifecycle records across three axes. [Actual DOM](cvr02-audit/projection/dom-audit.json.gz), [baseline](capability-visibility-review-baseline.md). | If negative/custom-build details are needed, define new authoritative evidence criteria without manufacturing claims. No presentation defect. |
| CVR-G05 | Medium | Source coverage: five of 51 catalog source IDs not checked within bounded Phase 3 corpus; 160 partial check entries. All existing scoped material granular URLs/locators validated against accepted local evidence with zero discrepancies; no live retrieval. [Baseline provenance](capability-visibility-review-baseline.md), [actual details](cvr02-audit/drilldown/drilldown-results.json.gz). | Distinguish source curation/refresh from UI review; existing Monday audit operational gates independent. Additional research requires separate approval. |
| CVR-P00 | None | Presentation/selector defect class: no confirmed discrepancy in audited actual scope. [Summary](cvr02-audit/summary.json), [exact record checks](cvr02-audit/drilldown/drilldown-results.json.gz). | No correction requested for CVR-05. Owner can close after walkthrough or identify specific UI issue with reproducible evidence. |
| CVR-N00 | None | Explicitly unsupported class: zero authoritative negatives in accepted corpus. Actual empty overlay is expected; not a defect or claim that agents lack capabilities. | No action. |

## Reproduce / verify exact evidence

The independent projection lane built an independent expected matrix directly from scoped raw records/coverage (no generic-mode transfer from controls); compared with application selectors, then DOM. The drilldown lane independently compared raw accepted fields to rendered detail. To reproduce, use an isolated scratch folder, check out exact audited commit (not this docs branch), install locked Node dependencies, build, start loopback server. Both harnesses expect a local trusted Chromium at `/tmp/chromium` and Python Playwright. Original harness sources are in [projection](cvr02-audit/projection/) and [drilldown](cvr02-audit/drilldown/); no remote application requests. Run in separate scratch folders with `repo/` checkout (or use CVR_REPO for drilldown); copy harness files from this evidence PR to each scratch folder. Example:

```sh
# Projection scratch current directory, repo/ checked out at audited SHA:
(cd repo && npm ci && npm run build)
python -m http.server 4389 --bind 127.0.0.1 --directory repo/dist &
SERVER=$!
node expected.mjs
python audit.py
python reset.py
kill "$SERVER"
# Drilldown scratch current directory, repo/ checked out at audited SHA:
(cd repo && npm ci && npm run build)
python -m http.server 4281 --bind 127.0.0.1 --directory repo/dist &
SERVER=$!
python verify-drilldowns.py
kill "$SERVER"
```

Verify evidence files after checkout:

```sh
cd docs/engineering/phase3-capability-atlas/cvr02-audit
sha256sum -c SHA256SUMS
gzip -dc projection/expected.json.gz > /tmp/cvr-expected.json
gzip -dc projection/dom-audit.json.gz > /tmp/cvr-dom-audit.json
gzip -dc drilldown/drilldown-results.json.gz > /tmp/cvr-drilldown.json
```

Compact [plain JSON summary](cvr02-audit/summary.json) supplies exact counts, scenario results, and SHA-256/size per file. Gzip files retain full original machine-readable raw expected cells, actual DOM result arrays and detail assertions. No private data or raw external web pages. End at Checkpoint B; no new research, fixes or deployment without explicit owner decision.
