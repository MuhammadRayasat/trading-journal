'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button, Input, Label, Select, Textarea, Banner, FieldError, fmtMoney } from '@/components/ui';
import { ChartScreenshotInput } from '@/components/trades/ChartScreenshotInput';
import { useAccounts, useStrategies } from '@/lib/hooks';
import { api, ApiError } from '@/lib/api-client';
import { calcPnl, calcRiskAmount, calcRMultiple, calcPercentGain } from '@/lib/utils/calculations';
import type { Trade, Market, Direction, TradeResult, Psychology } from '@/lib/db/types';

const MARKETS: Market[] = ['Crypto', 'Forex', 'Stocks'];
const TIMEFRAMES = ['1m', '5m', '15m', '30m', '1H', '4H', '1D', '1W'];
const PSYCHOLOGY_OPTIONS: Psychology[] = ['Calm', 'Confident', 'Fear', 'Greed', 'FOMO', 'Revenge Trading', 'Overconfidence'];

type FormState = {
  accountId: string; symbol: string; market: Market; direction: Direction;
  entryPrice: string; exitPrice: string; stopLoss: string; takeProfit: string;
  positionSize: string; leverage: string; riskPercent: string; fees: string;
  strategyId: string; timeframe: string; dateTime: string; result: TradeResult;
  notes: string; psychology: Psychology[]; psychologyNotes: string; chartScreenshotUrl: string;
};

