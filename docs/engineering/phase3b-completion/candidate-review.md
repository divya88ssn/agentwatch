# Independent integrated candidate review

December 31, 2026 Eastern. Baseline main 15909636d4f954f647f4c9d6f75ed5474c0fdfc7; owner authorized implementation and reviewed merge with no further approval or intermediate messages and will provide actual UX feedback subsequently. No owner UX acceptance claimed for the two features.

- [Competitive Intelligence independent exact lane review](../phase3b-competitive-intelligence/independent-review.md): PASS, 8 focused tests, 216 outcome/cohort comparisons, all 1,176 cells, 1,008 exact scoped record checks and 1,010 source-link checks; reuse the 24 previously independently reviewed Landscape findings. No new source research.
- [Technology Evolution exact lane review](../phase3b-technology-evolution/independent-review.md) and [31-milestone semantic review](../phase3b-technology-evolution/semantic-review.md): PASS, 10 focused tests, 1,181 filter configurations and 29 adversarial negative validations. All milestone wording qualified against exact historical records. No inference of launch date or historical granular capability availability from current docs.
- Initial integrated full CI at `1ce714ec4ae692290129a548902c06773c96bec8`: **254/254 tests**, 0 failed and 0 skipped, existing validators, two new app-safe validators, build and three explicit strict feature validators all passed. Browser discovered coverage-table overflow while expanding Evolution evidence at narrow widths; release blocked until corrected. Independent reviewer reproduced CSS cause. Corrected two feature-specific stylesheets only: Evolution grid tracks/table scroll containment and scoped action controls; Competitive reference counts no longer wrap below disclosure border. Corrected code/data tree `c0853af84059fb76524a35690dc982d8c614b1ad` at `5ac64afff23ec2dbea788f89285905ee4c6b637d` (unchanged JS/semantic source; Vite output filenames can change when CSS changes).
- [Corrected actual Chromium results](qa/browser-results.json): **21/21** checks, no errors or external requests, desktop/tablet/mobile at 320/375/768/1024/1440, all 56 competitive leaf count checks, named product and category selection/reset, exact outcome evidence links, chronological Hermes journey, release date/kind/status filters, coverage across all 21, exact release route, browser back and keyboard. Existing 18-link left sidebar reference matches at all five widths. No overflow after corrections. Screenshot hashes tie observed UI to tested assets; production code/data, prior authority/schedule/ledger bytes preserved. [Scope results](qa/scope-results.json).
- Full CI and explicit strict validators will be rerun on final publication candidate (including review docs and tracking updates); exact-head remote equivalence checked before merger. No main publication certified by this candidate review. Actual accepted main CI and task closure must follow authorized merge.

No Stage 4 work, collection or schedule changes, external database or model runtime. The new UI answers two user questions via the existing documentary record; it does not measure adoption or market share. Current cross-product breadth is not a longitudinal guarantee of becoming standard; historic analysis is incomplete and is kept separate from current granular evidence.

## Reproduce the bounded historical snapshot browser audit

Build the candidate and use a local installed Chromium + Python Playwright. This fixture is specific to the reviewed baseline, not an assertion that future source-refresh counts must stay frozen:

```sh
python scripts/phase3b-integrated-browser-qa.py --repo . --chromium /path/to/chromium --fixture docs/engineering/phase3b-completion/qa/phase3b-browser-fixture.json --output /tmp/phase3b-browser
python scripts/phase3b-integrated-scope-qa.py --repo . --fixture docs/engineering/phase3b-completion/qa/phase3b-browser-fixture.json --output /tmp/phase3b-scope.json
```
