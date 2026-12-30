# Cycle 2 source-refresh findings — 2026-12-30

Engineering baseline: `ed9678bdc51206689687b41395381ce27b919db5`. One-time development/research run, **not** a scheduled audit, product release, or publication. Canonical catalog remains 51 sources / 21 agents (6 GitHub / 45 research). All new evidence is candidate-only.

## Direct access and programmatic scope

[45-source direct access ledger](direct-access-2026-12-30.json) records actual UTC timestamps, exact registered URL, robots observation, HTTP result and observed feed links, with no raw content. 25 returned 200, 2 returned HTTP 403 (Perplexity; no bypass), 8 connection/timeout, 10 no request because robots rules/retrieval were unavailable or uncertain. The basic robots check is only a feasibility observation, not legal permission or a full policy parser. Direct failure is not evidence a public page disappeared; prior accepted data remains. [Feasibility registry](feasibility.json) lists one source-specific next action and fallback per research source. The separate earlier web snapshots showed every canonical source, but not programmatic completeness.

| Source | Actual bounded body evidence | Outcome |
|---|---:|---|
| `duet-changelog` | 1 explicitly Duet-tagged, manually selected linked item | Two live body checks same; broad RSS remains discovery only. Filtered index request timed out; item date/product tag and plan lead verified. |
| `poke-notes` | 12 dated anchors with paragraph bodies | Two live body checks same. robots returned 404 in both feasibility audits; not explicit recurring permission. |
| `grok-bot-changelog` | 12 dated HTML article bodies | First parser layout mismatch, one transient timeout, corrected first and repeat succeeded; zero body differences on repeat. |
| `town-updates` | 375 dated HTML entry descriptions (1 invalid/skipped) | Repeat zero normalized body/metadata differences. Not all page content or history. |
| `lindy-notes` | 32 dated HTML entry bodies | Repeat zero normalized body/metadata differences. |
| Existing GitHub collector | 4 retrieved Hermes/OpenClaw bodies (2 stable, 2 prerelease); 2 NanoClaw selections failed | Read exact release API metadata/body for selected records; NanoClaw failed identity check, not repaired or invented. |

Current collector or scoped body-pilot code covers **11/51 sources (21.6%)**, **11/21 agents (52.4%)**, including **5/45 research sources (11.1%)**. These are bounded evidence surfaces, **not automatic capability intelligence**. 40/45 other research sources retain manual fallback or unknown eligibility; all sources require analyst status, release/capability interpretation, and independent review. Pilot body retrieval is not yet wired into the weekly source job and does not change cadence. Unknown eligibility does not imply impossible automation.

The following are **auxiliary proposals**, not canonical source additions:

