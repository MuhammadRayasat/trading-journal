'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import {
  LayoutDashboard, ListOrdered, PlusCircle, BarChart3, CalendarDays,
  Calculator, Wallet, Settings, LogOut, Menu, X, CandlestickChart,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/trades', label: 'Trades', icon: ListOrdered },
  { href: '/trades/add', label: 'Add Trade', icon: PlusCircle },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/risk-calculator', label: 'Risk Calculator', icon: Calculator },
  { href: '/accounts', label: 'Accounts', icon: Wallet },
  { href: '/settings', label: 'Settings', icon: Settings },
];

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={clsx(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              isActive ? 'bg-profit-bg text-profit' : 'text-ink-300 hover:bg-ink-800 hover:text-ink-100'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-ink-700 bg-ink-900/60 py-6 lg:flex">
        <div className="mb-6 flex items-center gap-2 px-4">
          <CandlestickChart className="h-5 w-5 text-signal" />
          <span className="font-display text-base font-semibold text-ink-100">Ledger Line</span>
        </div>
        <NavLinks pathname={pathname} />
        <div className="mt-auto px-3 pt-4">
          <div className="rounded-lg border border-ink-700 bg-ink-850 p-3">
            <p className="truncate text-sm font-medium text-ink-100">{user?.username}</p>
            <p className="truncate text-xs text-ink-400">{user?.email}</p>
            <button
              onClick={logout}
              className="mt-2 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-ink-400 hover:bg-ink-800 hover:text-loss"
            >
              <LogOut className="h-3.5 w-3.5" /> Log out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile topbar */}
      <div className="flex items-center justify-between border-b border-ink-700 bg-ink-900/80 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex items-center gap-2">
          <CandlestickChart className="h-5 w-5 text-signal" />
          <span className="font-display text-base font-semibold text-ink-100">Ledger Line</span>
        </div>
        <button onClick={() => setMobileOpen(true)} className="rounded-md p-2 text-ink-300 hover:bg-ink-800" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-950/80" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-64 flex-col border-r border-ink-700 bg-ink-900 py-6">
            <div className="mb-6 flex items-center justify-between px-4">
              <div className="flex items-center gap-2">
                <CandlestickChart className="h-5 w-5 text-signal" />
                <span className="font-display text-base font-semibold text-ink-100">Ledger Line</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-800" aria-label="Close menu">
                <X className="h-4 w-4" />
              </button>
            </div>
            <NavLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            <div className="mt-auto px-3 pt-4">
              <button
                onClick={logout}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-ink-400 hover:bg-ink-800 hover:text-loss"
              >
                <LogOut className="h-4 w-4" /> Log out
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
