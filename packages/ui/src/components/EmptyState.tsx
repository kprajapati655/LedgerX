import type { ReactNode } from 'react';
import { Badge } from './Badge';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  prerequisite?: string;
  action?: ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  prerequisite,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start rounded-md border border-dashed border-slate-300 bg-slate-50/70 p-6">
      <div className="flex items-center gap-3">
        {icon && (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-slate-600">
            {icon}
          </div>
        )}
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {prerequisite && (
            <div className="mt-1">
              <Badge tone="warning">{prerequisite}</Badge>
            </div>
          )}
        </div>
      </div>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
