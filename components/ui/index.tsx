'use client';

import { clsx } from 'clsx';
import { forwardRef, type ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

// ── Button ────────────────────────────────────────────────────────────
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export const Button = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }
>(({ className, variant = 'primary', loading, children, disabled, ...props }, ref) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium font-body transition-colors disabled:opacity-50 disabled:pointer-events-none';
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-profit text-ink-950 hover:bg-profit-dim',
    secondary: 'bg-ink-800 text-ink-100 border border-ink-600 hover:border-signal/50 hover:text-signal',
    ghost: 'text-ink-300 hover:text-ink-100 hover:bg-ink-800',
    danger: 'bg-loss/10 text-loss border border-loss/30 hover:bg-loss/20',
  };
  return (
    <button ref={ref} className={clsx(base, variants[variant], className)} disabled={disabled || loading} {...props}>
      {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null}
      {children}
    </button>
  );
});
Button.displayName = 'Button';

// ── Card ─────────────────────────────────────────────────────────────
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={clsx('rounded-xl border border-ink-700 bg-ink-850/80 shadow-panel backdrop-blur-sm', className)}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-ink-700 px-5 py-4">
      <div>
        <h3 className="font-display text-sm font-semibold tracking-wide text-ink-100">{title}</h3>
        {subtitle ? <p className="mt-0.5 text-xs text-ink-400">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

// ── Form fields ──────────────────────────────────────────────────────
export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={clsx(
        'w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2.5 text-sm text-ink-100 placeholder:text-ink-400',
        'focus:border-signal focus:outline-none focus:ring-1 focus:ring-signal/50',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={clsx(
        'w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2.5 text-sm text-ink-100',
        'focus:border-signal focus:outline-none focus:ring-1 focus:ring-signal/50',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={clsx(
        'w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2.5 text-sm text-ink-100 placeholder:text-ink-400',
        'focus:border-signal focus:outline-none focus:ring-1 focus:ring-signal/50',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-300">
      {children}
    </label>
  );
}

export function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return <p className="mt-1 text-xs text-loss">{children}</p>;
}

// ── Badge ────────────────────────────────────────────────────────────
export function Badge({ tone = 'neutral', children }: { tone?: 'profit' | 'loss' | 'neutral' | 'signal'; children: ReactNode }) {
  const tones = {
    profit: 'bg-profit-bg text-profit border-profit/30',
    loss: 'bg-loss-bg text-loss border-loss/30',
    signal: 'bg-signal-bg text-signal border-signal/30',
    neutral: 'bg-ink-700 text-ink-200 border-ink-600',
  };
  return (
    <span className={clsx('inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium font-mono', tones[tone])}>
      {children}
    </span>
  );
}

// ── Empty state ──────────────────────────────────────────────────────
export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      {icon ? <div className="text-ink-500">{icon}</div> : null}
      <div>
        <p className="font-display text-sm font-semibold text-ink-100">{title}</p>
        {description ? <p className="mt-1 max-w-sm text-sm text-ink-400">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

// ── Skeleton ─────────────────────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse rounded-md bg-ink-700', className)} />;
}

// ── Toast-ish inline banner ──────────────────────────────────────────
export function Banner({ tone = 'neutral', children }: { tone?: 'profit' | 'loss' | 'signal' | 'neutral'; children: ReactNode }) {
  const tones = {
    profit: 'bg-profit-bg border-profit/30 text-profit',
    loss: 'bg-loss-bg border-loss/30 text-loss',
    signal: 'bg-signal-bg border-signal/30 text-signal',
    neutral: 'bg-ink-800 border-ink-600 text-ink-200',
  };
  return <div className={clsx('rounded-lg border px-3.5 py-2.5 text-sm', tones[tone])}>{children}</div>;
}

// ── Modal ────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className={clsx('relative max-h-[90vh] w-full overflow-y-auto rounded-xl border border-ink-600 bg-ink-850 shadow-panel', wide ? 'max-w-2xl' : 'max-w-md')}>
        <div className="sticky top-0 flex items-center justify-between border-b border-ink-700 bg-ink-850 px-5 py-4">
          <h3 className="font-display text-sm font-semibold text-ink-100">{title}</h3>
          <button onClick={onClose} className="rounded-md p-1 text-ink-400 hover:bg-ink-800 hover:text-ink-100" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// ── Number formatting helpers used across the UI ────────────────────
export function fmtMoney(n: number, currency = 'USD') {
  const sign = n < 0 ? '-' : n > 0 ? '+' : '';
  return `${sign}${new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(Math.abs(n))}`;
}

export function fmtNumber(n: number, digits = 2) {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

export function pnlTone(n: number): 'profit' | 'loss' | 'neutral' {
  if (n > 0) return 'profit';
  if (n < 0) return 'loss';
  return 'neutral';
}
