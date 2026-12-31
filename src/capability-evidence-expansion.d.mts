import type {AssessmentDataset,CoverageDataset} from './capability-assessment-contract';
export function expansionKey(value:{agentId:string;targetKind:string;targetId:string}):string;
export function composeEvidenceExpansion(assessments:AssessmentDataset,coverage:CoverageDataset,overlay:{waves:readonly unknown[]}):{assessments:AssessmentDataset;coverage:CoverageDataset};
