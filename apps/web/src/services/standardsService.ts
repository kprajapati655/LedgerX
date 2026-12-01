import type { AccountingPolicySummary } from '@ledgerx/shared';
import type {
  AccountingFramework,
  FrameworkComparisonRow,
  SourceVerificationStatus,
  StandardBody,
  StandardRecord,
} from '@ledgerx/standards-core';
import type {
  CreateAccountingPolicyInput,
  CreateStandardInput,
  VerifyStandardInput,
} from '@ledgerx/validation';
import { apiRequest } from './apiClient';

export const standardsService = {
  listStandards(params?: {
    query?: string;
    framework?: AccountingFramework;
    body?: StandardBody;
    verificationStatus?: SourceVerificationStatus;
  }): Promise<StandardRecord[]> {
    const search = new URLSearchParams();
    if (params?.query) search.set('query', params.query);
    if (params?.framework) search.set('framework', params.framework);
    if (params?.body) search.set('body', params.body);
    if (params?.verificationStatus) {
      search.set('verificationStatus', params.verificationStatus);
    }
    const qs = search.toString();
    return apiRequest<StandardRecord[]>(`/standards${qs ? `?${qs}` : ''}`);
  },

  compareByTopic(topic?: string): Promise<FrameworkComparisonRow[]> {
    const qs = topic ? `?topic=${encodeURIComponent(topic)}` : '';
    return apiRequest<FrameworkComparisonRow[]>(`/standards/compare${qs}`);
  },

  createStandard(input: CreateStandardInput): Promise<StandardRecord> {
    return apiRequest<StandardRecord>('/standards', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  verifyStandard(
    standardId: string,
    input: VerifyStandardInput,
  ): Promise<StandardRecord> {
    return apiRequest<StandardRecord>(`/standards/${standardId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  listPolicies(
    organisationId: string,
    entityId: string,
  ): Promise<AccountingPolicySummary[]> {
    return apiRequest<AccountingPolicySummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/policies`,
      { organisationId },
    );
  },

  upsertPolicy(
    organisationId: string,
    entityId: string,
    input: CreateAccountingPolicyInput,
  ): Promise<AccountingPolicySummary> {
    return apiRequest<AccountingPolicySummary>(
      `/organisations/${organisationId}/entities/${entityId}/policies`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },
};
