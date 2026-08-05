import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';
import { strategySchema } from '@/lib/utils/validation';

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();
  const strategies = await db.listStrategies(userId);
  return NextResponse.json({ strategies });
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

  const parsed = strategySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid strategy data.' }, { status: 400 });
  }

  try {
    const strategy = await db.createStrategy({ userId, ...parsed.data });
    return NextResponse.json({ strategy }, { status: 201 });
  } catch (err) {
    console.error('create strategy error', err);
    return NextResponse.json({ error: 'Could not create the strategy. Please try again.' }, { status: 500 });
  }
}
