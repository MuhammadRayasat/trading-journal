import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyResetToken } from '@/lib/auth/session';
import { hashPassword, passwordStrengthError } from '@/lib/auth/password';
import { z } from 'zod';

const schema = z.object({ token: z.string().min(1), newPassword: z.string().min(8) });

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input.' }, { status: 400 });

  const strengthError = passwordStrengthError(parsed.data.newPassword);
  if (strengthError) return NextResponse.json({ error: strengthError }, { status: 400 });

  const email = await verifyResetToken(parsed.data.token);
  if (!email) {
    return NextResponse.json({ error: 'This reset link is invalid or has expired. Request a new one.' }, { status: 400 });
  }

  const user = await db.getUserByEmail(email);
  if (!user) return NextResponse.json({ error: 'Account not found.' }, { status: 404 });

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db.updateUserPassword(user.id, passwordHash);

  return NextResponse.json({ ok: true });
}
