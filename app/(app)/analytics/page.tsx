'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { BarChart3, PlusCircle } from 'lucide-react';
import { useTrades, useStrategies } from '@/lib/hooks';
import { computeStats, round2 } from '@/lib/utils/calculations';
import { Card, CardHeader, Button, EmptyState, Skeleton, fmtMoney } from '@/components/ui';
import { StatCard } from '@/components/dashboard/StatCard';
import { BreakdownBarChart } from '@/components/charts';
import type { Trade } from '@/lib/db/types';

function groupBy(trades: Trade[], keyFn: (t: Trade) => string) {
  const map = new Map<string, { pnl: number; count: number; wins: number }>();
  for (const t of trades) {
    const key = keyFn(t) || 'Unspecified';
    const entry = map.get(key) ?? { pnl: 0, count: 0, wins: 0 };
    entry.pnl = round2(entry.pnl + t.pnl);
    entry.count += 1;
    if (t.result === 'Win') entry.wins += 1;
    map.set(key, entry);
  }
  return Array.from(map.entries())
    .map(([label, v]) => ({ label, pnl: v.pnl, count: v.count, winRate: v.count ? round2((v.wins / v.count) * 100) : 0 }))
    .sort((a, b) => b.pnl - a.pnl);
}

export default function AnalyticsPage() {
  const { trades, loading } = useTrades();
  const { strategies } = useStrategies();
  const strategyName = (id: string) => strategies.find((s) => s.id === id)?.name || 'No strategy';

  const stats = useMemo(() => computeStats(trades), [trades]);
  const byStrategy = useMemo(() => groupBy(trades, (t) => strategyName(t.strategyId)), [trades, strategies]);
  const bySymbol = useMemo(() => groupBy(trades, (t) => t.symbol), [trades]);
  const byMarket = useMemo(() => groupBy(trades, (t) => t.market), [trades]);
  const byDirection = useMemo(() => groupBy(trades, (t) => t.direction), [trades]);

  if (loading) {
    return <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>;
  }

  if (trades.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<BarChart3 className="h-8 w-8" />}
          title="No trades yet. Add your first trade to start tracking your performance."
          action={<Link href="/trades/add"><Button><PlusCircle className="h-4 w-4" /> Add your first trade</Button></Link>}
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-semibold text-ink-100">Analytics</h1>
        <p className="text-sm text-ink-400">Where your edge actually comes from.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Win Rate" value={`${stats.winRate}%`} tone="signal" />
        <StatCard label="Profit Factor" value={stats.profitFactor === Infinity ? '∞' : String(stats.profitFactor)} tone="signal" />
        <StatCard label="Total P&L" value={fmtMoney(stats.totalPnl)} tone={stats.totalPnl >= 0 ? 'profit' : 'loss'} />
        <StatCard label="Avg R" value={`${stats.avgR}R`} tone={stats.avgR >= 0 ? 'profit' : 'loss'} />
        <StatCard label="Avg Win" value={fmtMoney(stats.avgWin)} tone="profit" />
        <StatCard label="Avg Loss" value={fmtMoney(stats.avgLoss)} tone="loss" />
        <StatCard label="Best Trade" value={fmtMoney(stats.bestTrade)} tone="profit" />
        <StatCard label="Worst Trade" value={fmtMoney(stats.worstTrade)} tone="loss" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="By Strategy" subtitle="P&L contribution" />
          <div className="p-4"><BreakdownBarChart data={byStrategy.map((s) => ({ label: s.label, pnl: s.pnl }))} /></div>
        </Card>
        <Card>
          <CardHeader title="By Symbol" subtitle="P&L contribution" />
          <div className="p-4"><BreakdownBarChart data={bySymbol.slice(0, 10).map((s) => ({ label: s.label, pnl: s.pnl }))} /></div>
        </Card>
        <Card>
          <CardHeader title="By Market" />
          <div className="p-4"><BreakdownBarChart data={byMarket.map((s) => ({ label: s.label, pnl: s.pnl }))} /></div>
        </Card>
        <Card>
          <CardHeader title="Buy vs Sell" />
          <div className="p-4"><BreakdownBarChart data={byDirection.map((s) => ({ label: s.label, pnl: s.pnl }))} /></div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Strategy Detail" />
        <div className="overflow-x-auto p-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-700 text-left text-xs uppercase tracking-wide text-ink-400">
                <th className="px-4 py-3 font-medium">Strategy</th>
                <th className="px-4 py-3 font-medium text-right">Trades</th>
                <th className="px-4 py-3 font-medium text-right">Win Rate</th>
                <th className="px-4 py-3 font-medium text-right">P&L</th>
              </tr>
            </thead>
            <tbody>
              {byStrategy.map((s) => (
                <tr key={s.label} className="border-b border-ink-800">
                  <td className="px-4 py-3 text-ink-100">{s.label}</td>
                  <td className="px-4 py-3 text-right font-mono text-ink-300">{s.count}</td>
                  <td className="px-4 py-3 text-right font-mono text-ink-300">{s.winRate}%</td>
                  <td className={`px-4 py-3 text-right font-mono font-semibold ${s.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>{fmtMoney(s.pnl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
