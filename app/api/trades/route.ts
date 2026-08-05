import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';
import { tradeSchema } from '@/lib/utils/validation';
import { calcPnl, calcRiskAmount, calcRMultiple, calcPercentGain } from '@/lib/utils/calculations';

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  try {
    const trades = await db.listTrades(userId);
    trades.sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
    return NextResponse.json({ trades });
  } catch (err) {
    console.error('list trades error', err);
    return NextResponse.json({ error: 'Could not load trades. Please try again.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = tradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid trade data.' }, { status: 400 });
  }
  const data = parsed.data;

  const pnl = calcPnl(data.direction, data.entryPrice, data.exitPrice, data.positionSize, data.fees);
  const riskAmount = calcRiskAmount(data.entryPrice, data.stopLoss, data.positionSize);
  const rMultiple = calcRMultiple(pnl, riskAmount);
  const percentGain = calcPercentGain(pnl, data.entryPrice, data.positionSize, data.leverage);

  try {
    const trade = await db.createTrade({
      userId,
      ...data,
      pnl,
      riskAmount,
      rMultiple,
      percentGain,
    });
    return NextResponse.json({ trade }, { status: 201 });
  } catch (err) {
    console.error('create trade error', err);
    return NextResponse.json({ error: 'Could not save the trade. Please try again.' }, { status: 500 });
  }
}
