export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | (string & {});

export interface ApiResponse<T> {
  data: T;
  timestamp: string;
}

export interface HealthStatus {
  status: 'ok';
  service: string;
  version: string;
  timestamp: string;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type RoleCode = 'OWNER' | 'ADMIN' | 'ACCOUNTANT' | 'AUDITOR' | 'VIEWER';

export type PermissionCode =
  | 'org:read'
  | 'org:manage'
  | 'entity:read'
  | 'entity:manage'
  | 'period:lock'
  | 'audit:read';

export type AccountingFrameworkCode = 'IFRS' | 'IND_AS' | 'US_GAAP';
export type FinancialYearStatusCode = 'OPEN' | 'CLOSED';
export type AccountingPeriodStatusCode = 'OPEN' | 'LOCKED' | 'CLOSED';

export interface OrganisationMembership {
  organisationId: string;
  organisationName: string;
  organisationSlug: string;
  roleCode: RoleCode;
  permissions: PermissionCode[];
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  memberships: OrganisationMembership[];
}

export interface AuthSessionResponse {
  accessToken: string;
  expiresAt: string;
  user: AuthUser;
}

export interface OrganisationSummary {
  id: string;
  name: string;
  slug: string;
  roleCode: RoleCode;
  createdAt: string;
}

export interface BranchSummary {
  id: string;
  entityId: string;
  code: string;
  name: string;
  isHeadOffice: boolean;
}

export interface EntitySummary {
  id: string;
  organisationId: string;
  code: string;
  name: string;
  legalName: string;
  accountingFramework: AccountingFrameworkCode;
  legalJurisdiction: string;
  baseCurrency: string;
  isActive: boolean;
  branches?: BranchSummary[];
}

export interface AccountingPeriodSummary {
  id: string;
  financialYearId: string;
  periodNumber: number;
  label: string;
  startDate: string;
  endDate: string;
  status: AccountingPeriodStatusCode;
}

export interface FinancialYearSummary {
  id: string;
  entityId: string;
  label: string;
  startDate: string;
  endDate: string;
  status: FinancialYearStatusCode;
  periods: AccountingPeriodSummary[];
}
