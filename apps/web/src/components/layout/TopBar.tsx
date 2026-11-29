import { LogOut, Menu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';

export interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const {
    organisations,
    activeOrganisation,
    entities,
    activeEntity,
    financialYears,
    activePeriod,
    selectOrganisationId,
    selectEntityId,
    selectPeriodId,
  } = useTenantContext();

  const allPeriods = financialYears.flatMap((fy) => fy.periods);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {!isAuthenticated ? (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Context:</span>
            <Badge tone="warning">No Organisation Configured</Badge>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="hidden sm:inline">
              <Badge tone="neutral">Fiscal Period: Not Set</Badge>
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {organisations.length === 0 ? (
              <Badge tone="warning">No Organisation Configured</Badge>
            ) : (
              <select
                aria-label="Active organisation"
                value={activeOrganisation?.id ?? ''}
                onChange={(e) => selectOrganisationId(e.target.value)}
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
              >
                {organisations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name} ({org.roleCode})
                  </option>
                ))}
              </select>
            )}

            {entities.length > 0 && (
              <select
                aria-label="Active entity"
                value={activeEntity?.id ?? ''}
                onChange={(e) => selectEntityId(e.target.value)}
                className="hidden rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 sm:block"
              >
                {entities.map((entity) => (
                  <option key={entity.id} value={entity.id}>
                    {entity.code} · {entity.accountingFramework} ·{' '}
                    {entity.baseCurrency}
                  </option>
                ))}
              </select>
            )}

            {allPeriods.length > 0 ? (
              <select
                aria-label="Active accounting period"
                value={activePeriod?.id ?? ''}
                onChange={(e) => selectPeriodId(e.target.value)}
                className="hidden rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 md:block"
              >
                {allPeriods.map((period) => (
                  <option key={period.id} value={period.id}>
                    {period.label} ({period.status})
                  </option>
                ))}
              </select>
            ) : (
              <span className="hidden md:inline">
                <Badge tone="neutral">Fiscal Period: Not Set</Badge>
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 text-xs">
        {isAuthenticated && user ? (
          <>
            <span className="hidden text-slate-600 sm:inline">
              {user.fullName}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                void logout();
              }}
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </>
        ) : (
          <>
            <Link to="/login">
              <Button size="sm" variant="secondary">
                Sign in
              </Button>
            </Link>
            <Link to="/register" className="hidden sm:inline-block">
              <Button size="sm" variant="primary">
                Register
              </Button>
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
