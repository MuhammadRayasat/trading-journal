import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();
  const settings = await db.getSettings(userId);
  return NextResponse.json({
    settings: settings ?? { userId, theme: 'dark', defaultAccountId: '', defaultRiskPercent: 1, currency: 'USD' },
  });
}

export async function PUT(req: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  try {
    await db.upsertSettings({
      userId,
      theme: (body.theme as 'dark' | 'light') ?? 'dark',
      defaultAccountId: (body.defaultAccountId as string) ?? '',
      defaultRiskPercent: Number(body.defaultRiskPercent) || 1,
      currency: (body.currency as string) ?? 'USD',
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('update settings error', err);
    return NextResponse.json({ error: 'Could not save settings. Please try again.' }, { status: 500 });
  }
}
