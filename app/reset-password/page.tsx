'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AuthShell } from '@/components/auth/AuthShell';
import { Button, Input, Label, Banner } from '@/components/ui';
import { api, ApiError } from '@/lib/api-client';

function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (newPassword !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setLoading(true);
    try {
      await api.post('/api/auth/reset-password', { token, newPassword });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return <Banner tone="loss">This reset link is missing its token. Request a new one from the forgot-password page.</Banner>;
  }

  if (done) {
    return (
      <div className="space-y-4">
        <Banner tone="profit">Your password has been updated.</Banner>
        <Link href="/login" className="block text-center text-sm text-signal hover:underline">Log in</Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <Banner tone="loss">{error}</Banner>}
      <div>
        <Label htmlFor="newPassword">New password</Label>
        <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
      </div>
      <div>
        <Label htmlFor="confirm">Confirm new password</Label>
        <Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
      </div>
      <Button type="submit" className="w-full" loading={loading}>Update password</Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <h1 className="font-display text-2xl font-semibold text-ink-100">Set a new password</h1>
      <p className="mt-1 mb-6 text-sm text-ink-400">Choose something you haven&apos;t used before.</p>
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
