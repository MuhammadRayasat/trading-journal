import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';
import { tradeSchema } from '@/lib/utils/validation';
import { calcPnl, calcRiskAmount, calcRMultiple, calcPercentGain } from '@/lib/utils/calculations';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const trade = await db.getTrade(params.id, userId);
  if (!trade) return NextResponse.json({ error: 'Trade not found.' }, { status: 404 });
  return NextResponse.json({ trade });
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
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
    const trade = await db.updateTrade(params.id, userId, { ...data, pnl, riskAmount, rMultiple, percentGain });
    if (!trade) return NextResponse.json({ error: 'Trade not found.' }, { status: 404 });
    return NextResponse.json({ trade });
  } catch (err) {
    console.error('update trade error', err);
    return NextResponse.json({ error: 'Could not update the trade. Please try again.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  try {
    await db.deleteTrade(params.id, userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('delete trade error', err);
    return NextResponse.json({ error: 'Could not delete the trade. Please try again.' }, { status: 500 });
  }
}
