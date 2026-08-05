import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';
import { accountSchema } from '@/lib/utils/validation';

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();
  const accounts = await db.listAccounts(userId);
  return NextResponse.json({ accounts });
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

  const parsed = accountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid account data.' }, { status: 400 });
  }

  try {
    const account = await db.createAccount({ userId, ...parsed.data, isArchived: false });
    return NextResponse.json({ account }, { status: 201 });
  } catch (err) {
    console.error('create account error', err);
    return NextResponse.json({ error: 'Could not create the account. Please try again.' }, { status: 500 });
  }
}
