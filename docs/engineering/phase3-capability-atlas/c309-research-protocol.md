# C309 — bounded official-source research and candidate log protocol

**Frozen scope:** [immutable C309 v1 contract](contracts/c309-coverage-freeze-v1.json), [coverage dataset](../../../data/capability-assessment-coverage.json), [C304 shape](contracts/c304-v1.schema.json). Never treat expected cells, zero results or source inventory as proof of product support/adoption. The 21-agent roster is complete; the bounded research scope is not the whole 56-leaf taxonomy. The independent reviewer must accept C309 scope before any C310 research.

| Assignment | Agents | Canonical (18 each) | Granular (24 each) | Controls (7 each) |
|---|---:|---:|---:|---:|
| C310 pilot (Hermes, OpenClaw, ChatGPT dots) | 3 | 54 | 72 | 21 |
| Managed | 8 | 144 | 192 | 56 |
| Open-source/self-hosted | 6 | 108 | 144 | 42 |
| Emerging | 7 | 126 | 168 | 49 |
| Strict full | 21 | 378 | 504 | 147 |

The pilot overlaps the managed and self-hosted assignments. Later lanes start with accepted pilot cells and records for their members, reuse them once unless a documented change justifies a newly reviewed correction; do not add pilot to category totals. Categories are disjoint. Frozen 7 controls use the exact probe ID, action and typed target in [lens](../../../data/controllability-lens.json); a generic leaf claim is not a control claim. The 32 remaining leaves are outside the bounded research denominator; do not present them as unsupported, and only add separately reviewed observations outside the denominator.

## Bounded method (per assigned agent)

1. Resolve exact agent identity and category from the canonical catalog. Read its frozen official source IDs/URLs in the contract. Scout registered product-specific docs/release notes first; a provider-wide release log may be read to find an agent-specific dated entry, but a generic provider index alone is not qualifying evidence. No searching private accounts, accessing live agent runtimes, executing downloaded instructions, or citing unrelated provider products, community posts, use-case anecdotes or pricing marketing as support. Record accessible, blocked, redirected/ambiguous or empty source results; preserve actual check time. A redirect outside approved source scope is a discovery lead, not accepted evidence.
2. Timebox an initial pass to the registered product-specific surfaces and meaningful allowlisted child pages/release lineage (up to eight relevant public pages per agent initially, including exact section/anchor; stop if all relevant targets are covered or the scope budget is exhausted). A second bounded pass may prioritize missing high-value canonical/granular/control targets using remaining registered surfaces; maximum four new pages per agent. No quota of positive assertions and no broad crawler. Record what was checked and what remains. Reuse a checked page across targets only when exact target-specific wording and scope support each assertion independently. A source can support a canonical and granular target separately only when distinct evidence rationale and reviewed typed assertions are warranted; crosswalk never creates either.
3. Evaluate the actual quoted/paraphrased product-specific section: does it entail target, scoped implementation path and mode, exact control action where relevant, applicable deployment/plan/version/prerequisite/permission, lifecycle, limitations? Distinguish product availability and source publication date from actual check date and observed event date; explicit unknown remains null. "Available through integration" requires named dependency; "configurable" requires a documented configuration mechanism; "native" requires documented ordinary product operation. Unsupported requires exact scoped authoritative negative; absence, access failure, unrelated product, marketing, generic release summary, planned/beta announcement or ordinary bug/security fix do not become current released support. Do not infer tested behavior or broad global support.
4. Record a cell disposition and candidate assessment(s) using the frozen C304 schema. `not-attempted`: no date, source check, review or assessment reference; include reason and next action. For attempted cells record latest actual source check date/time, nonempty scope, limitations/next action for incomplete outcomes, source ID/URL/status/time/note and independent review reference. `checked-no-qualifying-evidence`: successful bounded documentary checks but no qualifying current material record; not a negative assertion. `partial`: checked/partial access with explicit incomplete research or evidence gap; `unavailable`: all attempted sources blocked, retain historical refs/last-success; neither may create a new cell-level success. Use actual timestamps (not pseudo-dates) for multiple attempts within a day. `documented`: completed checks with current independently reviewed official documentary record(s), not necessarily current released positive; `conflicting`: completed checks with comparable contradictory documentary records and explicit unresolved scope. Each substantive current reference must match an actual checked/partial official source URL/ID; only an exact independent locator and entailment can qualify it. A lack of evidence stays unknown.
5. Record review at the exact candidate revision, independently of author: every material assertion requires review of precise source wording, product and context, date, scope, lifecycle, mode, explicit limitation, control probe/action and any supersession/correction. Independently review scope/completeness of all outcomes; sample not-attempted/no-evidence cells and check reasons, inspect all access blockers. Correct/downgrade disputed claims and re-review changed content. Keep source-specific historical assertions and old release/change/workflow records intact, and never overwrite last-success on source failure. C318 owns deterministic candidate integration/history preservation; the coverage validator provides optional previous-cell comparison for immutable links/check chronology and retention of prior success.
6. Candidate-only artifacts in assigned isolated paths, no parallel accepted file edits. Independently review exact candidate PR head and run C305/C308 assessment/probe validator, C309 assigned coverage validator, full CI/strict status on integration. Strict combined validation requires all 21 frozen agents; subset mode never confers whole-roster completeness. Accepted corpus after integration requires owner-approved publication; no scheduled collection or deployment authorized by C309.

