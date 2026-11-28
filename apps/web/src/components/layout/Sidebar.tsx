import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { NAVIGATION_GROUPS } from '../../routes/navigation';

export interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-7 w-7 items-center justify-center rounded bg-[#1e3a5f] text-xs font-bold tracking-tight text-white"
              aria-hidden="true"
            >
              LX
            </div>
            <div>
              <span className="block text-sm font-semibold tracking-tight text-slate-900">
                LedgerX
              </span>
              <span className="block text-[11px] leading-none text-slate-500">
                Accounting Ecosystem
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4">
          <div className="space-y-5">
            {NAVIGATION_GROUPS.map((group) => (
              <div key={group.id}>
                <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {group.label}
                </p>
                <ul className="mt-1.5 space-y-0.5">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <NavLink
                        to={item.path}
                        end={item.path === '/'}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          `flex items-center justify-between rounded px-2.5 py-1.5 text-sm transition-colors ${
                            isActive
                              ? 'bg-slate-100 font-medium text-slate-900'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`
                        }
                      >
                        <span className="truncate">{item.label}</span>
                        {!item.implemented && (
                          <span className="ml-2 shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                            {item.phase}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
          <p className="font-medium text-slate-700">Milestone 1 · Phase 1</p>
          <p className="mt-0.5">Shell &amp; Design System</p>
        </div>
      </aside>
    </>
  );
}
