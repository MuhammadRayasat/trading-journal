'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { ArrowLeft, Pencil } from 'lucide-react';
import { api, ApiError } from '@/lib/api-client';
import { useAccounts, useStrategies } from '@/lib/hooks';
import { Card, CardHeader, Badge, Skeleton, Banner, Button, fmtMoney, pnlTone } from '@/components/ui';
import { TradeForm } from '@/components/trades/TradeForm';
import type { Trade } from '@/lib/db/types';

export default function TradeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { accounts } = useAccounts();
  const { strategies } = useStrategies();

  const [trade, setTrade] = useState<Trade | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(params.get('edit') === '1');

  useEffect(() => {
    api.get<{ trade: Trade }>(`/api/trades/${id}`)
      .then((res) => setTrade(res.trade))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load this trade.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-40" /><Skeleton className="h-64" /></div>;
  }
  if (error || !trade) {
    return <Banner tone="loss">{error || 'Trade not found.'}</Banner>;
  }

  if (editing) {
    return (
      <div className="max-w-3xl">
        <button onClick={() => setEditing(false)} className="mb-4 flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-100">
          <ArrowLeft className="h-4 w-4" /> Back to trade
        </button>
        <h1 className="font-display text-xl font-semibold text-ink-100">Edit Trade</h1>
        <div className="mt-6"><TradeForm trade={trade} /></div>
      </div>
    );
  }

  const account = accounts.find((a) => a.id === trade.accountId);
  const strategy = strategies.find((s) => s.id === trade.strategyId);

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/trades" className="mb-2 flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-100">
            <ArrowLeft className="h-4 w-4" /> Back to trades
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-semibold text-ink-100">{trade.symbol}</h1>
            <Badge tone={trade.direction === 'Buy' ? 'profit' : 'loss'}>{trade.direction}</Badge>
            <Badge tone={pnlTone(trade.result === 'Win' ? 1 : trade.result === 'Loss' ? -1 : 0)}>{trade.result}</Badge>
          </div>
          <p className="mt-1 text-sm text-ink-400">{format(new Date(trade.dateTime), 'MMMM d, yyyy · h:mm a')} · {account?.name ?? 'Unknown account'}</p>
        </div>
        <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /> Edit</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="P&L" value={fmtMoney(trade.pnl)} tone={trade.pnl >= 0 ? 'text-profit' : 'text-loss'} />
        <Metric label="R Multiple" value={`${trade.rMultiple}R`} tone={trade.rMultiple >= 0 ? 'text-profit' : 'text-loss'} />
        <Metric label="Risk Amount" value={fmtMoney(trade.riskAmount)} tone="text-ink-100" />
        <Metric label="% Gain/Loss" value={`${trade.percentGain}%`} tone={trade.percentGain >= 0 ? 'text-profit' : 'text-loss'} />
      </div>

      <Card>
        <CardHeader title="Entry / Exit Details" />
        <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
          <Field label="Entry Price" value={trade.entryPrice} />
          <Field label="Exit Price" value={trade.exitPrice} />
          <Field label="Stop Loss" value={trade.stopLoss} />
          <Field label="Take Profit" value={trade.takeProfit} />
          <Field label="Position Size" value={trade.positionSize} />
          <Field label="Leverage" value={`${trade.leverage}x`} />
          <Field label="Risk %" value={`${trade.riskPercent}%`} />
          <Field label="Fees" value={fmtMoney(trade.fees)} />
          <Field label="Market" value={trade.market} />
          <Field label="Timeframe" value={trade.timeframe} />
          <Field label="Strategy" value={strategy?.name ?? '—'} />
        </div>
      </Card>

      {trade.notes && (
        <Card>
          <CardHeader title="Trade Notes" />
          <p className="whitespace-pre-wrap p-5 text-sm text-ink-300">{trade.notes}</p>
        </Card>
      )}

      {(trade.psychology.length > 0 || trade.psychologyNotes) && (
        <Card>
          <CardHeader title="Trading Psychology" />
          <div className="space-y-3 p-5">
            <div className="flex flex-wrap gap-2">
              {trade.psychology.map((p) => <Badge key={p} tone="signal">{p}</Badge>)}
            </div>
            {trade.psychologyNotes && <p className="whitespace-pre-wrap text-sm text-ink-300">{trade.psychologyNotes}</p>}
          </div>
        </Card>
      )}

      {trade.chartScreenshotUrl && (
        <Card>
          <CardHeader title="Chart Screenshot" />
          <div className="p-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={trade.chartScreenshotUrl} alt={`${trade.symbol} chart`} className="max-h-[480px] rounded-lg border border-ink-600" />
          </div>
        </Card>
      )}
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-850/80 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</p>
      <p className={`mt-1 font-mono text-xl font-semibold tabular-figures ${tone}`}>{value}</p>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</p>
      <p className="mt-0.5 font-mono text-sm text-ink-100 tabular-figures">{value}</p>
    </div>
  );
}
