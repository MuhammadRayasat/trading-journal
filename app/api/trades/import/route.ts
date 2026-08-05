import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';
import { parseCsv, rowsToObjects } from '@/lib/utils/csv';
import { calcPnl, calcRiskAmount, calcRMultiple, calcPercentGain } from '@/lib/utils/calculations';
import type { Direction, Market, TradeResult } from '@/lib/db/types';

const VALID_MARKETS: Market[] = ['Crypto', 'Forex', 'Stocks'];
const VALID_DIRECTIONS: Direction[] = ['Buy', 'Sell'];
const VALID_RESULTS: TradeResult[] = ['Win', 'Loss', 'Break Even'];

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  let body: { csv?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  if (!body.csv || typeof body.csv !== 'string') {
    return NextResponse.json({ error: 'No CSV content provided.' }, { status: 400 });
  }

  const accounts = await db.listAccounts(userId);
  const accountIds = new Set(accounts.map((a) => a.id));
  const fallbackAccountId = accounts[0]?.id;

  const rows = rowsToObjects(parseCsv(body.csv));
  let imported = 0;
  const errors: string[] = [];

  for (const [i, row] of rows.entries()) {
    const lineNo = i + 2; // account for header row
    const market = VALID_MARKETS.includes(row.market as Market) ? (row.market as Market) : null;
    const direction = VALID_DIRECTIONS.includes(row.direction as Direction) ? (row.direction as Direction) : null;
    const result = VALID_RESULTS.includes(row.result as TradeResult) ? (row.result as TradeResult) : 'Break Even';
    const entryPrice = Number(row.entryPrice);
    const positionSize = Number(row.positionSize);

    if (!row.symbol || !market || !direction || !Number.isFinite(entryPrice) || !Number.isFinite(positionSize)) {
      errors.push(`Row ${lineNo}: missing or invalid required fields (symbol, market, direction, entryPrice, positionSize).`);
      continue;
    }

    const accountId = accountIds.has(row.accountId) ? row.accountId : fallbackAccountId;
    if (!accountId) {
      errors.push(`Row ${lineNo}: no trading account available to attach this trade to.`);
      continue;
    }

    const exitPrice = Number(row.exitPrice) || 0;
    const stopLoss = Number(row.stopLoss) || 0;
    const takeProfit = Number(row.takeProfit) || 0;
    const leverage = Number(row.leverage) || 1;
    const fees = Number(row.fees) || 0;
    const riskPercent = Number(row.riskPercent) || 1;
    const dateTime = row.dateTime && !isNaN(Date.parse(row.dateTime)) ? new Date(row.dateTime).toISOString() : new Date().toISOString();

    const pnl = calcPnl(direction, entryPrice, exitPrice, positionSize, fees);
    const riskAmount = calcRiskAmount(entryPrice, stopLoss, positionSize);
    const rMultiple = calcRMultiple(pnl, riskAmount);
    const percentGain = calcPercentGain(pnl, entryPrice, positionSize, leverage);

    try {
      await db.createTrade({
        userId,
        accountId,
        symbol: row.symbol.toUpperCase(),
        market,
        direction,
        entryPrice,
        exitPrice,
        stopLoss,
        takeProfit,
        positionSize,
        leverage,
        riskPercent,
        fees,
        strategyId: row.strategyId ?? '',
        timeframe: row.timeframe ?? '',
        dateTime,
        result,
        notes: row.notes ?? '',
        psychology: [],
        psychologyNotes: '',
        chartScreenshotUrl: '',
        pnl,
        riskAmount,
        rMultiple,
        percentGain,
      });
      imported++;
    } catch {
      errors.push(`Row ${lineNo}: failed to save.`);
    }
  }

  return NextResponse.json({ imported, skipped: errors.length, errors: errors.slice(0, 20) });
}
