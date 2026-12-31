# C321 integrated graphical QA — dated December 31, 2026

**Author QA, pending independent exact-head review. Initial base blocked; see remediation gate below.** No C321 acceptance or product publication is asserted by this initial report. No production, accepted corpus, source registry or cadence changes.

## Initial exact candidate

Feature commit `43af6183af36a6ac1e9d9f84b9062f5dcc981480`; tree `0e465a943a046083eed82695f97955d895098a8c`. Clean initial checkout, npm ci (existing lockfile), full npm CI (all six validators, 187/187 tests, build), strict default task and phase text and JSON, combined candidate partition `--all` PASS. Chromium 158.0.8127.0 via Python Playwright; local production build served over loopback. Actual browser results: [initial report](browser-qa/initial-43af6183-results.json) with individual check assertions, mode counts and 25 screenshot hashes, **135/135 passed**, zero page or console errors, zero external network requests. 105 combinations (all 21 agents × 320, 375, 768, 1024, 1440 CSS pixels), 30 view scenarios (six per width). Actual DOM ordered 18 canonical IDs and six themes per profile; distinct qualified/unknown mode row counts matched full and visible table counts, six agents displayed overlapping membership at each width (30 combinations). Additional actual five-width domain/57-target comparison, control, continuity, route/focus and filter checks. Initial screenshots were local viewport captures at main anchors; final representative captures use tighter content anchors.

