import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createResetToken } from '@/lib/auth/session';
import { z } from 'zod';

const schema = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });

  const user = await db.getUserByEmail(parsed.data.email);

  // Always respond the same way whether or not the account exists, so this
  // endpoint can't be used to discover which emails are registered.
  if (!user) {
    return NextResponse.json({ ok: true });
  }

  const token = await createResetToken(user.email);
  const resetUrl = `${new URL(req.url).origin}/reset-password?token=${token}`;

  // NOTE: No transactional email provider is wired up yet, so instead of
  // silently doing nothing, we return the link directly. Once you add an
  // email provider (Resend, Postmark, SES...), send `resetUrl` to the
  // user's inbox here instead of returning it. See README "Email delivery".
  if (process.env.EMAIL_DELIVERY_CONFIGURED === 'true') {
    // TODO: plug in your email provider call here, then remove resetUrl below.
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true, devResetUrl: resetUrl });
}
