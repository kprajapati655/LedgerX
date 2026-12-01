import type {
  AccountingFramework,
  FrameworkComparisonRow,
  SourceVerificationStatus,
  StandardBody,
  StandardRecord,
  StandardVersionRecord,
} from './types.js';

export interface StandardsSearchFilter {
  query?: string;
  framework?: AccountingFramework;
  body?: StandardBody;
  verificationStatus?: SourceVerificationStatus;
  effectiveOnOrBefore?: string;
}

export function searchStandards(
  records: readonly StandardRecord[],
  filter: StandardsSearchFilter = {},
): StandardRecord[] {
  const q = filter.query?.trim().toLowerCase() ?? '';

  return records.filter((record) => {
    if (filter.framework && record.framework !== filter.framework) {
      return false;
    }
    if (filter.body && record.body !== filter.body) {
      return false;
    }
    if (
      filter.verificationStatus &&
      record.sourceVerificationStatus !== filter.verificationStatus
    ) {
      return false;
    }
    if (
      filter.effectiveOnOrBefore &&
      record.effectiveDate > filter.effectiveOnOrBefore
    ) {
      return false;
    }

    if (!q) return true;

    const inMain =
      record.identifier.toLowerCase().includes(q) ||
      record.officialTitle.toLowerCase().includes(q) ||
      record.paragraphReference.toLowerCase().includes(q) ||
      record.topic.toLowerCase().includes(q) ||
      record.treatmentExplanation.toLowerCase().includes(q);

    if (inMain) return true;

    return record.versions.some(
      (v) =>
        v.paragraphReference.toLowerCase().includes(q) ||
        v.amendmentSummary.toLowerCase().includes(q),
    );
  });
}

export function compareFrameworksByTopic(
  records: readonly StandardRecord[],
  topicQuery?: string,
): FrameworkComparisonRow[] {
  const q = topicQuery?.trim().toLowerCase() ?? '';
  const topics = Array.from(new Set(records.map((r) => r.topic)))
    .filter((topic) => !q || topic.toLowerCase().includes(q))
    .sort((a, b) => a.localeCompare(b));

  return topics.map((topic) => {
    const matching = records.filter((r) => r.topic === topic);
    return {
      topic,
      ifrs: matching.filter((r) => r.framework === 'IFRS'),
      indAs: matching.filter((r) => r.framework === 'IND_AS'),
      usGaap: matching.filter((r) => r.framework === 'US_GAAP'),
    };
  });
}

export function compareStandardVersions(
  fromVersion: StandardVersionRecord,
  toVersion: StandardVersionRecord,
): {
  fromVersion: string;
  toVersion: string;
  changedFields: Array<{
    field: string;
    previous: string;
    current: string;
  }>;
} {
  const fields: Array<keyof StandardVersionRecord> = [
    'effectiveDate',
    'paragraphReference',
    'amendmentSummary',
    'recognitionGuidance',
    'measurementGuidance',
    'presentationGuidance',
    'disclosureRequirements',
  ];

  const changedFields = fields
    .filter((f) => fromVersion[f] !== toVersion[f])
    .map((f) => ({
      field: f,
      previous: fromVersion[f],
      current: toVersion[f],
    }));

  return {
    fromVersion: fromVersion.version,
    toVersion: toVersion.version,
    changedFields,
  };
}
