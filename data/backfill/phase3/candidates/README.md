# Candidate-only C319 refresh receipts

This directory accepts JSON proposal inputs; nothing here is automatically integrated, published, or scheduled. Choose the latest exact **accepted** snapshot commit independently (coordinator verified). Read any approved public source manually; no new source IDs, no private runtime tests. C320 is the bounded actual-source rehearsal, not this implementation.

```sh
node scripts/capability-assessment-candidates.mjs fingerprint --base <accepted-40-char-sha>
node scripts/capability-assessment-candidates.mjs validate --base <accepted-40-char-sha> --candidate data/backfill/phase3/candidates/<path>.json
```

Both commands are read-only and print to stdout. The trusted `--base` supplied by the coordinator selects exact Git-versioned accepted assessment, coverage, catalog and lineage inputs, rather than taking a base supplied by a candidate. Passing a different accepted snapshot rejects a stale candidate. The command cannot authenticate organizational acceptance of an arbitrary Git SHA supplied by an operator; verify the SHA against accepted integration first. Fingerprint covers the exact base identity, accepted records/cells and full canonical context hash. No automatic promotion command exists; path traversal, symlink escape, additional flags and self-approved observations are rejected.

Input exact fields:
- `schemaVersion: 1`, `baseCommit`, `baseFingerprint` from the first command.
- `inputKind`: `actual-source-check` (actual public source attempt; independent review still needed) or `reviewed-fixture` (offline/synthetic rehearsal only).
- `classification`: `new-observation`, `material-change`, `explicit-correction`, `explicit-removal`, `no-change`, `partial`, `failure`, or `needs-analyst`.
- `target`: exact agentId, targetKind, targetId, pathKey, scope (all C304 fields), plus paired controlProbeId and controlAction only for control targets.
- `sourceChecks`: actual registered sourceId, exact URL, status `checked|partial|unavailable`, checkedAt with UTC or offset time, and minimal paraphrased note of outcome; never raw vendor pages. Dates later than accepted cell check. No-change requires every active scoped evidence page checked.
- `searchScope`, `limitations` (array), `nextAction`: precise bounded explanation. Do not treat failed or limited access as unsupported.
- `observation`: null on nonmaterial receipt; otherwise an exact C304 assessment record (fresh unique ID, exact target/path/scope, matching checked source/locators, scoped documentary evidence, `reviewRef: "pending-independent-review:C319"`). A new path is separate. Material change, correction, or removal supersedes every active record in that precise path, preserves history and requires a genuine change; explicit removal is only authoritative withdrawn evidence, never absence. A merely planned change cannot supersede current evidence.

The printed candidate outcome retains prior scoped record IDs and accepted cell last-success; no-change does not duplicate the observation or overwrite cell-wide last-success. A successful **path** check is separate from cell-wide review. Failed/partial/analyst receipts preserve prior records and identify limitations and retry action; no automatic change to other paths, profile or companion modes. Validator exercises C305 and C309 against a temporary in-memory scratch aggregate, but returns only scoped candidate receipt, not a canonical replacement dataset. All outcomes include `promotionAllowed:false` and pending independent review. Independent analyst confirms material source entailment, input classification and actual source-check status (machine validation is not proof). Coordinator chooses reviewed candidate and handles separate approved integration/publication; no direct writes or scheduler changes.
