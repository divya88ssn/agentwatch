// Deliberately synthetic identifiers; never merge these records into real capability data.
import type {AssessmentDataset, AssessmentRecord, CoverageDataset, CoverageCell, CoverageManifest, ControlContext} from '../../src/capability-assessment-contract';
const base = {
 id:'synthetic-a',agentId:'synthetic-agent',targetKind:'legacy',targetId:'scheduled-tasks',
 pathKey:'local-output',pathTitle:'Synthetic local schedule',pathSummary:'Synthetic path; not vendor data.',
 scope:{product:'Synthetic Agent',version:'fixture-version',plan:null,platform:null,geography:null,deployment:'local',prerequisites:[],permissions:[]},
 mode:'native',evidenceState:'documented-direct',lifecycle:'released',assertion:'positive',
 evidenceNote:'Synthetic evidence note',limitations:[],
 evidenceRefs:[{sourceId:'synthetic-source',url:'https://example.invalid/fixture',kind:'official-doc',locator:'Synthetic section'}],
 checkedAt:'2026-12-31',sourcePublishedAt:null,observedEventDate:null,reviewRef:'synthetic-review',
} satisfies AssessmentRecord;
export const assessments:AssessmentDataset={schemaVersion:1,records:[
 base,
 {...base,id:'synthetic-b',targetId:'notifications',pathKey:'slack-delivery',pathTitle:'Synthetic integration target',scope:{...base.scope,prerequisites:['configured Slack channel']},mode:'integration-dependent'},
 {...base,id:'synthetic-c',targetKind:'v2-leaf',targetId:'recurring-execution',pathKey:'leaf-scope',evidenceState:'unknown',mode:'unverified',assertion:'unknown',lifecycle:'unknown',evidenceRefs:[]},
 {...base,id:'synthetic-d',targetKind:'facet',targetId:'platform-model-provider',pathKey:'model-selection',controlProbeId:'synthetic-probe',controlAction:'inspect'},
 {...base,id:'synthetic-e',supersedes:['synthetic-a'],pathKey:'local-output',lifecycle:'removed-withdrawn',assertion:'negative',mode:'unsupported'},
]};
export const pending:CoverageCell={
 agentId:'synthetic-agent',targetKind:'legacy',targetId:'scheduled-tasks',status:'not-attempted',
 checkedAt:null,lastSuccessAt:null,sourceChecks:[],searchScope:null,limitations:[],nextAction:'Research fixture',
 assessmentIds:[],reviewRef:null
};
export const coverage:CoverageDataset={schemaVersion:1,planned:{canonical:378,granular:504,controlsMinimum:147},manifest:null,cells:[]};
// @ts-expect-error mode and evidence are independent enums
const wrongMode:AssessmentRecord={...base,mode:'documented-direct'};
// @ts-expect-error control probe and action are paired
const halfControl:ControlContext={controlProbeId:'synthetic-probe'};
// @ts-expect-error missing explicit null/date is not allowed
const noPublishedDate:AssessmentRecord={...base,sourcePublishedAt:undefined};
// @ts-expect-error target kind is explicit; control is a paired extension not a fourth bare kind
const wrongTarget:AssessmentRecord={...base,targetKind:'control'};
// @ts-expect-error scope version may be null, not omitted
const noScopeVersion:AssessmentRecord={...base,scope:{...base.scope,version:undefined}};

// Manifest exclusion is explicit: a scoped subset has a rationale; no exclusions use null.
const manifest:CoverageManifest={
 manifestId:'synthetic-subset',baselineCommit:'1'.repeat(40),frozenAt:'2026-12-31',
 taxonomyVersion:1,taxonomyHash:'2'.repeat(64),controlsVersion:1,controlsHash:'3'.repeat(64),
 agentIds:['synthetic-agent'],canonicalTargets:[{targetKind:'legacy',targetId:'scheduled-tasks'}],
 granularTargets:[],controlTargets:[],sourceScope:'Synthetic scoped source review',
 exclusionReason:'Synthetic excluded sibling roster for bounded fixture',reviewStatus:'pending',reviewRef:null
};
const noExclusions:CoverageManifest={...manifest,exclusionReason:null};
// @ts-expect-error exclusion rationale must be explicitly recorded, null if none
const missingExclusion:CoverageManifest={...manifest,exclusionReason:undefined};
