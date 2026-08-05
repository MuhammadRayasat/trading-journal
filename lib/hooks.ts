'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { Trade, TradingAccount, Strategy, UserSettings } from '@/lib/db/types';

function useResource<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<Record<string, T>>(url);
      const key = Object.keys(res)[0];
      setData(res[key]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load data.');
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}

export function useTrades() {
  const { data, loading, error, refresh } = useResource<Trade[]>('/api/trades');
  return { trades: data ?? [], loading, error, refresh };
}

export function useAccounts() {
  const { data, loading, error, refresh } = useResource<TradingAccount[]>('/api/accounts');
  return { accounts: data ?? [], loading, error, refresh };
}

export function useStrategies() {
  const { data, loading, error, refresh } = useResource<Strategy[]>('/api/strategies');
  return { strategies: data ?? [], loading, error, refresh };
}

export function useSettings() {
  const { data, loading, error, refresh } = useResource<UserSettings>('/api/settings');
  return { settings: data, loading, error, refresh };
}