| Existing source ID(s) | Verified official retrieval surface | Facts and restrictions |
|---|---|---|
| `grok-bot-changelog` | [Grok Bot RSS](https://grok.com/product/bot/changelog/rss.xml) | Official HTML alternate link, direct GET returned application/rss+xml, 447897 bytes. Node live RSS equivalence check returned an invalid response and was not retried around restriction. Fixture comparator validates date/anchor/title; live equivalence incomplete. Existing HTML pilot remains. |
| `fo-wajo-blog`, `fo-wajo-trust` | [Wajo Fieldnotes RSS](https://wajo.ai/blog/rss.xml) | Official alternate link and direct GET text/xml. Broad blog, not solely Fo releases; linked article category and status require human review. Dedupe one auxiliary feed, no new canonical sources. |
| `tomo-announce`, `tomo-link`, `tomo-dachi` | [Tomo Blog RSS](https://www.tomo.ai/blog/rss.xml) | Official alternate link/direct GET application/rss+xml. Publisher-wide articles, company news, research; canonical blog links may omit www. Review exact original source/date/status; no duplicate source or release identity. |
| `muse-network`, `muse-launch`, `muse-eu` | [Meta Newsroom RSS](https://about.fb.com/feed/) | Advertised broad news feed, not tested direct feed, no Muse-specific release eligibility claim. Ignore comments feeds as product release evidence. |

Before adopting a new auxiliary discovery source, validate robots/rate/access, canonical identity, published dates, repeat evidence and relevant product attribution; explicitly review source registry scope with owner. Never associate generic vendor news/feed entries with an agent solely from provider match.

## Body evidence and candidate workflow

Run from an exact accepted main checkout. Only fixed public pilot URLs, no arbitrary redirects/credentials/traversal. Every body retrieval is partial and status defaults to unknown. The bounded candidate record stores exact URL, scoped identity/date, attempted and successful UTC, normalized body fingerprint and metadata fingerprint, distinction between body change, metadata change and no verified change. History of changed content stays in ignored local evidence; preserve old records on failed or bounded retrieval; no deletion inferred. CLI writes atomically and stops on evidence history cap. No accepted dataset write.

```sh
node scripts/source-body-cli.mjs grok-bot-changelog town-updates lindy-notes poke-notes duet-changelog
node scripts/collect-intelligence.mjs --agents hermes,openclaw,nanoclaw --limit 2 --include-prerelease true
node scripts/source-extraction-cli.mjs
node scripts/source-holdout-cli.mjs
node scripts/source-analyst-cli.mjs
node --test tests/source-body-pilots.test.mjs
```

The holdout CLI is expected to exit nonzero for this baseline; do not suppress the quality failure in a publication gate. Independent code review is separate from evaluating semantics. All raw fetched bodies and drafts remain ignored `.evidence/`. Public repo evidence contains concise original paraphrases, identifiers, hashes and metrics only.

## Independent calibration, frozen holdout, manual analyst path

[Calibration sample](gold-sample.json) has 15 purposively selected actual records (four GitHub bodies and eleven website/RSS-discovered official item records) reviewed independently against exact sources. [Calibration results](calibration-results.json): date, status, kind and claim count 15/15, five abstentions, no unsupported positive claims; this is **in-sample rule development**, not a generalization metric. Product limitations, eligibility/approval conditions, beta/fix and misleading titles are expressly preserved.

Extractor was frozen at SHA256 `765273e74b21dd3531587742b2500de4013982c9c7c5f37deb5c8a02cb5518f4` before reviewer selected seven unseen website records. [Independent holdout labels](holdout-sample.json) include positive, ordinary-fix and release-note-cadence negative. [Holdout results](holdout-results.json): **7/7 dates, 6/7 status, 1/7 kind, 1/7 claim-count**, 7/7 abstained, six valid substantive facts omitted and 13 field discrepancies; zero unsupported positive claims. No tuning on this holdout. This demonstrates a poor coverage/recall baseline despite safe abstention. No classifier certification or autonomous publication. Structured-source holdout, verified vendor removal cases, broader independent source sampling and improved extraction followed by a fresh unseen test remain needed.

Proposed minimum review gates: **zero invented factual/capability claims, zero wrong product/date/status for published facts, zero unresolved material omission for records promoted as analyzed**. Incomplete records remain partial or abstain with documented reason. Independently review actual evidence scopes and explicit availability; measure per-field performance and omission denominator on a fresh, larger stratified set before deciding thresholds for autonomous extraction. No unapproved model provider or access.

[Analyst proposals](analyst-draft-proposals.json) demonstrate three separate real source facts and taxonomy hypotheses (Town MCP, Grok incoming Outlook mail routine trigger, Lindy Composio connector expansion). Exact record body and character-span hashes validate in the analyst CLI, taxonomy IDs checked, unknown rollout remains unknown; the hypotheses are outside accepted capability claims and require independent entailment review. This is the practical source-grounded analyst/Dot route while autonomous extraction fails.

## Separate historical candidate (owner gate)

[Mercury historical candidate](historical-candidate-mercury.json) is an omitted official November 11 Town release (not a new weekly release). Source explicitly documents the integration's prior beta restriction lifted. The reviewer approved that narrowly scoped interpretation in principle: broadened access is an improvement; direct external-connectors mapping does not mean introduction of the capability class, financial transaction execution or adoption. Exact-head independent review passed on draft data-only [PR #19](https://github.com/divya88ssn/agentwatch/pull/19) at `492dd9cfab73cf3889ed8f8b0159048c71c3b216` ([review](https://github.com/divya88ssn/agentwatch/pull/19#issuecomment-8233726377)); explicit owner publication approval still required. Proposal contains separate release and intelligence payload; `apply-evidence`, `apply-intelligence`, and `validate-intelligence` generated only ignored candidate data (744 releases, 104 analyses, 264 changes, 354 mappings, +1 each versus accepted baseline). No accepted data changed. If owner chooses publication, verify the already-prepared separate data-only PR against then-current accepted baseline, rerun integrated CI and independently review if the base changes, then serialized authorized merge and post-merge verification. Do not infer publication from this engineering PR.

## Operational dependencies

First scheduled audit January 4, second January 11, 2027. Neither occurred in this run; S7/A5 blocked on actual timed audit, complete source ledger, retry/PR idempotence and owner report. No additional scheduler or deployment. The 40 manual/unknown sources have explicit source-specific next step; use scoped manual official-source research for the weekly report. Semantic extraction must remain analyst-led until demonstrated coverage with independent gold evaluation. No production publication at this stage.

### Separate publication candidate prepared

[Historical Mercury data-only draft PR #19](https://github.com/divya88ssn/agentwatch/pull/19), main base `ed9678bdc51206689687b41395381ce27b919db5`, exact head `492dd9cfab73cf3889ed8f8b0159048c71c3b216`, changes only releases/changes/mappings (37 inserted lines, 2 replaced coverage note lines). Clean exact-head `npm ci`, `npm run ci`, strict task CLI all passed (57 tests, three validators, build), candidate counts 744/104/264/354. Reviewer independently confirmed the source claim in principle; final exact data diff review and owner publication decision pending. Revalidate when main moves; no unattended merge.

Reviewer hardening adds explicit nonempty source spans for factual analyst drafts and rejects even malformed failed body responses from injecting candidate items. Tests reject unsupported redirects, MIME, oversized body, rate limits (no retry), and pagination links (only fixed endpoint requested). Frozen extractor digest and independent holdout results unchanged.
