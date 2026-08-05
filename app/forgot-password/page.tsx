'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';
import { Button, Input, Label, Banner } from '@/components/ui';
import { api, ApiError } from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [devLink, setDevLink] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ ok: boolean; devResetUrl?: string }>('/api/auth/forgot-password', { email });
      setSent(true);
      setDevLink(res.devResetUrl ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="font-display text-2xl font-semibold text-ink-100">Reset your password</h1>
      <p className="mt-1 text-sm text-ink-400">We&apos;ll send a reset link to your email.</p>

      {sent ? (
        <div className="mt-6 space-y-4">
          <Banner tone="profit">If an account exists for that email, a reset link is on its way.</Banner>
          {devLink && (
            <Banner tone="signal">
              Email delivery isn&apos;t configured yet, so here&apos;s your link directly:{' '}
              <Link href={devLink} className="underline break-all">{devLink}</Link>
            </Banner>
          )}
          <Link href="/login" className="block text-center text-sm text-signal hover:underline">Back to login</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          {error && <Banner tone="loss">{error}</Banner>}
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" loading={loading}>Send reset link</Button>
          <Link href="/login" className="block text-center text-sm text-ink-400 hover:text-ink-100">Back to login</Link>
        </form>
      )}
    </AuthShell>
  );
}
