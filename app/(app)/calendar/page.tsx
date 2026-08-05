'use client';

import { useMemo, useState } from 'react';
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  format, isSameMonth, isSameDay, addMonths, subMonths, isToday,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTrades } from '@/lib/hooks';
import { Card, Skeleton, Modal, Badge, fmtMoney, pnlTone } from '@/components/ui';
import { round2 } from '@/lib/utils/calculations';
import { clsx } from 'clsx';

export default function CalendarPage() {
  const { trades, loading } = useTrades();
  const [cursor, setCursor] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const dayMap = useMemo(() => {
    const map = new Map<string, { pnl: number; count: number }>();
    for (const t of trades) {
      const key = format(new Date(t.dateTime), 'yyyy-MM-dd');
      const entry = map.get(key) ?? { pnl: 0, count: 0 };
      entry.pnl = round2(entry.pnl + t.pnl);
      entry.count += 1;
      map.set(key, entry);
    }
    return map;
  }, [trades]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor));
    const end = endOfWeek(endOfMonth(cursor));
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const monthTotal = useMemo(() => {
    let total = 0;
    for (const d of days) {
      if (!isSameMonth(d, cursor)) continue;
      total += dayMap.get(format(d, 'yyyy-MM-dd'))?.pnl ?? 0;
    }
    return round2(total);
  }, [days, dayMap, cursor]);

  const selectedTrades = selectedDay
    ? trades.filter((t) => isSameDay(new Date(t.dateTime), selectedDay)).sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())
    : [];

  if (loading) return <Skeleton className="h-96" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-100">Trading Calendar</h1>
          <p className="text-sm text-ink-400">
            {format(cursor, 'MMMM yyyy')} · <span className={monthTotal >= 0 ? 'text-profit' : 'text-loss'}>{fmtMoney(monthTotal)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setCursor((c) => subMonths(c, 1))} className="rounded-md border border-ink-600 p-2 text-ink-300 hover:bg-ink-800"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => setCursor(new Date())} className="rounded-md border border-ink-600 px-3 py-2 text-xs font-medium text-ink-300 hover:bg-ink-800">Today</button>
          <button onClick={() => setCursor((c) => addMonths(c, 1))} className="rounded-md border border-ink-600 p-2 text-ink-300 hover:bg-ink-800"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      <Card className="p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium uppercase tracking-wide text-ink-500 sm:gap-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="py-1">{d}</div>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1.5 sm:gap-2">
          {days.map((d) => {
            const key = format(d, 'yyyy-MM-dd');
            const entry = dayMap.get(key);
            const inMonth = isSameMonth(d, cursor);
            const hasTrades = !!entry && entry.count > 0;
            return (
              <button
                key={key}
                onClick={() => hasTrades && setSelectedDay(d)}
                disabled={!hasTrades}
                className={clsx(
                  'flex aspect-square flex-col items-center justify-center rounded-lg border p-1 text-xs transition-colors sm:aspect-[4/3]',
                  !inMonth && 'opacity-30',
                  hasTrades ? 'cursor-pointer' : 'cursor-default',
                  entry ? (entry.pnl > 0 ? 'border-profit/30 bg-profit-bg' : entry.pnl < 0 ? 'border-loss/30 bg-loss-bg' : 'border-ink-600 bg-ink-800') : 'border-ink-700',
                  isToday(d) && 'ring-1 ring-signal'
                )}
              >
                <span className={clsx('font-mono', isToday(d) ? 'text-signal' : 'text-ink-300')}>{format(d, 'd')}</span>
                {entry && (
                  <span className={clsx('mt-0.5 hidden font-mono text-[10px] font-semibold tabular-figures sm:block', entry.pnl >= 0 ? 'text-profit' : 'text-loss')}>
                    {fmtMoney(entry.pnl).replace('.00', '')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-ink-400">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-profit" /> Profit</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-loss" /> Loss</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-ink-700" /> No trades</span>
        </div>
      </Card>

      <Modal open={!!selectedDay} onClose={() => setSelectedDay(null)} title={selectedDay ? format(selectedDay, 'MMMM d, yyyy') : ''} wide>
        <div className="space-y-3">
          {selectedTrades.map((t) => (
            <div key={t.id} className="flex items-center justify-between rounded-lg border border-ink-700 px-3 py-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-ink-100">{t.symbol}</span>
                  <Badge tone={t.direction === 'Buy' ? 'profit' : 'loss'}>{t.direction}</Badge>
                  <Badge tone={pnlTone(t.result === 'Win' ? 1 : t.result === 'Loss' ? -1 : 0)}>{t.result}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-ink-400">{format(new Date(t.dateTime), 'h:mm a')}</p>
              </div>
              <span className={`font-mono text-sm font-semibold ${t.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>{fmtMoney(t.pnl)}</span>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
