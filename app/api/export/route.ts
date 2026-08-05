import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';

const COLUMNS: (keyof import('@/lib/db/types').Trade)[] = [
  'accountId', 'strategyId', 'dateTime', 'symbol', 'market', 'direction', 'entryPrice', 'exitPrice',
  'stopLoss', 'takeProfit', 'positionSize', 'leverage', 'riskPercent', 'fees',
  'timeframe', 'result', 'pnl', 'riskAmount', 'rMultiple', 'percentGain', 'notes',
];

function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const trades = await db.listTrades(userId);
  trades.sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

  const header = COLUMNS.join(',');
  const rows = trades.map((t) => COLUMNS.map((c) => csvEscape(t[c])).join(','));
  const csv = [header, ...rows].join('\n');

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="trades-export-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