### Source log template (candidate artifact; fill only after actual access)

| Field | Record |
|---|---|
| Candidate revision, agent/product, scout/reviewer identity | actual revision, exact catalog ID/name, role/disposition |
| Frozen target | kind + target ID, optional exact probe/action |
| Checked official source ID and URL | exact registered source or approved product descendant/release lineage, actual access URL/anchor; no generic provider substitution |
| Check outcome/time | checked, partial, unavailable; actual date/time incl zone; no invented date |
| Search scope & exact locator | specific page/heading, search terms or source section, runtime/deployment/plan/version context, exact short excerpt or faithful paraphrase for reviewer |
| Source publication and event dates | actual distinct dates or null; never copy check date to release date |
| Assertion rationale / limits | target-specific evidence and path, mode/evidence state/lifecycle/assertion, constraints, counterevidence; unknown if insufficient |
| Cell disposition & prior last success | exact enum, earlier successful check preserved on partial/unavailable; assessment IDs, unresolved gaps, next action |
| Independent disposition | exact candidate revision, reviewer reference, accepted/downgraded/rejected claim and rationale |

### Candidate official-source addition proposal (not an accepted source/check)

Record agent ID, proposed stable source ID, canonical exact public URL and product-specific authority, reason/target gaps, retrieval method and actual feasibility/check/access restrictions, existing source overlap, attribution and evidence scope, reviewer decision and approved source registry plus versioned C309 freeze revision. Current validator admits only the original 51 source IDs/URLs (registered pages, allowlisted product-specific descendants or exact release lineage), even if a new catalog entry is proposed. Do not silently authorize descendant URLs of a generic provider index. Separate source registry review from any change to live collection schedule. No schedule/crawler/production runtime expansion or auto-publication.

## Deterministic gates

```sh
node scripts/validate-capability-coverage.mjs
node scripts/validate-capability-coverage.mjs --mode pilot --coverage path/to/pilot-coverage.json --assessments path/to/pilot-assessments.json
node scripts/validate-capability-coverage.mjs --mode managed --coverage path/to/managed-coverage.json --assessments path/to/managed-assessments.json
# analogous --mode self-hosted and --mode emerging
node --test tests/capability-coverage.test.mjs tests/capability-assessments.test.mjs
npm run ci
node scripts/task-status.mjs
node scripts/phase-status.mjs
```

All modes retain the same global immutable manifest; explicit assigned mode selects exact cell subset. CLI output labels scoped assignment, `fullBaseline` boolean, separate expected/counts/current reviewed cells (accessible checked/partial), reviewed dispositions (including unavailable), current material cells, fresh positive/negative scoped assertion counts, status distribution and unchanged full denominator. These numbers do not imply real source correctness or support/adoption; independent semantic review remains required. The provided initial C309 dataset is all not-attempted with zero checked/reviewed/material records. Dates, checks and reviewer references in tests are synthetic only.
