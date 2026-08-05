import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const [trades, accounts, strategies, settings] = await Promise.all([
    db.listTrades(userId),
    db.listAccounts(userId),
    db.listStrategies(userId),
    db.getSettings(userId),
  ]);

  const backup = { exportedAt: new Date().toISOString(), trades, accounts, strategies, settings };

  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="trading-journal-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
