// C304 frozen documentary contract. Runtime/reference/semantic validation belongs to C305/C309.
export const ASSESSMENT_SCHEMA_VERSION = 1 as const;
export const IMPLEMENTATION_MODES = ['native','configurable','integration-dependent','custom-build-required','unsupported','unverified'] as const;
export const EVIDENCE_STATES = ['documented-direct','documented-conditional','analyst-inferred','reproducibly-tested','unknown'] as const;
export const LIFECYCLES = ['released','beta-preview','planned','removed-withdrawn','unknown'] as const;
export const ASSERTIONS = ['positive','negative','unknown'] as const;
export const TARGET_KINDS = ['v2-leaf','legacy','facet'] as const;
export const CONTROL_ACTIONS = ['inspect','edit','export','import','execute','test','approve','rollback'] as const;
export const EVIDENCE_KINDS = ['official-doc','official-release','reproducible-test'] as const;
export const COVERAGE_STATES = ['not-attempted','checked-no-qualifying-evidence','partial','documented','conflicting','unavailable'] as const;
export const SOURCE_CHECK_STATES = ['checked','partial','unavailable'] as const;
export type ImplementationMode = typeof IMPLEMENTATION_MODES[number];
export type EvidenceState = typeof EVIDENCE_STATES[number];
export type Lifecycle = typeof LIFECYCLES[number];
export type Assertion = typeof ASSERTIONS[number];
export type TargetKind = typeof TARGET_KINDS[number];
export type ControlAction = typeof CONTROL_ACTIONS[number];
export type EvidenceKind = typeof EVIDENCE_KINDS[number];
export type CoverageStatus = typeof COVERAGE_STATES[number];
export type TargetRef = {targetKind:TargetKind; targetId:string};
export type ControlContext =
  | {controlProbeId:string; controlAction:ControlAction}
  | {controlProbeId?:never; controlAction?:never};
export type Scope = {
  product:string; version:string|null; plan:string|null; platform:string|null;
  geography:string|null; deployment:string|null; prerequisites:string[]; permissions:string[];
};
export type EvidenceRef = {
  sourceId:string; url:string; kind:EvidenceKind;
  releaseId?:string; changeId?:string; observationId?:string; testArtifact?:string; locator?:string;
};
export type AssessmentRecord = TargetRef & ControlContext & {
  id:string; agentId:string; pathKey:string; pathTitle:string; pathSummary:string;
  scope:Scope; mode:ImplementationMode; evidenceState:EvidenceState; lifecycle:Lifecycle;
  assertion:Assertion; evidenceNote:string; limitations:string[]; evidenceRefs:EvidenceRef[];
  checkedAt:string; sourcePublishedAt:string|null; observedEventDate:string|null;
  supersedes?:string[]; reviewRef:string;
};
export type AssessmentDataset = {schemaVersion:1; records:AssessmentRecord[]};
export type PlannedCoverage = {canonical:number; granular:number; controlsMinimum:number};
export type CoverageCellTarget = TargetRef & ControlContext;
export type CoverageManifest = {
  manifestId:string; baselineCommit:string; frozenAt:string;
  taxonomyVersion:number; taxonomyHash:string; controlsVersion:number; controlsHash:string;
  agentIds:string[]; canonicalTargets:{targetKind:'legacy';targetId:string}[]; granularTargets:{targetKind:'v2-leaf';targetId:string}[];
  controlTargets:(TargetRef & {controlProbeId:string; controlAction:ControlAction})[];
  sourceScope:string; exclusionReason:string|null; reviewStatus:'pending'|'reviewed'; reviewRef:string|null;
};
export type SourceCheck = {
  sourceId:string; url:string; status:typeof SOURCE_CHECK_STATES[number];
  checkedAt:string; note:string;
};
export type CoverageCell = CoverageCellTarget & {
  agentId:string; status:CoverageStatus; checkedAt:string|null;
  lastSuccessAt:string|null; sourceChecks:SourceCheck[];
  searchScope:string|null; limitations:string[]; nextAction:string|null;
  assessmentIds:string[]; reviewRef:string|null;
};
export type CoverageDataset = {
  schemaVersion:1; planned:PlannedCoverage; manifest:CoverageManifest|null; cells:CoverageCell[];
};
// A null manifest and zero cells explicitly mean research not started; they are NOT assessed cells.
