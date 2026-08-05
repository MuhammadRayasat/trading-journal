import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword, passwordStrengthError } from '@/lib/auth/password';
import { createSessionToken, sessionCookieOptions } from '@/lib/auth/session';
import { signupSchema } from '@/lib/utils/validation';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  const { username, email, password } = parsed.data;

  const strengthError = passwordStrengthError(password);
  if (strengthError) {
    return NextResponse.json({ error: strengthError }, { status: 400 });
  }

  try {
    const [byEmail, byUsername] = await Promise.all([
      db.getUserByEmail(email),
      db.getUserByUsername(username),
    ]);
    if (byEmail) return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    if (byUsername) return NextResponse.json({ error: 'This username is already taken.' }, { status: 409 });

    const passwordHash = await hashPassword(password);
    const user = await db.createUser({ username, email, passwordHash });

    // sensible defaults so a brand-new account has somewhere to log trades
    const account = await db.createAccount({
      userId: user.id,
      name: 'Demo Account',
      broker: '',
      startingBalance: 10000,
      currency: 'USD',
      isArchived: false,
    });
    await db.upsertSettings({
      userId: user.id,
      theme: 'dark',
      defaultAccountId: account.id,
      defaultRiskPercent: 1,
      currency: 'USD',
    });

    const token = await createSessionToken({ userId: user.id, username: user.username });
    const res = NextResponse.json({
      user: { id: user.id, username: user.username, email: user.email, createdAt: user.createdAt },
    });
    res.cookies.set(sessionCookieOptions().name, token, sessionCookieOptions());
    return res;
  } catch (err) {
    console.error('signup error', err);
    return NextResponse.json(
      { error: 'Could not create your account right now. Please try again.' },
      { status: 500 }
    );
  }
}
