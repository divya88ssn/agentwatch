# Phase 2 market-wide coverage results

Snapshot checked December 25, 2026. Prepared for owner review on the market-coverage feature branch; not a claim of current main deployment. All 21 listed identities have at least one verified official source; 19 have dated release/announcement intelligence and two have undated official documentation observations only. No release is marked fully analyzed: the research was a representative selection, not a complete analysis of every note.

| Agent | Dated records | Partial analyses | Changes | Current observations | Workflow-step evidence |
|---|---:|---:|---:|---:|---:|
| ChatGPT dots | 5 | 5 | 8 | 4 | 1 |
| Claude Duet | 4 | 4 | 6 | 4 | 1 |
| Muse | 4 | 4 | 8 | 5 | 0 |
| Gemini Spark | 3 | 3 | 8 | 5 | 0 |
| Grok Bot | 4 | 4 | 13 | 2 | 0 |
| Personal Computer | 5 | 5 | 11 | 5 | 0 |
| Manus Cue | 1 | 1 | 3 | 6 | 1 |
| Siri AI | 4 | 4 | 9 | 3 | 0 |
| OpenClaw | 346 | 14 | 44 | 3 | 1 |
| Hermes Agent | 85 | 15 | 53 | 4 | 2 |
| Nod | 4 | 4 | 13 | 8 | 0 |
| Khoj | 174 | 10 | 28 | 7 | 0 |
| Open Interpreter | 82 | 8 | 13 | 6 | 0 |
| NanoClaw | 4 | 4 | 14 | 6 | 0 |
| Instinct | 0 | 0 | 0 | 6 | 0 |
| Poke | 5 | 5 | 5 | 1 | 1 |
| Alien Agent | 0 | 0 | 0 | 8 | 0 |
| Fo | 1 | 1 | 3 | 4 | 0 |
| Town | 5 | 5 | 11 | 5 | 0 |
| Lindy | 5 | 5 | 9 | 2 | 0 |
| Tomo | 2 | 2 | 4 | 3 | 0 |
| **Total** | **743** | **103** | **263** | **97** | **7** |

## Explicit reviewed source corrections
- Siri: retain release ID `siri:siri-release`, date September 14 and official URL; correct status from released to beta and title/summary to reflect Apple’s [beta rollout announcement](https://www.apple.com/newsroom/2026/09/siri-ai-a-profoundly-more-capable-and-personal-assistant-is-here/). The independent managed-b review verified the September 14 and December 14 sources ([PR #5 review](https://github.com/divya88ssn/agentwatch/pull/5#issuecomment-8070717037)).
- Fo: catalog provider corrected from Unverified to Wajo while preserving agent ID and name; [official product site](https://wajo.ai/) and [launch article](https://wajo.ai/blog/unveiling-wajo/) establish identity; [PR #4 peer re-review](https://github.com/divya88ssn/agentwatch/pull/4#issuecomment-8070744907).
- Spark renamed Task in official documentation; retained original catalog name/ID for continuity, current profile explains rename. No invented rename date.

## Task and verification evidence
- Five research PRs #3–#7, infrastructure PR #8, and fingerprint format correction PR #9 each independently cross-reviewed at exact accepted head and serialized into feature branch. No self-approval claims.
- Candidate integration validated 21 identities and 743 entries, 103 partial analyses, 263 changes, 353 mappings. Actual integrated data passed all three validators and 26 tests, TypeScript/Vite build; compiled DOM smoke verified all 21 profiles, source links, separate documentation and release evidence, Siri beta, Fo identity and workflow route comparison. No graphical QA claim.
- Reapplied the same five reviewed batches; canonical candidate files were byte-identical on subsequent run. Failed/partial source checks cannot advance last successful retrieval. Live bounded release-note dry run on four GitHub sources retrieved four bodies with no failures; full release metadata dry-run across six registered GitHub sources retrieved 63 additional entries (candidate 806; validated) **not published or analyzed**. Research-only sources require actual review. No automatic summarizer, deployment or recurring schedule activated.

## Remaining work (ordered)
1. Deepen representative analysis across stable releases first (640 of the 743 dated records remain unreviewed; prereleases not presumed relevant); pursue dated official histories for Instinct and Alien if published. Review major removals/availability changes; no exhaustive market claim.
2. Strengthen seven documented workflow-step records with real source-backed customer use cases, explicit handoffs and independent workflow-specific proof, using public/synthetic examples; actual successful execution/adoption remains unknown.
3. Once owner approves the integrated feature PR, run post-merge CI, then separately activate monthly candidate refresh and owner-reviewed PR process. Keep failed attempts, last success, and actual publication distinct. Optional code-splitting for Vite’s large bundle; graphical browser QA has not been verified.
