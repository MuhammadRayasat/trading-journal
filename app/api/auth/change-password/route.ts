import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword, verifyPassword, passwordStrengthError } from '@/lib/auth/password';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';
import { changePasswordSchema } from '@/lib/utils/validation';

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  const { currentPassword, newPassword } = parsed.data;

  const strengthError = passwordStrengthError(newPassword);
  if (strengthError) return NextResponse.json({ error: strengthError }, { status: 400 });

  const user = await db.getUserById(userId);
  if (!user) return unauthorized();

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 });

  const newHash = await hashPassword(newPassword);
  await db.updateUserPassword(userId, newHash);

  return NextResponse.json({ ok: true });
}
