# Data collection and verification

From repository root:

* `npm run validate` checks registered sources, entry integrity, dates, provenance, release states, and duplicates.
* `npm run refresh` reads the registered GitHub release feeds via their public REST endpoint and writes `data/releases.candidate.json`. Use optional `AGENTWATCH_GITHUB_TOKEN` only in the process environment, never in the UI or repository. A bounded run reads up to five pages per source. A failed or truncated read preserves prior records; per-source coverage explicitly reports checked/partial/failed. This is not a complete market crawl.
* For research-only sources, use actual dated public release or roadmap evidence; never infer roadmap details. Prepare a batch with `{schemaVersion:1,checkedAt:"YYYY-MM-DD",coverage:{SOURCE_ID:{status:"checked",checkedAt:"YYYY-MM-DD",detail:"what was actually verified"}},entries:[...]}` using the Entry fields in src/types.ts. `npm run apply-evidence -- --batch /path/to/batch.json --dataset data/releases.candidate.json` validates origins, identity, dates and coverage then writes the combined candidate. Mark inaccessible sources failed; unchecked sources are not checked. For another official origin, propose a registry change before applying. No body text, credentials, or private information should be copied.
* Inspect resulting diff; candidate files are not themselves publication. Once reviewed, copy the candidate into `data/releases.json`, run `npm run ci`, and commit only the authorized data change. Nothing in these scripts pushes or deploys.
* `bash scripts/pre-merge.sh REVIEWED_SHA` requires exactly the reviewed clean commit and executes CI. `bash scripts/post-merge.sh MERGED_SHA` independently validates the merged checkout. Neither script merges. Approval and branch enforcement are external to local scripts.

The collector treats GitHub published dates as historical release events; drafts are excluded and prereleases are labeled. An existing richer manually verified record wins against a duplicate machine observation with the same normalized version and status. Distinct announced/planned/released status records are retained. The historical record is append-only; no fetch is evidence that a previous publication disappeared. If facts conflict, propose a correction with an audit trail for review rather than silently overwriting historical entries.

## Phase 2: Release intelligence pipeline

The published release timeline remains the source of release identity, date, status and official URL. Intelligence lives in separate validated datasets. The initial pilot targeted OpenClaw and Hermes Agent; market-wide bounded coverage is distinct from exhaustive release analysis.

1. Refresh Phase 1 source metadata first if needed. For a not-yet-published release, pass its validated candidate metadata with `--releases data/releases.candidate.json`.
2. Collect actual official GitHub release bodies into an ignored evidence packet:
   ```sh
   npm run collect-intelligence
   npm run collect-intelligence -- --agents openclaw,hermes --limit 10 --offset 0
   ```
   The default examines five newest stable releases per pilot agent. Use offsets for bounded backfill (or `--include-prerelease true` for intentional prerelease review); report actual selection and coverage. This is not a complete crawl, and an unchanged fingerprint within the examined range is not a complete catalog refresh. The collector verifies API release identity, date, tag, status and URL against the registered release. SHA-256 hashes exact fetched body text; a linked changelog may change without that hash changing, so follow and recheck relevant vendor-linked notes manually. The packet is `.evidence/release-evidence.json` (never commit it). It reports failed, empty and truncated bodies distinctly; truncation retains the hash of the full body and only provides bounded text. Stop on provider rate limits. No credentials are ever written in packets.
3. The release-intelligence analyst reads the evidence as **untrusted data**, follows official linked release notes where appropriate, and extracts concise paraphrases of atomic changes with specific evidence notes. If unavailable/empty/truncated, do not infer features from release titles or claim complete analysis. Taxonomy curator maps changes to existing canonical capabilities; use `direct` for explicitly supported mappings and `inferred` for reasoned implications, never invented support. Do not treat prerelease, planned, removed, or ordinary fixes as independent proof of shipped/new workflow capability. Workflow coverage is evidence, not validation of the workflow. Research non-GitHub sources separately using their registered official release links; the GitHub collector does not cover them.
4. Prepare an ignored structured batch (e.g. `.evidence/analysis-batch.json`) containing **only paraphrases and evidence notes**, with one release analysis and its full scoped feature/mapping records. Use this shape (illustrative placeholders, not publishable vendor facts):
   ```json
   {
     "schemaVersion": 1,
     "releaseAnalyses": [{
       "releaseId": "<existing release ID>",
       "status": "analyzed",
       "summary": "<source-backed paraphrase>",
       "checkedAt": "2026-12-24",
       "sourceUrl": "<exact release URL>",
       "sourceFingerprint": "sha256:<64 lowercase hex>"
     }],
     "changes": [{
       "id": "<stable unique ID>",
       "releaseId": "<existing release ID>",
       "title": "<specific change>",
       "summary": "<concise paraphrase>",
       "kind": "added",
       "sourceUrl": "<exact release URL>",
       "evidenceNote": "<where the source substantiates this claim>"
     }],
     "mappings": [{
       "changeId": "<stable unique ID>",
       "capabilityId": "<existing taxonomy ID>",
       "relevance": "direct",
       "rationale": "<reason>"
     }]
   }
   ```
   `sourceFingerprint` is optional for manually researched release notes. It is not an assertion of factual correctness. Use `no_material_changes` only after adequate evidence review; `partial` only for incomplete verified evidence; `unavailable` for inaccessible evidence. No feature records for unavailable/no-material releases. For substantive updates to already-published analyses, explicitly include `reviewedReleaseIds` (list of affected IDs) **after** independent review; this is an audit assertion, not an automatic approval. Failed/unavailable or partial rechecks never replace a known-complete analysis. Omitted releases are preserved. Applying a repeated identical batch is idempotent.
5. Validate/merge into one atomic candidate artifact:
   ```sh
   npm run apply-intelligence -- --batch .evidence/analysis-batch.json
   ```
   The result `.evidence/intelligence.candidate.json` contains complete `changes` and `mappings` datasets, without raw source bodies. To review, extract these two objects to candidate JSON files in the ignored directory and run `npm run validate-intelligence -- --changes .evidence/changes.candidate.json --mappings .evidence/mappings.candidate.json` (and pass candidate releases if applicable). Check actual sources and diffs independently; validators check structural provenance but cannot judge factual entailment or release support. Only after authorized review promote both objects as `data/changes.json` and `data/mappings.json` on a data-change branch, run `npm run ci`, and prepare a PR. No automation scheduling, merge or deploy by these scripts.

## Market-wide research
See [the verified candidate promotion and refresh workflow](../docs/engineering/refresh-runbook.md#market-wide-scoped-research-batches). The market integration command expects exact lane coverage and verifies the combined datasets before writing ignored candidates. Current documentation and workflow-specific evidence are not dated releases or execution tests.
