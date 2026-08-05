import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  try {
    await db.deleteStrategy(params.id, userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('delete strategy error', err);
    return NextResponse.json({ error: 'Could not delete the strategy. Please try again.' }, { status: 500 });
  }
}
