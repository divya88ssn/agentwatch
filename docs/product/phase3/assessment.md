# F3-02 — Scoped capability assessment and source provenance

**Requirement P3-02.** Roadmap epic C3-02. Tasks C304–C307. Status proposed.

## User behavior

For a selected agent, capability and comparable context, show *how* it can be implemented, what evidence supports that statement, actual lifecycle/availability, limitations and the exact source/check date. A platform may have several valid paths. Show conflicting or noncomparable contexts separately rather than averaging them into yes/no. No data from user anecdotes, commercial marketing alone, model assumptions, roadmap promises, a parent ID or a security fix becomes a positive current capability observation.

### Canonical fields and independent axes

Add `data/capability-assessments.json` with versioned reviewed observation records and `data/capability-assessment-coverage.json` for the research manifest/cell outcomes; publish only independently reviewed candidates. Preserve original `market-coverage.json`, releases, changes and mappings. Do not silently import current docs into release history. Proposed logical record (exact TypeScript schema/validator frozen by C304 before UI/research):

```ts
type ImplementationMode = 'native'|'configurable'|'integration-dependent'|'custom-build-required'|'unsupported'|'unverified'
type EvidenceState = 'documented-direct'|'documented-conditional'|'analyst-inferred'|'reproducibly-tested'|'unknown'
type Lifecycle = 'released'|'beta-preview'|'planned'|'removed-withdrawn'|'unknown'
type AssessmentRecord = {
  id: string; agentId: string; targetId: string; targetKind: 'v2-leaf'|'legacy'|'facet';
  controlProbeId?: string; controlAction?: string;
  scope: { product: string; version: string|null; plan: string|null;
           platform: string|null; geography: string|null; deployment: string|null;
           prerequisites: string[]; permissions: string[] };
  mode: ImplementationMode; evidenceState: EvidenceState; lifecycle: Lifecycle;
  assertion: 'positive'|'negative'|'unknown'; evidenceNote: string; limitations: string[];
  evidenceRefs: EvidenceRef[]; checkedAt: string; sourcePublishedAt: string|null;
  observedEventDate: string|null; supersedes?: string[]; reviewRef: string;
}
type EvidenceRef = {sourceId: string; url: string; kind: 'official-doc'|'official-release'|'reproducible-test';
  releaseId?: string; changeId?: string; observationId?: string; testArtifact?: string; locator?: string}
```

The code layer may refine naming with versioned contract review; keep independence, valid enums, explicit null for unknown, bounded notes, canonical IDs, exact source and scope. Model-provider facet and control-lens assertions use the same provenance/scope constraints; no alternate support database. A probe/action must be present together and match the lens contract. Only explicit v2-leaf assertions populate leaf cells; related legacy/facet records do not become new leaf support. Scope product always exact canonical identity, never provider umbrella. Multiple contexts and modes allowed separately; use normalized target, scope, optional probe/action, and mode/assertion/evidence identity for uniqueness; preserve source-specific history. An observation can be superseded only by explicit source-supported correction or newer applicable evidence; old records retained. An original date unknown stays null. CheckedAt is actual review time, not fake release date. Reproducibly-tested requires an independently reviewable artifact with exact protocol/version/environment and result; Phase 3 uses public documentary pilot only and synthetic CI fixtures (marked fixtures), no live vendor tests or claims.

### Decision and conflict rules

- Native = documented available without additional integration/configuration beyond ordinary product use; configurable = documented product configuration; integration-dependent = named required external tool/integration; custom-build-required = explicit documented requirement for custom implementation, not "possible by programming"; unsupported = scoped authoritative negative, or a separately authorized reproducible negative within test scope; unverified = no adequate evidence. No inferential negative from missing docs, timeout, access limit or unsupported product unrelated to requested scope.
- A publicly documented beta or planned feature is not generally released; conditional/inferred evidence clearly qualified. Positive direct stable released evidence can establish documented capability only in its applicable context. No tests, telemetry, outcome or adoption inferred. Removal/withdrawal invalidates only the applicable scope after its actual dated status; show ambiguous/contradicted evidence as conditional/conflict with both references.
- Absence renders unknown, not unsupported. Narrow scope does not imply global product support. No fallback from a broad legacy mapping, fix/security note, model knowledge, tutorial or vendor customer claim to new positive child. Source freshness failure preserves prior reviewed records and last actual success; show stale/failed/unknown and do not delete history.
- Evaluation computes derived status per comparable context. If user has not chosen scope, show multiple scoped paths and their qualifiers; no global yes/no. Qualify unavailable product/plan/region explicitly. Stable join order independent of input sequence, exact original source and review references.

## Data and compatibility owners

Backend/curator own shared types and validator; source researcher writes isolated reviewed candidate batches; UI consumes types/fixtures only until approved data packet integrated. `src/intelligence.ts` legacy path remains semantically equivalent; new deterministic selector in `src/capability-assessment.ts` (proposed). Original `data/market-coverage.json` observations may be linked as contextual legacy evidence; never automatically converted. New official source IDs require catalog source approval and exact lineage; test refs only where applicable. Separate use-case references may be navigational context, never evidenceRefs. No raw vendor content or private data.

## CI / acceptance

Proposed `scripts/validate-capability-assessments.mjs` and `tests/capability-assessments.test.mjs`; add test/validator to combined CI. Fixture checks: missing/unknown agent/capability/source, wrong agent source attribution, invalid dates/status/modes/evidence, malformed URLs, duplicate scoped record IDs/keys, release/change joins from mismatched agent, false tested with no artifact, unsupported without scoped authoritative negative, unverified claiming positive, supersession cycle, source failure preserving last-success, multiple paths, preview/inferred conditional, explicit same-scope removal vs different-scope positive, conflict, no child support from parent, ordinary fixes not evidence, deterministic ordering. Reject fake global support. Required two-path fixture (synthetic, not an accepted vendor claim): a scheduler documents native recurring execution with local output, while delivery to a Slack channel is integration-dependent on an authorized, configured target. Assert separate scoped records and badges; absent channel setup never changes the scheduler to unsupported, and unknown delivery or fresh session state never implies durable memory/continuity. For a later official-evidence pilot, [Hermes scheduled tasks](https://hermesagent.com/docs/user-guide/features/cron) and [delivery internals](https://hermesagent.com/docs/developer-guide/cron-internals) are research leads to recheck and independently review, not established test execution. Existing intelligence/market/use-case tests and original release/history snapshots unchanged. Independently review all material pilot/new claims against precise source excerpts, not merely URL validity. See F3-05 for research coverage; no artificial 100% support.
