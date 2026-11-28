import type { ReactNode } from 'react';
import { STATUS_TONE_CLASSES, type StatusTone } from '../tokens';

export interface BadgeProps {
  children: ReactNode;
  tone?: StatusTone;
  className?: string;
}

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium tracking-tight ${STATUS_TONE_CLASSES[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
