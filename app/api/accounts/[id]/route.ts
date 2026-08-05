import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';
import { accountSchema } from '@/lib/utils/validation';

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = accountSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid account data.' }, { status: 400 });
  }

  try {
    await db.updateAccount(params.id, userId, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('update account error', err);
    return NextResponse.json({ error: 'Could not update the account. Please try again.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  try {
    await db.deleteAccount(params.id, userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('delete account error', err);
    return NextResponse.json({ error: 'Could not delete the account. Please try again.' }, { status: 500 });
  }
}
