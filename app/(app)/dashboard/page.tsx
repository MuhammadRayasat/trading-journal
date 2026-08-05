'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { TrendingUp, TrendingDown, Percent, Wallet, Target, Flame, PlusCircle } from 'lucide-react';
import { useTrades, useAccounts } from '@/lib/hooks';
import { computeStats } from '@/lib/utils/calculations';
import { Card, CardHeader, Button, Select, EmptyState, Skeleton, fmtMoney } from '@/components/ui';
import { StatCard } from '@/components/dashboard/StatCard';
import { EquityCurve, PnLBarChart, WinLossPie } from '@/components/charts';

export default function DashboardPage() {
  const { trades, loading } = useTrades();
  const { accounts } = useAccounts();
  const [accountFilter, setAccountFilter] = useState('all');

  const filtered = useMemo(
    () => (accountFilter === 'all' ? trades : trades.filter((t) => t.accountId === accountFilter)),
    [trades, accountFilter]
  );
  const stats = useMemo(() => computeStats(filtered), [filtered]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  if (trades.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<TrendingUp className="h-8 w-8" />}
          title="No trades yet. Add your first trade to start tracking your performance."
          description="Your dashboard will fill up with equity curves, win rate, and streaks as soon as you log a trade."
          action={<Link href="/trades/add"><Button><PlusCircle className="h-4 w-4" /> Add your first trade</Button></Link>}
        />
      </Card>
    );
  }

  const streakLabel =
    stats.currentStreak.type === 'none'
      ? '—'
      : `${stats.currentStreak.count} ${stats.currentStreak.type === 'win' ? 'win' : 'loss'}${stats.currentStreak.count === 1 ? '' : 'es'}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-100">Dashboard</h1>
          <p className="text-sm text-ink-400">Performance across {accountFilter === 'all' ? 'all accounts' : accounts.find((a) => a.id === accountFilter)?.name}.</p>
        </div>
        <Select value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)} className="w-full sm:w-56">
          <option value="all">All accounts</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total P&L" value={fmtMoney(stats.totalPnl)} tone={stats.totalPnl >= 0 ? 'profit' : 'loss'} icon={stats.totalPnl >= 0 ? TrendingUp : TrendingDown} />
        <StatCard label="Win Rate" value={`${stats.winRate}%`} tone="signal" icon={Percent} hint={`${stats.wins}W / ${stats.losses}L / ${stats.breakEven}BE`} />
        <StatCard label="Total Trades" value={String(stats.totalTrades)} icon={Target} />
        <StatCard label="Current Streak" value={streakLabel} tone={stats.currentStreak.type === 'win' ? 'profit' : stats.currentStreak.type === 'loss' ? 'loss' : 'neutral'} icon={Flame} />
        <StatCard label="Avg Win" value={fmtMoney(stats.avgWin)} tone="profit" />
        <StatCard label="Avg Loss" value={fmtMoney(stats.avgLoss)} tone="loss" />
        <StatCard label="Avg R" value={`${stats.avgR}R`} tone={stats.avgR >= 0 ? 'profit' : 'loss'} />
        <StatCard label="Accounts" value={String(accounts.length)} icon={Wallet} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Equity Curve" subtitle="Cumulative P&L over time" />
          <div className="p-4"><EquityCurve trades={filtered} /></div>
        </Card>
        <Card>
          <CardHeader title="Win vs Loss" />
          <div className="p-4"><WinLossPie wins={stats.wins} losses={stats.losses} breakEven={stats.breakEven} /></div>
        </Card>
      </div>

      <Card>
        <CardHeader title="P&L by Trade" />
        <div className="p-4"><PnLBarChart trades={filtered} /></div>
      </Card>
    </div>
  );
}
