import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import type {
  AccountingPeriodSummary,
  EntitySummary,
  FinancialYearSummary,
  OrganisationSummary,
} from '@ledgerx/shared';
import {
  getStoredOrganisationId,
  setStoredOrganisationId,
} from '../services/apiClient';
import { organisationService } from '../services/organisationService';
import { useAuth } from './useAuth';

interface TenantContextValue {
  organisations: OrganisationSummary[];
  activeOrganisation: OrganisationSummary | null;
  entities: EntitySummary[];
  activeEntity: EntitySummary | null;
  financialYears: FinancialYearSummary[];
  activePeriod: AccountingPeriodSummary | null;
  selectOrganisationId: (id: string) => void;
  selectEntityId: (id: string) => void;
  selectPeriodId: (id: string) => void;
}

const TenantContext = createContext<TenantContextValue | null>(null);

export function TenantProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(() =>
    getStoredOrganisationId(),
  );
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(null);

  const orgsQuery = useQuery({
    queryKey: ['organisations'],
    queryFn: organisationService.listOrganisations,
    enabled: isAuthenticated,
  });

  const organisations = orgsQuery.data ?? [];

  const activeOrganisation = useMemo(() => {
    if (organisations.length === 0) return null;
    return (
      organisations.find((org) => org.id === selectedOrgId) ??
      organisations[0] ??
      null
    );
  }, [organisations, selectedOrgId]);

  useEffect(() => {
    if (activeOrganisation) {
      setStoredOrganisationId(activeOrganisation.id);
    } else {
      setStoredOrganisationId(null);
    }
  }, [activeOrganisation]);

  const entitiesQuery = useQuery({
    queryKey: ['entities', activeOrganisation?.id],
    queryFn: () => organisationService.listEntities(activeOrganisation!.id),
    enabled: isAuthenticated && Boolean(activeOrganisation?.id),
  });

  const entities = entitiesQuery.data ?? [];

  const activeEntity = useMemo(() => {
    if (entities.length === 0) return null;
    return (
      entities.find((entity) => entity.id === selectedEntityId) ??
      entities[0] ??
      null
    );
  }, [entities, selectedEntityId]);

  const yearsQuery = useQuery({
    queryKey: ['financial-years', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      organisationService.listFinancialYears(
        activeOrganisation!.id,
        activeEntity!.id,
      ),
    enabled:
      isAuthenticated &&
      Boolean(activeOrganisation?.id) &&
      Boolean(activeEntity?.id),
  });

  const financialYears = yearsQuery.data ?? [];

  const allPeriods = useMemo(
    () => financialYears.flatMap((fy) => fy.periods),
    [financialYears],
  );

  const activePeriod = useMemo(() => {
    if (allPeriods.length === 0) return null;
    return (
      allPeriods.find((period) => period.id === selectedPeriodId) ??
      allPeriods.find((period) => period.status === 'OPEN') ??
      allPeriods[0] ??
      null
    );
  }, [allPeriods, selectedPeriodId]);

  const value = useMemo<TenantContextValue>(
    () => ({
      organisations,
      activeOrganisation,
      entities,
      activeEntity,
      financialYears,
      activePeriod,
      selectOrganisationId: (id: string) => {
        setSelectedOrgId(id);
        setSelectedEntityId(null);
        setSelectedPeriodId(null);
      },
      selectEntityId: (id: string) => {
        setSelectedEntityId(id);
        setSelectedPeriodId(null);
      },
      selectPeriodId: (id: string) => {
        setSelectedPeriodId(id);
      },
    }),
    [
      organisations,
      activeOrganisation,
      entities,
      activeEntity,
      financialYears,
      activePeriod,
    ],
  );

  return (
    <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
  );
}

export function useTenantContext(): TenantContextValue {
  const ctx = useContext(TenantContext);
  if (!ctx) {
    throw new Error('useTenantContext must be used within TenantProvider');
  }
  return ctx;
}
