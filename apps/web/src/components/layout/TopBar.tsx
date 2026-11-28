import { Menu } from 'lucide-react';
import { Badge } from '@ledgerx/ui';

export interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-700">Context:</span>
          <Badge tone="warning">No Organisation Configured</Badge>
          <span className="hidden sm:inline text-slate-300">|</span>
          <span className="hidden sm:inline">
            <Badge tone="neutral">Fiscal Period: Not Set</Badge>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <span className="hidden md:inline">Auth &amp; Entities:</span>
        <Badge tone="planned">Phase 2</Badge>
      </div>
    </header>
  );
}
