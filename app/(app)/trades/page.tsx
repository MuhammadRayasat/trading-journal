'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ArrowUpDown, Eye, Pencil, Trash2, PlusCircle, ListOrdered, Download } from 'lucide-react';
import { useTrades, useAccounts, useStrategies } from '@/lib/hooks';
import { api, ApiError } from '@/lib/api-client';
import { Card, Button, Input, Select, Badge, EmptyState, Skeleton, Modal, Banner, fmtMoney, pnlTone } from '@/components/ui';
import type { Trade } from '@/lib/db/types';
import { format } from 'date-fns';

type SortKey = 'dateTime' | 'symbol' | 'pnl';

export default function TradesPage() {
  const { trades, loading, error, refresh } = useTrades();
  const { accounts } = useAccounts();
  const { strategies } = useStrategies();
  const router = useRouter();

  const [search, setSearch] = useState('');
  const [market, setMarket] = useState('all');
  const [direction, setDirection] = useState('all');
  const [result, setResult] = useState('all');
  const [strategyId, setStrategyId] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('dateTime');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [deleteTarget, setDeleteTarget] = useState<Trade | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const strategyName = (id: string) => strategies.find((s) => s.id === id)?.name ?? '—';
  const accountName = (id: string) => accounts.find((a) => a.id === id)?.name ?? '—';

  const filtered = useMemo(() => {
    let list = trades.filter((t) => {
      if (search && !t.symbol.toLowerCase().includes(search.toLowerCase())) return false;
      if (market !== 'all' && t.market !== market) return false;
      if (direction !== 'all' && t.direction !== direction) return false;
      if (result !== 'all' && t.result !== result) return false;
      if (strategyId !== 'all' && t.strategyId !== strategyId) return false;
      if (from && new Date(t.dateTime) < new Date(from)) return false;
      if (to && new Date(t.dateTime) > new Date(to)) return false;
      return true;
    });
    list = list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'dateTime') cmp = new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime();
      else if (sortKey === 'symbol') cmp = a.symbol.localeCompare(b.symbol);
      else cmp = a.pnl - b.pnl;
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [trades, search, market, direction, result, strategyId, from, to, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('desc'); }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.del(`/api/trades/${deleteTarget.id}`);
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Could not delete this trade.');
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-100">Trade History</h1>
          <p className="text-sm text-ink-400">{filtered.length} of {trades.length} trades</p>
        </div>
        <div className="flex gap-2">
          <a href="/api/export"><Button variant="secondary"><Download className="h-4 w-4" /> Export CSV</Button></a>
          <Link href="/trades/add"><Button><PlusCircle className="h-4 w-4" /> Add Trade</Button></Link>
        </div>
      </div>

      {error && <Banner tone="loss">{error}</Banner>}

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <Input placeholder="Search symbol…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={market} onChange={(e) => setMarket(e.target.value)}>
            <option value="all">All markets</option>
            <option value="Crypto">Crypto</option>
            <option value="Forex">Forex</option>
            <option value="Stocks">Stocks</option>
          </Select>
          <Select value={direction} onChange={(e) => setDirection(e.target.value)}>
            <option value="all">Buy & Sell</option>
            <option value="Buy">Buy</option>
            <option value="Sell">Sell</option>
          </Select>
          <Select value={result} onChange={(e) => setResult(e.target.value)}>
            <option value="all">All results</option>
            <option value="Win">Win</option>
            <option value="Loss">Loss</option>
            <option value="Break Even">Break Even</option>
          </Select>
          <Select value={strategyId} onChange={(e) => setStrategyId(e.target.value)}>
            <option value="all">All strategies</option>
            {strategies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <div className="flex gap-2 lg:col-span-3">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
          </div>
        </div>
      </Card>

      {trades.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ListOrdered className="h-8 w-8" />}
            title="No trades yet. Add your first trade to start tracking your performance."
            action={<Link href="/trades/add"><Button><PlusCircle className="h-4 w-4" /> Add your first trade</Button></Link>}
          />
        </Card>
      ) : filtered.length === 0 ? (
        <Card><EmptyState title="No trades match your filters." description="Try widening your search or clearing a filter." /></Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-ink-700 text-left text-xs uppercase tracking-wide text-ink-400">
                <Th onClick={() => toggleSort('dateTime')}>Date</Th>
                <Th onClick={() => toggleSort('symbol')}>Symbol</Th>
                <th className="px-4 py-3 font-medium">Account</th>
                <th className="px-4 py-3 font-medium">Side</th>
                <th className="px-4 py-3 font-medium text-right">Entry</th>
                <th className="px-4 py-3 font-medium text-right">Exit</th>
                <th className="px-4 py-3 font-medium text-right">SL</th>
                <th className="px-4 py-3 font-medium text-right">TP</th>
                <th className="px-4 py-3 font-medium">Strategy</th>
                <Th onClick={() => toggleSort('pnl')} align="right">P&L</Th>
                <th className="px-4 py-3 font-medium">Result</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id} className="border-b border-ink-800 hover:bg-ink-800/40">
                  <td className="whitespace-nowrap px-4 py-3 text-ink-300">{format(new Date(t.dateTime), 'MMM d, yyyy')}</td>
                  <td className="px-4 py-3 font-medium text-ink-100">{t.symbol}</td>
                  <td className="px-4 py-3 text-ink-400">{accountName(t.accountId)}</td>
                  <td className="px-4 py-3"><Badge tone={t.direction === 'Buy' ? 'profit' : 'loss'}>{t.direction}</Badge></td>
                  <td className="px-4 py-3 text-right font-mono tabular-figures text-ink-300">{t.entryPrice}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-figures text-ink-300">{t.exitPrice}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-figures text-ink-500">{t.stopLoss}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-figures text-ink-500">{t.takeProfit}</td>
                  <td className="px-4 py-3 text-ink-400">{strategyName(t.strategyId)}</td>
                  <td className={`px-4 py-3 text-right font-mono tabular-figures font-semibold ${t.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>{fmtMoney(t.pnl)}</td>
                  <td className="px-4 py-3"><Badge tone={pnlTone(t.result === 'Win' ? 1 : t.result === 'Loss' ? -1 : 0)}>{t.result}</Badge></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => router.push(`/trades/${t.id}`)} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-700 hover:text-ink-100" aria-label="View trade"><Eye className="h-4 w-4" /></button>
                      <button onClick={() => router.push(`/trades/${t.id}?edit=1`)} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-700 hover:text-signal" aria-label="Edit trade"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDeleteTarget(t)} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-700 hover:text-loss" aria-label="Delete trade"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete trade?">
        <p className="text-sm text-ink-300">
          This will permanently delete the {deleteTarget?.symbol} trade from {deleteTarget ? format(new Date(deleteTarget.dateTime), 'MMM d, yyyy') : ''}. This can&apos;t be undone.
        </p>
        {deleteError && <div className="mt-3"><Banner tone="loss">{deleteError}</Banner></div>}
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}

function Th({ children, onClick, align = 'left' }: { children: React.ReactNode; onClick: () => void; align?: 'left' | 'right' }) {
  return (
    <th className={`px-4 py-3 font-medium ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <button onClick={onClick} className={`inline-flex items-center gap-1 hover:text-ink-100 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        {children} <ArrowUpDown className="h-3 w-3" />
      </button>
    </th>
  );
}
