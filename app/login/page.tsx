'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { AuthShell } from '@/components/auth/AuthShell';
import { Button, Input, Label, Banner } from '@/components/ui';
import { ApiError } from '@/lib/api-client';

function NextParamBanner() {
  const params = useSearchParams();
  if (!params.get('next')) return null;
  return <Banner tone="signal">Log in to continue.</Banner>;
}

export default function LoginPage() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(identifier, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="font-display text-2xl font-semibold text-ink-100">Welcome back</h1>
      <p className="mt-1 text-sm text-ink-400">Log in to keep tracking your edge.</p>

      <div className="mt-4">
        <Suspense fallback={null}>
          <NextParamBanner />
        </Suspense>
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {error && <Banner tone="loss">{error}</Banner>}
        <div>
          <Label htmlFor="identifier">Username or email</Label>
          <Input id="identifier" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <Button type="submit" className="w-full" loading={loading}>Log in</Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-400">
        Don&apos;t have an account? <Link href="/signup" className="text-signal hover:underline">Create one</Link>
      </p>
    </AuthShell>
  );
}
