export type AccountingFramework = 'IFRS' | 'IND_AS' | 'US_GAAP';

export type StandardBody =
  | 'IFRS'
  | 'IAS'
  | 'IFRIC'
  | 'SIC'
  | 'IFRS_SME'
  | 'IND_AS'
  | 'COMPANIES_ACT_2013'
  | 'MCA_NOTIFICATION'
  | 'SCHEDULE_III'
  | 'US_GAAP'
  | 'FASB_ASC'
  | 'SEC';

export type SourceVerificationStatus =
  | 'IDENTIFIED'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'SUPERSEDED';

export interface OfficialSourceRef {
  publisher: string;
  documentTitle: string;
  url: string | null;
}

export interface StandardVersionRecord {
  version: string;
  effectiveDate: string;
  paragraphReference: string;
  amendmentSummary: string;
  recognitionGuidance: string;
  measurementGuidance: string;
  presentationGuidance: string;
  disclosureRequirements: string;
}

export interface StandardRecord {
  id: string;
  identifier: string;
  officialTitle: string;
  framework: AccountingFramework;
  body: StandardBody;
  topic: string;
  currentVersion: string;
  effectiveDate: string;
  paragraphReference: string;
  officialSource: OfficialSourceRef;
  sourceVerificationStatus: SourceVerificationStatus;
  treatmentExplanation: string;
  versions: StandardVersionRecord[];
}

export interface FrameworkComparisonRow {
  topic: string;
  ifrs: StandardRecord[];
  indAs: StandardRecord[];
  usGaap: StandardRecord[];
}
