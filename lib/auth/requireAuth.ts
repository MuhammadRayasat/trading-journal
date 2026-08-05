import { NextResponse } from 'next/server';
import { getSession } from './session';

/** Returns the authenticated userId, or null (caller should return a 401). */
export async function requireUserId(): Promise<string | null> {
  const session = await getSession();
  return session?.userId ?? null;
}

export function unauthorized() {
  return NextResponse.json({ error: 'Not authenticated. Please log in again.' }, { status: 401 });
}
