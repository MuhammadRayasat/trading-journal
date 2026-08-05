import type { ReactNode } from 'react';
import { CandlestickChart } from 'lucide-react';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden border-r border-ink-700 bg-ink-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 bg-grid-fade" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{
          backgroundImage: 'linear-gradient(#5B6274 1px, transparent 1px), linear-gradient(90deg, #5B6274 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }} />
        <div className="relative z-10 flex items-center gap-2">
          <CandlestickChart className="h-6 w-6 text-signal" />
          <span className="font-display text-lg font-semibold tracking-tight text-ink-100">Ledger&nbsp;Line</span>
        </div>
        <div className="relative z-10 max-w-md">
          <p className="font-display text-3xl font-semibold leading-tight text-ink-100">
            Every edge is built on records, not memory.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-ink-300">
            Log every entry and exit, tag the psychology behind it, and let the numbers show you
            which setups actually make you money.
          </p>
          <div className="mt-8 flex items-center gap-6 font-mono text-xs text-ink-400">
            <div><span className="text-profit">+2.4R</span> avg winner</div>
            <div><span className="text-loss">-0.9R</span> avg loser</div>
            <div><span className="text-signal">58%</span> win rate</div>
          </div>
        </div>
        <p className="relative z-10 text-xs text-ink-500">Your data stays in your own spreadsheet — you own it.</p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <CandlestickChart className="h-6 w-6 text-signal" />
            <span className="font-display text-lg font-semibold tracking-tight text-ink-100">Ledger Line</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
