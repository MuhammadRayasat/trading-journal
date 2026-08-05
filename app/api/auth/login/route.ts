import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyPassword } from '@/lib/auth/password';
import { createSessionToken, sessionCookieOptions } from '@/lib/auth/session';
import { loginSchema } from '@/lib/utils/validation';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  const { identifier, password } = parsed.data;

  try {
    const user = identifier.includes('@')
      ? await db.getUserByEmail(identifier)
      : await db.getUserByUsername(identifier);

    // Generic message on purpose: don't reveal whether the account exists.
    const genericError = NextResponse.json({ error: 'Incorrect username/email or password.' }, { status: 401 });

    if (!user) return genericError;
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) return genericError;

    const token = await createSessionToken({ userId: user.id, username: user.username });
    const res = NextResponse.json({
      user: { id: user.id, username: user.username, email: user.email, createdAt: user.createdAt },
    });
    res.cookies.set(sessionCookieOptions().name, token, sessionCookieOptions());
    return res;
  } catch (err) {
    console.error('login error', err);
    return NextResponse.json({ error: 'Could not log you in right now. Please try again.' }, { status: 500 });
  }
}
