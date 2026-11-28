export type StatusTone = 'neutral' | 'planned' | 'active' | 'success' | 'warning' | 'error';

export const STATUS_TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  planned: 'bg-slate-50 text-slate-600 border-slate-200',
  active: 'bg-sky-50 text-sky-900 border-sky-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  error: 'bg-rose-50 text-rose-800 border-rose-200',
};
