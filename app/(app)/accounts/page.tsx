'use client';

import { useMemo, useState } from 'react';
import { Wallet, PlusCircle, Pencil, Archive, Trash2 } from 'lucide-react';
import { useAccounts, useTrades } from '@/lib/hooks';
import { computeStats } from '@/lib/utils/calculations';
import { api, ApiError } from '@/lib/api-client';
import { Card, CardHeader, Button, Input, Label, Select, Modal, Banner, EmptyState, Skeleton, fmtMoney } from '@/components/ui';
import type { TradingAccount } from '@/lib/db/types';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'PKR', 'INR', 'AUD', 'CAD'];

export default function AccountsPage() {
  const { accounts, loading, refresh } = useAccounts();
  const { trades } = useTrades();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TradingAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TradingAccount | null>(null);

  const statsByAccount = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeStats>>();
    for (const a of accounts) {
      map.set(a.id, computeStats(trades.filter((t) => t.accountId === a.id)));
    }
    return map;
  }, [accounts, trades]);

  if (loading) return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40" />)}</div>;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-100">Trading Accounts</h1>
          <p className="text-sm text-ink-400">Each account tracks its own trades and statistics.</p>
        </div>
        <Button onClick={() => { setEditing(null); setModalOpen(true); }}><PlusCircle className="h-4 w-4" /> New Account</Button>
      </div>

      {accounts.length === 0 ? (
        <Card><EmptyState icon={<Wallet className="h-8 w-8" />} title="No accounts yet." description="Create one to start logging trades — e.g. Binance, Bybit, Exness, Demo Account, Prop Firm." action={<Button onClick={() => setModalOpen(true)}><PlusCircle className="h-4 w-4" /> Create account</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((a) => {
            const s = statsByAccount.get(a.id);
            return (
              <Card key={a.id} className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-display text-base font-semibold text-ink-100">{a.name}</p>
                    <p className="text-xs text-ink-400">{a.broker || 'No broker set'} · {a.currency}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditing(a); setModalOpen(true); }} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-800 hover:text-signal" aria-label="Edit account"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => setDeleteTarget(a)} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-800 hover:text-loss" aria-label="Delete account"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                  <div><p className="text-[11px] uppercase text-ink-500">P&L</p><p className={`font-mono text-sm font-semibold ${(s?.totalPnl ?? 0) >= 0 ? 'text-profit' : 'text-loss'}`}>{fmtMoney(s?.totalPnl ?? 0)}</p></div>
                  <div><p className="text-[11px] uppercase text-ink-500">Win Rate</p><p className="font-mono text-sm font-semibold text-signal">{s?.winRate ?? 0}%</p></div>
                  <div><p className="text-[11px] uppercase text-ink-500">Trades</p><p className="font-mono text-sm font-semibold text-ink-100">{s?.totalTrades ?? 0}</p></div>
                </div>
                <p className="mt-4 text-xs text-ink-500">Starting balance: {fmtMoney(a.startingBalance, a.currency)}</p>
              </Card>
            );
          })}
        </div>
      )}

      <AccountModal key={`${modalOpen}-${editing?.id ?? 'new'}`} open={modalOpen} account={editing} onClose={() => setModalOpen(false)} onSaved={() => { setModalOpen(false); refresh(); }} />

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete account?">
        <p className="text-sm text-ink-300">
          This removes &ldquo;{deleteTarget?.name}&rdquo; from your accounts list. Trades already logged against it are kept but will show as an unknown account.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={async () => {
            if (!deleteTarget) return;
            await api.del(`/api/accounts/${deleteTarget.id}`);
            setDeleteTarget(null);
            refresh();
          }}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}

function AccountModal({ open, account, onClose, onSaved }: { open: boolean; account: TradingAccount | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(account?.name ?? '');
  const [broker, setBroker] = useState(account?.broker ?? '');
  const [startingBalance, setStartingBalance] = useState(String(account?.startingBalance ?? 10000));
  const [currency, setCurrency] = useState(account?.currency ?? 'USD');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function onSubmit() {
    setError('');
    setSaving(true);
    try {
      const payload = { name, broker, startingBalance: Number(startingBalance) || 0, currency };
      if (account) await api.put(`/api/accounts/${account.id}`, payload);
      else await api.post('/api/accounts', payload);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save this account.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={account ? 'Edit Account' : 'New Account'}>
      <div className="space-y-4">
        {error && <Banner tone="loss">{error}</Banner>}
        <div>
          <Label htmlFor="accName">Account Name</Label>
          <Input id="accName" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Binance, Prop Firm, Demo Account" />
        </div>
        <div>
          <Label htmlFor="accBroker">Broker</Label>
          <Input id="accBroker" value={broker} onChange={(e) => setBroker(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="accBalance">Starting Balance</Label>
            <Input id="accBalance" type="number" step="any" value={startingBalance} onChange={(e) => setStartingBalance(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="accCurrency">Currency</Label>
            <Select id="accCurrency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={onSubmit} loading={saving} disabled={!name.trim()}>{account ? 'Save' : 'Create'}</Button>
        </div>
      </div>
    </Modal>
  );
}