Owner continuity investigation: OpenClaw → Continuity & context → State recovery → scoped Deep Research path. Exact source [official v2026.11.10 release](https://docs.openclaw.ai/releases/2026.11.10); UI verified eligibility limitation and no runtime proof. Granular task resumption explicitly separate. Compare with Hermes partial CLI conversation resumption (not interrupted-task checkpoint) and Dots checked no qualifying evidence (not unsupported). Keyboard Enter, detail focus, back focus restoration, browser back/forward, comparison selections retained. This is documentary evidence of narrow eligible jobs, not a blanket platform capability or runtime guarantee.

### Synthetic conflict demonstration, not vendor evidence

[Initial isolated fixture results](browser-qa/initial-43af6183-synthetic-conflict-results.json), actual Chromium 320px 1/1 PASS. Built from an external scratch archive of the exact initial feature tree (never committed), appending a single opposing record cloned from `c310-openclaw-legacy-state-recovery` with identical path/scope but synthetic ID, negative assertion, unsupported mode and direct evidence status. Title, summary, evidence note, limitation and review reference conspicuously say SYNTHETIC or fixture only. No accepted material claims are modified; the deliberately contradictory input is browser-only test data, not validator-approved data. Actual UI placed it in the unverified row, not native/unsupported qualified groups; detail exposed conflict and no current released support. No synthetic data included in accepted corpus or candidate.

### Blocking initial age-policy finding

The underlying selector recognizes stale only if given explicit `asOf` + `maxAgeDays` (see selector tests); production profile, domain, comparison, controls and detail called it with scope only. A synthetic stale historical date alone cannot demonstrate age qualification in production UI. Initial smoke pass does not waive this missing graphical requirement. Coordinator assigned a separate display-only age-policy remediation (explicit snapshot, optional age thresholds, default no cutoff; no scheduler/automatic publication). Re-run all actual cases and isolated synthetic stale/conflict on the remediated independently verified feature tree. No UI/product changes in C321 lane.

## Verified remediation and final integrated base

Actual verified feature after the separately reviewed frontend fix: `f7ff8fb2e3633a4b09464e1f2193cb440c14f259`, tree `ec918e0bdb39f15b4175dc9c4c4dbe10131c590c`, [PR53 independent exact review](https://github.com/divya88ssn/agentwatch/pull/53#issuecomment-8258704752). Only scoped frontend/fixture test/remediation documentation differed from the initial base; all accepted data and scheduler bytes equal. Local clean install and full offline CI 191/191 tests, six validators and build, default strict task/phase text + JSON, C318 deterministic canonical rebuild check and combined partition check passed. No runtime proof or fresh source observation from browser QA.

The separate remediation permits optional 7/30/90-day display flags, default no age cutoff, fixed UTC snapshot captured at selection and retained across views. Actual accepted data was not edited to demonstrate age: Playwright fixed browser clock to 2027-04-10T12:00:00.000Z, selected 7/30/90 days, advanced the clock one day and verified the snapshot did not move. The age check covers OpenClaw profile and distributions, every selected-agent domain and facet, 21-agent canonical and granular comparisons, all seven control groups × 21 agents, exact path detail and back. Aged material remained unverified, not unsupported; no current qualified path groups, prior actual check and last-success/source retained. Reset path filters restored no cutoff and documentary groups. The clock is controlled QA input, not Dec31 source rechecking, current vendor availability or future observation. Detail also verifies that original research follow-up text is explicitly identified as recorded at check and that the independently reviewed disposition may already have completed the review step.

## Reproduction

From exact checked-out candidate use the repository lockfile and local production build. Python Playwright and a trusted local Chromium executable are required; no browser vendor APIs and no remote requests:
```sh
npm ci
npm run ci
node scripts/task-status.mjs
node scripts/task-status.mjs --json
node scripts/phase-status.mjs
node scripts/phase-status.mjs --json
node scripts/integrate-phase3-matrices.mjs check
node scripts/validate-phase3-partition.mjs --all
# Same execution environment / loopback server:
python -m http.server 4209 --bind 127.0.0.1 --directory dist &
SERVER=$!
python scripts/capability-atlas-browser-qa.py --url http://127.0.0.1:4209/ --chromium /tmp/chromium --screenshots /tmp/c321-final-v2-shots --results /tmp/c321-final-v2-results.json
kill "$SERVER"
```
Browser script supports `--width` for targeted diagnosis and `--age-only` for an actual aged detail screenshot. The broad run includes all age checks by default. A preliminary rerun reported one harness assertion failure at 375px: generic substring “Workflow” was case-sensitive while valid Workflow Explorer headings were uppercase/lowercase. Replaced brittle generic substring with exact actual heading “From capabilities to workflows”; no product fix or waiver. The final run repeats all widths using that corrected assertion.

To reproduce the separate **synthetic conflict** screenshot/check, use an external scratch directory (never modify the checkout or publish its data). Archive the tested candidate, append one conspicuously labeled opposing scoped record, build without treating the deliberately contradictory fixture as accepted corpus, and serve the fixture separately. Use the real checkout's script with `--conflict-fixture`, not the normal QA command:
```sh
FIXTURE=$(mktemp -d)
git archive f7ff8fb2e3633a4b09464e1f2193cb440c14f259 | tar -xf - -C "$FIXTURE"
python - "$FIXTURE" <<'PY'
import copy,json,pathlib,sys
p=pathlib.Path(sys.argv[1])/'data/capability-assessments.json'
j=json.loads(p.read_text())
r=copy.deepcopy(next(r for r in j['records'] if r['id']=='c310-openclaw-legacy-state-recovery'))
r.update(id='synthetic-qa-conflict-not-vendor-evidence',mode='unsupported',assertion='negative',evidenceState='documented-direct',
         pathTitle='SYNTHETIC QA CONFLICT — NOT VENDOR EVIDENCE',pathSummary='Synthetic opposing record for UI conflict QA only.',
         evidenceNote='Synthetic evidence fixture. Not a factual assertion.',limitations=['Fixture only; no vendor assertion'],
         reviewRef='SYNTHETIC test-only fixture, not independent vendor review')
j['records'].append(r)
p.write_text(json.dumps(j,indent=2)+'\n')
PY
(cd "$FIXTURE" && npm ci && npm run build)
python -m http.server 4207 --bind 127.0.0.1 --directory "$FIXTURE/dist" &
SERVER=$!
python scripts/capability-atlas-browser-qa.py --url http://127.0.0.1:4207/ --chromium /tmp/chromium --screenshots /tmp/c321-final-fixture-shots --results /tmp/c321-final-fixture-results.json --conflict-fixture
kill "$SERVER"
```
Actual run reused the exact lockfile-installed node_modules by symlink inside the disposable archive; the instructions above install independently. No synthetic fixture enters the production tree.

## Final actual results and requirement mapping

- [Final actual five-width report](browser-qa/final-f7ff8fb2-results.json): **140/140 PASS**, 105 agent profile routes and 35 additional scenario checks, no console/page errors, no external requests. All 105 unfiltered profile full/visible tables equal, 30 overlapping agent-width combinations, each row explicit mode or unknown; 25 anchored screenshot SHA-256 values. [Preliminary corrected harness report](browser-qa/preliminary-f7ff8fb2-harness-results.json) preserves the 139/140 result before the exact Workflow heading assertion correction; this is not the final gate.
- [Actual stale detail targeted result](browser-qa/final-f7ff8fb2-age-detail-results.json): 1/1 PASS, same exact accepted corpus and controlled UTC snapshot. [Final synthetic conflict result](browser-qa/final-f7ff8fb2-synthetic-conflict-results.json): **5/5 PASS**, all five widths; no false qualified native/unsupported or current support claim. Synthetic only; no runtime or vendor fact.
- Representative anchored screenshots committed with SHA-256 matching the respective JSON report: [320px profile](browser-qa/screenshots/320-profile.png), [768px domains](browser-qa/screenshots/768-domains.png), [1440px comparison](browser-qa/screenshots/1440-compare.png), [1440px controls](browser-qa/screenshots/1440-controls.png), [1440px state recovery detail](browser-qa/screenshots/1440-detail.png), [actual corpus clock-controlled stale detail](browser-qa/screenshots/1440-stale-detail.png), [explicitly synthetic conflict fixture](browser-qa/screenshots/320-SYNTHETIC-conflict.png). Other observed screenshots are indexed by hash in result JSON; raw bytes can be regenerated by the documented invocation, not claimed committed.

| C321 criterion | Actual evidence and boundary |
|---|---|
| c321-01 | Exact remediated base/tree above; 191/191 six validators/build, strict task and phase (text/JSON), C318 check and all-lane partition. Feature-base difference limited to independently reviewed age UI, tests and findings, accepted data/schedule unchanged; QA lane itself only script/evidence/scoped ledger. Prior task and product gate records unchanged. |
| c321-02 | Five-width actual graphical 140/140; 105 profiles × 18 ordered IDs under six groups, mode distinct row verification and overlap, filter/reset/switch, 12 domains/56 leaves + facet, 1 and 21 agents, canonical/granular comparison, all seven exact controls/action/target drilldown, stale/unknown synthetic conflict separately, keyboard and focus/back/browser history, exact OpenClaw source, safe invalid fallback, legacy release/use-case/workflow navigation and no page-wide overflow. Controlled future clock does not recheck sources. |
| c321-03 | Author QA evidence and explicit finding/retest; independent reviewer of exact QA head must verify requirements and source claim against C310/C318 accepted evidence and reproduce browser/CI. PR53 independent remediation review is not a substitute for C321 independent acceptance. |

Author-partial only. No change to source registry, canonical evidence or coverage, Monday audit, use-case sources, earlier task/requirement gates, C322, owner publication or runtime claims.

## Independent acceptance reconciliation

[Independent exact integrated QA PASS](https://github.com/divya88ssn/agentwatch/pull/54#issuecomment-8258888017) for author candidate `33b32c55ab47b7dfb693d7023dc62b479dae9d84`, tree `c43ed0d0d6a89bbca9dafdec94593954e45ab0a5`. Independent reviewer reproduced actual five-width **140/140**, supplemental actual stale-detail **1/1**, and isolated synthetic conflict **5/5** browser checks, verified exact evidence/requirements and screenshot hashes. Original author script, result JSON, and representative screenshot bytes unchanged, as are UI, source registry, accepted assessment and coverage files, prior task records, product gate ledger and scheduling. C321 alone is reconciled to implemented/passed, 3/3 criteria. Phase 3 task/criterion counts are 21/22 and 63/66, separate from product acceptance gates (0/6) and actual research dispositions. C322 awaits the owner's publication decision; no merge, deployment, vendor runtime claim or schedule change by this reconciliation.

### Reconciliation fixture hygiene

Full CI immediately after C321's independently reviewed acceptance initially returned 190/191: the pre-existing forged P3-01 pass negative test copied the *live* phase task ledger, and its assumed missing C321 prerequisite had now legitimately passed. Coordinator authorized the minimal test-only fixture correction: in that one negative case's isolated temporary root, reset synthetic C321 and its strictly dependent C322 to pending/not-started with no evidence. The forged P3-01 pass assertion remains unchanged and continues to require the same missing-prerequisite exception. No change to production status validation, product gates, accepted ledger (other than C321), graph, canonical evidence or current UI. This isolated test fixture also remains valid after a future real C322 acceptance. Full CI and strict task/phase/coverage/partition checks were rerun against the final reconciliation; fresh independent exact-head review must cover the test change and verify original QA bytes remain unchanged.

Future-publication fixture hardening: the two isolated status-test roots now explicitly set all six copied product Phase 3 requirements pending with empty evidence and a nonempty synthetic remaining explanation before fabricating P3-01 or toggling C318. Original missing-prerequisite, previous/after independent ratios, and corrupted-matrix assertions unchanged. Actual-targeted 8/8 and full CI 191/191 passed; strict text/JSON, C318 check and --all passed. In a separate disposable archive with synthetic C322 + all six product requirements set passed (fixture evidence explicitly not real publication), the same two test files passed 8/8 and synthetic phase-status accepted its internally coherent input. No changes to actual task or product gates, production code, app/data, browser evidence or screenshots. Fresh independent review required; no owner-publication credit.
