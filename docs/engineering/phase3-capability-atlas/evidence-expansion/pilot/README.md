# CEE-03/04 — 27-cell pilot candidate (E3 review, not published)

December 31, 2026. Owner E2 instruction at 16:05 ET authorized only the three pilot agents and frozen source identities. [Foundation merge and actual CI](https://github.com/divya88ssn/agentwatch/pull/67#issuecomment-8265451046) is main `c24b3b6918eedd4a9ddc096fa98c7dcd6f1d3b31`, tree `f8e048cbf4f7c2ec8681f59b9d34d61a368178dd`. This branch packages **candidate-only** research, not accepted Atlas data, new registry sources, a runtime test or scheduled operation. E3 owner approval is required for promotion; later waves require their own start gates.

## Results

| Agent | Assigned | Attempted | Accessed | Independently source-reviewed | Documented | New material cells | New paths | No qualifying | Partial | Access blocked |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Dots | 9 | 9 | 9 | 9 | 2 | 2 | 3 | 7 | 0 | 0 |
| Hermes | 9 | 9 | 9 | 9 | 9 | 6 | 8 | 0 | 0 | 0 |
| Poke | 9 | 9 | 9 | 9 | 0 | 0 | 0 | 0 | 9 | 0 |
| Total | 27 | 27 | 27 | 27 | 11 | 8 | 11 | 7 | 9 | 0 |

Three previously material Hermes paths rechecked unchanged. Eight new cells and eleven distinct scoped paths: eight Native and three Configurable, all documentary conditional scope; no negative or unsupported assertion. Successful access is not proof of feature coverage. Sixteen cells remain unverified or partial. No unsupported inference. If accepted, 15 new leaf coverage entries would yield 519/1,176 targeted/reviewed granular cells and 124 material cells (116 before); 11 formerly unverified memberships become documented; original 317 baseline records remain byte-identical and composition adds 11 records. The accepted overlay and trusted publication receipts remain empty; accepted expansion progress remains zero.

| Leaf | Dots | Hermes | Poke |
|---|---|---|---|
| Agent delegation | Checked, no qualifying | Native unchanged | Partial |
| Approval gates | Native + Configurable | Native + Configurable | Partial |
| Schedule execution | Native | Native | Partial |
| Short-term memory | Checked, no qualifying | Native | Partial |
| Source citations | Checked, no qualifying | Native bundled skill | Partial |
| Task planning | Checked, no qualifying | Native unchanged | Partial |
| Task resumption | Checked, no qualifying | Native manual child + Configurable opt-in automatic child recovery | Partial |
| Terminal execution | Checked, no qualifying | Native local command shell | Partial |
| Trace access | Checked, no qualifying | Native unchanged | Partial |

## Source checks, independent review and scope

Actual original-source reread, not transformed release summaries. Source processing from about 21:07 to 21:11 UTC (~4 minutes parallel wall time, not a claimed labor or token total); final packets contain 50 cell-source check entries across 13 distinct exact URLs, not 50 independent network requests; independent reviewers separately reread actual documents. Review caught a Dots announcement date omission, plus Hermes missed grounded citation, child task recovery, and configured tool approval mechanisms. Authors corrected/re-read and revalidated; reviewers independently passed exact revised hashes. All dates are source or check dates as noted; no invented feature release dates. Source limitations: Dots's registered three pages establish scheduling and approval but not terminal shell; the workspace management Help lead remains **unregistered and was not accessed or used for the pilot**. Poke's sole registered release notes cover major updates; more product-specific official guidance may be needed. Separately review and explicitly authorize new source identities before retrieval/use in CEE. No existing source scope or cadence changed.

- [Dots findings](dots-findings.md) / [independent review](reviews/cee03-pilot-dots-independent-review.md) — canonical packet fingerprint `4ce984c741f25fd582586b1616759c280fe4360185280fe7858630035756bb0a`.
- [Hermes findings](hermes-findings.md) / [independent review](reviews/cee03-pilot-hermes-independent-review.md) — canonical packet fingerprint `87828e9094213b372536175f885162b751a95fc4480c2d5b0746327d73ab89de`.
- [Poke findings](poke-findings.md) / [independent review](reviews/cee03-pilot-poke-independent-review.md) — canonical packet fingerprint `5e0ac4cca6cbae50dd44037dd8ea4fce5fa5104fe16f205a081f183cb92ba7b1`.

Machine adjudications bind the exact packet hash and independently reviewed timestamp. Combined exact tree review belongs to the PR conversation (outside the hashed payload); no fictitious reviewedHead/tree or owner publication receipts. Candidate files are separate from the accepted consumer import. No direct writes to canonical records; no production source refresh changes.

## Verification

Each packet passed read-only CEE candidate validation in frozen lane order. [Composition and actual isolated candidate preview](qa/preview-summary.json) fingerprints the proposed composed data (`bbd85303e2f4ef918dc1ab54213bcffcc306257a4def9f9d06cc7c1f398f0e4d`), checks immutable baseline and exact assigned keys. The preview modifies only a throwaway local copy's import and adds an explicit yellow **candidate not accepted** banner; it is not deployed, is not an accepted-overlay verifier and never writes trusted receipts. Candidate raw expectations derived from the reviewed packet plus pre-existing independently audited baseline. [Actual browser results](qa/browser-summary.json): 200 configurations, 10,920 exact membership observations, 127/127 record drilldowns / 3,556 exact field checks, 27/27 pilot disposition routes, and all six legacy walkthroughs passed. Zero page errors, external requests or discrepancies.

Representative candidate screenshots: [Dots gates](qa/dots-approval-gates.png), [Dots terminal remains unknown](qa/dots-terminal-execution.png), [Hermes resumption modes](qa/hermes-task-resumption.png), [Hermes native terminal](qa/hermes-terminal-execution.png), [Poke scheduling partial](qa/poke-schedule-execution.png). QA scripts are provided for reproducibility in a separate disposable archive: copy `qa/prepare-preview.mjs` and `qa/verify-preview.py` to its root, install pinned dependencies, run `node prepare-preview.mjs <absolute managed packet> <absolute self-hosted packet> <absolute emerging packet>`, `npm run build`, `python verify-preview.py` with local Chromium/Playwright. The scripts intentionally change the disposable app import, never use them on main/production. Original browser report payloads are compressed. CI and exact combined candidate review recorded in PR. The next gate is E3 publication review only; no authority to start remaining 425 depth, 366 high breadth or 291 remaining breadth keys.