function toLocalDateTimeInput(iso?: string) {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function initialState(trade?: Trade, defaultAccountId?: string): FormState {
  return {
    accountId: trade?.accountId ?? defaultAccountId ?? '',
    symbol: trade?.symbol ?? '',
    market: trade?.market ?? 'Crypto',
    direction: trade?.direction ?? 'Buy',
    entryPrice: trade ? String(trade.entryPrice) : '',
    exitPrice: trade ? String(trade.exitPrice) : '',
    stopLoss: trade ? String(trade.stopLoss) : '',
    takeProfit: trade ? String(trade.takeProfit) : '',
    positionSize: trade ? String(trade.positionSize) : '',
    leverage: trade ? String(trade.leverage) : '1',
    riskPercent: trade ? String(trade.riskPercent) : '1',
    fees: trade ? String(trade.fees) : '0',
    strategyId: trade?.strategyId ?? '',
    timeframe: trade?.timeframe ?? '1H',
    dateTime: toLocalDateTimeInput(trade?.dateTime),
    result: trade?.result ?? 'Win',
    notes: trade?.notes ?? '',
    psychology: trade?.psychology ?? [],
    psychologyNotes: trade?.psychologyNotes ?? '',
    chartScreenshotUrl: trade?.chartScreenshotUrl ?? '',
  };
}

export function TradeForm({ trade }: { trade?: Trade }) {
  const router = useRouter();
  const { accounts, loading: accountsLoading } = useAccounts();
  const { strategies, refresh: refreshStrategies } = useStrategies();
  const [form, setForm] = useState<FormState>(() => initialState(trade));
  const [newStrategy, setNewStrategy] = useState('');
  const [addingStrategy, setAddingStrategy] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const preview = useMemo(() => {
    const entry = Number(form.entryPrice) || 0;
    const exit = Number(form.exitPrice) || 0;
    const sl = Number(form.stopLoss) || 0;
    const size = Number(form.positionSize) || 0;
    const leverage = Number(form.leverage) || 1;
    const fees = Number(form.fees) || 0;
    const pnl = calcPnl(form.direction, entry, exit, size, fees);
    const riskAmount = calcRiskAmount(entry, sl, size);
    const rMultiple = calcRMultiple(pnl, riskAmount);
    const percentGain = calcPercentGain(pnl, entry, size, leverage);
    return { pnl, riskAmount, rMultiple, percentGain };
  }, [form.entryPrice, form.exitPrice, form.stopLoss, form.positionSize, form.leverage, form.fees, form.direction]);

  function togglePsychology(p: Psychology) {
    setForm((f) => ({
      ...f,
      psychology: f.psychology.includes(p) ? f.psychology.filter((x) => x !== p) : [...f.psychology, p],
    }));
  }

  async function addStrategy() {
    if (!newStrategy.trim()) return;
    try {
      const res = await api.post<{ strategy: { id: string } }>('/api/strategies', { name: newStrategy.trim() });
      await refreshStrategies();
      set('strategyId', res.strategy.id);
      setNewStrategy('');
      setAddingStrategy(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add strategy.');
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        entryPrice: Number(form.entryPrice),
        exitPrice: Number(form.exitPrice) || 0,
        stopLoss: Number(form.stopLoss) || 0,
        takeProfit: Number(form.takeProfit) || 0,
        positionSize: Number(form.positionSize),
        leverage: Number(form.leverage) || 1,
        riskPercent: Number(form.riskPercent) || 1,
        fees: Number(form.fees) || 0,
        dateTime: new Date(form.dateTime).toISOString(),
      };
      if (trade) {
        await api.put(`/api/trades/${trade.id}`, payload);
      } else {
        await api.post('/api/trades', payload);
      }
      router.push('/trades');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save this trade. Please check your inputs and try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {error && <Banner tone="loss">{error}</Banner>}

      {/* Live preview */}
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-ink-700 bg-ink-900/60 p-4 sm:grid-cols-4">
        <PreviewStat label="P&L" value={fmtMoney(preview.pnl)} tone={preview.pnl >= 0 ? 'profit' : 'loss'} />
        <PreviewStat label="Risk Amount" value={fmtMoney(preview.riskAmount)} tone="neutral" />
        <PreviewStat label="R Multiple" value={`${preview.rMultiple}R`} tone={preview.rMultiple >= 0 ? 'profit' : 'loss'} />
        <PreviewStat label="% Gain/Loss" value={`${preview.percentGain}%`} tone={preview.percentGain >= 0 ? 'profit' : 'loss'} />
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="accountId">Trading Account</Label>
          <Select id="accountId" value={form.accountId} onChange={(e) => set('accountId', e.target.value)} required disabled={accountsLoading}>
            <option value="" disabled>Select account</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="symbol">Asset / Symbol</Label>
          <Input id="symbol" value={form.symbol} onChange={(e) => set('symbol', e.target.value.toUpperCase())} placeholder="BTCUSDT" required />
        </div>
        <div>
          <Label htmlFor="market">Market</Label>
          <Select id="market" value={form.market} onChange={(e) => set('market', e.target.value as Market)}>
            {MARKETS.map((m) => <option key={m} value={m}>{m}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="direction">Buy / Sell</Label>
          <div className="flex gap-2">
            {(['Buy', 'Sell'] as Direction[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => set('direction', d)}
                className={`flex-1 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                  form.direction === d
                    ? d === 'Buy' ? 'border-profit/40 bg-profit-bg text-profit' : 'border-loss/40 bg-loss-bg text-loss'
                    : 'border-ink-600 text-ink-300 hover:border-ink-500'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div><Label htmlFor="entryPrice">Entry Price</Label><Input id="entryPrice" type="number" step="any" value={form.entryPrice} onChange={(e) => set('entryPrice', e.target.value)} required /></div>
        <div><Label htmlFor="exitPrice">Exit Price</Label><Input id="exitPrice" type="number" step="any" value={form.exitPrice} onChange={(e) => set('exitPrice', e.target.value)} /></div>
        <div><Label htmlFor="stopLoss">Stop Loss</Label><Input id="stopLoss" type="number" step="any" value={form.stopLoss} onChange={(e) => set('stopLoss', e.target.value)} /></div>
        <div><Label htmlFor="takeProfit">Take Profit</Label><Input id="takeProfit" type="number" step="any" value={form.takeProfit} onChange={(e) => set('takeProfit', e.target.value)} /></div>
        <div><Label htmlFor="positionSize">Position Size</Label><Input id="positionSize" type="number" step="any" value={form.positionSize} onChange={(e) => set('positionSize', e.target.value)} required /></div>
        <div><Label htmlFor="leverage">Leverage</Label><Input id="leverage" type="number" step="any" min={1} value={form.leverage} onChange={(e) => set('leverage', e.target.value)} /></div>
        <div><Label htmlFor="riskPercent">Risk %</Label><Input id="riskPercent" type="number" step="any" value={form.riskPercent} onChange={(e) => set('riskPercent', e.target.value)} /></div>
        <div><Label htmlFor="fees">Fees</Label><Input id="fees" type="number" step="any" value={form.fees} onChange={(e) => set('fees', e.target.value)} /></div>
        <div>
          <Label htmlFor="result">Trade Result</Label>
          <Select id="result" value={form.result} onChange={(e) => set('result', e.target.value as TradeResult)}>
            <option value="Win">Win</option>
            <option value="Loss">Loss</option>
            <option value="Break Even">Break Even</option>
          </Select>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="strategyId">Strategy</Label>
          {addingStrategy ? (
            <div className="flex gap-2">
              <Input autoFocus value={newStrategy} onChange={(e) => setNewStrategy(e.target.value)} placeholder="New strategy name" />
              <Button type="button" variant="secondary" onClick={addStrategy}>Add</Button>
            </div>
          ) : (
            <Select id="strategyId" value={form.strategyId} onChange={(e) => e.target.value === '__new' ? setAddingStrategy(true) : set('strategyId', e.target.value)}>
              <option value="">No strategy</option>
              {strategies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              <option value="__new">+ Add new strategy…</option>
            </Select>
          )}
        </div>
        <div>
          <Label htmlFor="timeframe">Timeframe</Label>
          <Select id="timeframe" value={form.timeframe} onChange={(e) => set('timeframe', e.target.value)}>
            {TIMEFRAMES.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="dateTime">Date & Time</Label>
          <Input id="dateTime" type="datetime-local" value={form.dateTime} onChange={(e) => set('dateTime', e.target.value)} required />
        </div>
      </section>

      <section>
        <Label htmlFor="notes">Trade Notes</Label>
        <Textarea id="notes" rows={3} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Setup, context, execution quality…" />
      </section>

      <section className="rounded-xl border border-ink-700 p-4">
        <Label>Trading Psychology</Label>
        <div className="flex flex-wrap gap-2">
          {PSYCHOLOGY_OPTIONS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => togglePsychology(p)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                form.psychology.includes(p) ? 'border-signal/40 bg-signal-bg text-signal' : 'border-ink-600 text-ink-300 hover:border-ink-500'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="mt-3">
          <Label htmlFor="psychologyNotes">What was I thinking before entering this trade? Did I follow my trading plan?</Label>
          <Textarea id="psychologyNotes" rows={3} value={form.psychologyNotes} onChange={(e) => set('psychologyNotes', e.target.value)} />
        </div>
      </section>

      <section>
        <Label>Chart Screenshot</Label>
        <ChartScreenshotInput value={form.chartScreenshotUrl} onChange={(v) => set('chartScreenshotUrl', v)} />
      </section>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
        <Button type="submit" loading={saving}>{trade ? 'Save changes' : 'Add trade'}</Button>
      </div>
    </form>
  );
}

function PreviewStat({ label, value, tone }: { label: string; value: string; tone: 'profit' | 'loss' | 'neutral' }) {
  const color = tone === 'profit' ? 'text-profit' : tone === 'loss' ? 'text-loss' : 'text-ink-100';
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{label}</p>
      <p className={`mt-0.5 font-mono text-lg font-semibold tabular-figures ${color}`}>{value}</p>
    </div>
  );
}
