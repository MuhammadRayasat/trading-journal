import { SignJWT, jwtVerify } from 'jose';

const COOKIE_NAME = 'tj_session';
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('AUTH_SECRET is missing or too short. Set it in your environment (see .env.example).');
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  username: string;
  [key: string]: unknown;
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

/** Sets the session cookie on a Response (used from Route Handlers). */
export function sessionCookieOptions() {
  return {
    name: COOKIE_NAME,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_DURATION_SECONDS,
  };
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;

// ── Password reset tokens ────────────────────────────────────────────
// Short-lived, single-purpose JWTs (not stored server-side). Separate from
// the session token so a leaked reset link can't be used to log in.

const RESET_DURATION_SECONDS = 60 * 30; // 30 minutes

export async function createResetToken(email: string): Promise<string> {
  return new SignJWT({ email, purpose: 'password_reset' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${RESET_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifyResetToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (payload.purpose !== 'password_reset' || typeof payload.email !== 'string') return null;
    return payload.email;
  } catch {
    return null;
  }
}

/** Reads + verifies the session from the incoming request cookies (Server Components / Route Handlers). */
export async function getSession(): Promise<SessionPayload | null> {
  // Dynamic import keeps this file (and verifySessionToken/createSessionToken)
  // safe to also import from middleware, which cannot use next/headers.
  const { cookies } = await import('next/headers');
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
