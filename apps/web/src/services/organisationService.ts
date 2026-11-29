import type {
  AccountingPeriodSummary,
  BranchSummary,
  EntitySummary,
  FinancialYearSummary,
  OrganisationSummary,
} from '@ledgerx/shared';
import type {
  CreateBranchInput,
  CreateEntityInput,
  CreateFinancialYearInput,
  CreateOrganisationInput,
} from '@ledgerx/validation';
import { apiRequest } from './apiClient';

export const organisationService = {
  listOrganisations(): Promise<OrganisationSummary[]> {
    return apiRequest<OrganisationSummary[]>('/organisations');
  },

  createOrganisation(input: CreateOrganisationInput): Promise<OrganisationSummary> {
    return apiRequest<OrganisationSummary>('/organisations', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  listEntities(organisationId: string): Promise<EntitySummary[]> {
    return apiRequest<EntitySummary[]>(`/organisations/${organisationId}/entities`, {
      organisationId,
    });
  },

  createEntity(
    organisationId: string,
    input: CreateEntityInput,
  ): Promise<EntitySummary> {
    return apiRequest<EntitySummary>(`/organisations/${organisationId}/entities`, {
      method: 'POST',
      organisationId,
      body: JSON.stringify(input),
    });
  },

  createBranch(
    organisationId: string,
    entityId: string,
    input: CreateBranchInput,
  ): Promise<BranchSummary> {
    return apiRequest<BranchSummary>(
      `/organisations/${organisationId}/entities/${entityId}/branches`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  listFinancialYears(
    organisationId: string,
    entityId: string,
  ): Promise<FinancialYearSummary[]> {
    return apiRequest<FinancialYearSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/financial-years`,
      { organisationId },
    );
  },

  createFinancialYear(
    organisationId: string,
    entityId: string,
    input: CreateFinancialYearInput,
  ): Promise<FinancialYearSummary> {
    return apiRequest<FinancialYearSummary>(
      `/organisations/${organisationId}/entities/${entityId}/financial-years`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  togglePeriodLock(
    organisationId: string,
    periodId: string,
    lock: boolean,
  ): Promise<AccountingPeriodSummary> {
    const action = lock ? 'lock' : 'unlock';
    return apiRequest<AccountingPeriodSummary>(
      `/organisations/${organisationId}/periods/${periodId}/${action}`,
      {
        method: 'PATCH',
        organisationId,
      },
    );
  },
};
