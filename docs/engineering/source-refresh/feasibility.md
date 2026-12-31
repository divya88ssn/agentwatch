# Source feasibility and metadata pilots — 2026-12-30

Base: `f30c962b7fd9c537a827cfeda0f364c32b38b3f2`. This is an automation feasibility check, **not** a weekly audit, market intelligence update, or accepted refresh. `feasibility.json` records each registered source exactly once, including the public snapshot title and line count returned by web research. No raw web content is committed. The 51 URLs gave public readable snapshots; this does not establish unrestricted programmatic access or prove the complete scope of any source.

| Surface | Sources | Treatment |
|---|---:|---|
| Existing GitHub API collector | 6 | Existing, not changed here |
| Verified official RSS discovery | 1 | Claude's broad changelog. Manual Duet attribution and status review. |
| Verified server-rendered heading anchors | 1 | Poke release notes, manually reviewed status and underlying release text. |
| Public listings; automation unknown | 10 | Human research until direct markup/permissions/feed investigation |
| Public articles/help/repo pages; automation unknown | 33 | Human research until direct markup/permissions/feed investigation |

Existing catalog inventory remains 6 GitHub / 45 research. **8/51 sources, 8/21 agents** have collector or partial metadata pilot code; **2/45 research sources** have metadata pilots, not full release/capability automation. 43 sources still have unknown additional automation potential. None of the new pilots is an authorized recurring production collector. All sources remain subject to manual interpretation of capabilities. No source has been classified as gated or permanently unautomatable based merely on a web snapshot.

| Agent | Existing collector | Partial new pilot | Unknown future automation sources |
|---|---:|---:|---:|
| ChatGPT dots | 0 | 0 | 3 |
| Claude Duet | 0 | 1 | 2 |
| Muse | 0 | 0 | 5 |
| Gemini Spark | 0 | 0 | 5 |
| Grok Bot | 0 | 0 | 1 |
| Personal Computer | 0 | 0 | 2 |
| Manus Cue | 0 | 0 | 3 |
| Siri AI | 0 | 0 | 2 |
| OpenClaw | 1 | 0 | 1 |
| Hermes Agent | 1 | 0 | 1 |
| Nod | 1 | 0 | 2 |
| Khoj | 1 | 0 | 1 |
| Open Interpreter | 1 | 0 | 1 |
| NanoClaw | 1 | 0 | 2 |
| Instinct | 0 | 0 | 2 |
| Poke | 0 | 1 | 0 |
| Alien Agent | 0 | 0 | 1 |
| Fo | 0 | 0 | 3 |
| Town | 0 | 0 | 2 |
| Lindy | 0 | 0 | 1 |
| Tomo | 0 | 0 | 3 |

## Live metadata pilot evidence

- [Official Claude changelog](https://claude.com/changelog?product=claude-duet) advertises an [RSS feed](https://claude.com/changelog/rss.xml). Direct GET returned HTTP 200 and application/rss+xml; [robots.txt](https://claude.com/robots.txt) allowed /. The feed is marked noindex,nofollow; only candidate metadata is fetched, not auto-indexed or automatically followed. It contains multiple product lines and does not provide a reliable product or launch-status field. The Duet-specific changelog and an item for model/effort selection were readable, and the feed includes that same canonical item URL and timestamp. Do not ingest all feed items as Duet releases.
- [Poke notes](https://poke.com/docs/release-notes) direct GET returned HTML containing dated h2 followed by h3 heading anchors. robots.txt returned 404; no disallow rule observed, access terms/recurring eligibility not established. Compare headings to visible official page and verify actual content individually. The adapter's two manual live executions are only a pilot.
- `node scripts/source-adapter-cli.mjs duet-changelog`: 50 discovery records, no malformed items on second manual run at 2026-12-30T19:52:23.221Z; zero change versus first run.
- `node scripts/source-adapter-cli.mjs poke-notes`: 12 discovery records, no malformed items on second manual run at 2026-12-30T19:52:25.463Z; zero change versus first run.
- Both retrievals deliberately return **partial**. Live sample size is limited to feed's returned window and page heading structure. No status asserted, no full-history proof, no inferred capabilities.

## Local commands and boundary

```sh
node scripts/source-adapter-cli.mjs duet-changelog
node scripts/source-adapter-cli.mjs poke-notes
node --test tests/source-adapters.test.mjs
```

Only explicit fixed pilot URLs may be requested; no redirects, credentials, automatic traversal, unbounded body, or rate-limit workaround. Transient 502/503/504 without Retry-After triggers one bounded retry; 429, permission failures, layout drift, malformed/conflicting records remain partial/failed. Evidence is kept under ignored .evidence/; candidate differences use exact source-scoped identity and metadata fingerprints. No failed-fetch deletion, no material-change designation solely from metadata, no accepted file writes.

The extraction scaffold in `scripts/source-drafts.mjs` generates abstaining drafts and validates source linkage/evidence fingerprint, exact available source date/status, taxonomy ID, supporting text, pending review, and no workflow-execution claim. This does not assess entailment, classify actual source bodies, or produce publishable intelligence. Fixture negative cases are synthetic and not a reviewed gold set; the reviewed, source-stratified evaluation and thresholds remain pending.

## Follow-up

A1 still needs direct eligibility assessment of 43 unknown research sources. A2 has actual narrowly scoped metadata pilots; body capture, status/attribution, broader parsing and independent approval remain. A3 has metadata compare and history retention; material-body fingerprints and verified status correction history remain. A4 expansion awaits approved eligible sources. A5/S7 first scheduled Monday run Jan 4, second Jan 11, 2027; do not add a schedule. A6/A7 actual body-based extraction and evaluated independent gold corpus are incomplete. A8/S6 owner publication gate remains unchanged. See task-status.json for criterion-level state. No automatic use of pilots in weekly refresh until explicitly reviewed and integrated.

## Cycle 2 update — December 30, 2026

The original counts above are preserved as cycle-one baseline. See [cycle 2 findings](cycle2-findings.md) and updated [source-level feasibility](feasibility.json) for 45 direct access checks, five total scoped body pilots and source-specific manual/unknown fallback. Current bounded collection code covers 11/51 source IDs and 11/21 agents; 5/45 research sources have scoped body pilots. This is not a full refresh or autonomous extraction.

## Cycle 3 scoped auxiliary verification — December 30, 2026

See [cycle 3 adapter findings](cycle3-adapter-findings.md) and [machine-readable evidence](cycle3-auxiliary-evidence.json). Actual bounded Grok RSS/HTML equivalence now succeeds (12/12 checked HTML date/anchor/title rows, 69 valid RSS items). Wajo, Tomo and Meta broad feeds have exact metadata equivalence to six existing registered article IDs; five include bounded paragraph fingerprints. All four live discovery pilots repeated without scoped fingerprint differences, under rechecked applicable robots rules; no automatic traversal or recurring adoption. The candidate development collector-or-pilot coverage is **17/51 source IDs and 14/21 agents**, 11/45 research IDs (ten with scoped body/paragraph fingerprints and one metadata-only). Existing registered GitHub collector count remains six. 34 research source IDs retain source-specific manual/unknown fallback; all research source facts remain analyst reviewed. No canonical source additions or accepted release/capability writes.
