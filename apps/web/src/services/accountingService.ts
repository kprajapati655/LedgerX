import type {
  AccountSummary,
  LedgerReportResponse,
  TrialBalanceReportResponse,
  VoucherSummary,
} from '@ledgerx/shared';
import type {
  CreateAccountInput,
  CreateVoucherInput,
  ReverseVoucherInput,
} from '@ledgerx/validation';
import { apiRequest } from './apiClient';

export const accountingService = {
  listAccounts(organisationId: string, entityId: string): Promise<AccountSummary[]> {
    return apiRequest<AccountSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/accounts`,
      { organisationId },
    );
  },

  createAccount(
    organisationId: string,
    entityId: string,
    input: CreateAccountInput,
  ): Promise<AccountSummary> {
    return apiRequest<AccountSummary>(
      `/organisations/${organisationId}/entities/${entityId}/accounts`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  seedStarterAccounts(
    organisationId: string,
    entityId: string,
  ): Promise<AccountSummary[]> {
    return apiRequest<AccountSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/accounts/seed-default`,
      {
        method: 'POST',
        organisationId,
      },
    );
  },

  listVouchers(organisationId: string, entityId: string): Promise<VoucherSummary[]> {
    return apiRequest<VoucherSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/vouchers`,
      { organisationId },
    );
  },

  createVoucher(
    organisationId: string,
    entityId: string,
    input: CreateVoucherInput,
  ): Promise<VoucherSummary> {
    return apiRequest<VoucherSummary>(
      `/organisations/${organisationId}/entities/${entityId}/vouchers`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  postVoucher(
    organisationId: string,
    entityId: string,
    voucherId: string,
  ): Promise<VoucherSummary> {
    return apiRequest<VoucherSummary>(
      `/organisations/${organisationId}/entities/${entityId}/vouchers/${voucherId}/post`,
      {
        method: 'POST',
        organisationId,
      },
    );
  },

  reverseVoucher(
    organisationId: string,
    entityId: string,
    voucherId: string,
    input: ReverseVoucherInput,
  ): Promise<VoucherSummary> {
    return apiRequest<VoucherSummary>(
      `/organisations/${organisationId}/entities/${entityId}/vouchers/${voucherId}/reverse`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  getAccountLedger(
    organisationId: string,
    entityId: string,
    accountId: string,
  ): Promise<LedgerReportResponse> {
    return apiRequest<LedgerReportResponse>(
      `/organisations/${organisationId}/entities/${entityId}/ledger?accountId=${encodeURIComponent(accountId)}`,
      { organisationId },
    );
  },

  getTrialBalance(
    organisationId: string,
    entityId: string,
  ): Promise<TrialBalanceReportResponse> {
    return apiRequest<TrialBalanceReportResponse>(
      `/organisations/${organisationId}/entities/${entityId}/trial-balance`,
      { organisationId },
    );
  },
};
