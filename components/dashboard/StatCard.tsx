import { clsx } from 'clsx';
import type { LucideIcon } from 'lucide-react';

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'neutral',
  hint,
}: {
  label: string;
  value: string;
  icon?: LucideIcon;
  tone?: 'profit' | 'loss' | 'signal' | 'neutral';
  hint?: string;
}) {
  const toneColor = {
    profit: 'text-profit',
    loss: 'text-loss',
    signal: 'text-signal',
    neutral: 'text-ink-100',
  }[tone];

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-850/80 p-4 shadow-panel">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</p>
        {Icon ? <Icon className="h-3.5 w-3.5 text-ink-500" /> : null}
      </div>
      <p className={clsx('mt-2 font-mono text-2xl font-semibold tabular-figures', toneColor)}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-500">{hint}</p> : null}
    </div>
  );
}
