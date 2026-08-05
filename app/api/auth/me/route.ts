import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireUserId, unauthorized } from '@/lib/auth/requireAuth';

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const user = await db.getUserById(userId);
  if (!user) return unauthorized();

  return NextResponse.json({
    user: { id: user.id, username: user.username, email: user.email, createdAt: user.createdAt },
  });
}
