'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Download, Upload, Trash2, Save } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { useAccounts, useSettings, useStrategies } from '@/lib/hooks';
import { api, ApiError } from '@/lib/api-client';
import { Card, CardHeader, Button, Input, Label, Select, Banner, Skeleton } from '@/components/ui';

export default function SettingsPage() {
  const { user } = useAuth();
  const { accounts } = useAccounts();
  const { settings, loading: settingsLoading, refresh: refreshSettings } = useSettings();
  const { strategies, refresh: refreshStrategies } = useStrategies();

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-xl font-semibold text-ink-100">Settings</h1>
        <p className="text-sm text-ink-400">Manage your profile, preferences, and data.</p>
      </div>

      <Card>
        <CardHeader title="Profile" />
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <div><Label>Username</Label><Input value={user?.username ?? ''} disabled /></div>
          <div><Label>Email</Label><Input value={user?.email ?? ''} disabled /></div>
        </div>
      </Card>

      <ChangePasswordCard />

      {settingsLoading ? (
        <Skeleton className="h-48" />
      ) : (
        <PreferencesCard settings={settings} accounts={accounts} onSaved={refreshSettings} />
      )}

      <StrategiesCard strategies={strategies} onChanged={refreshStrategies} />

      <DataManagementCard />
    </div>
  );
}

function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess(false);
    if (newPassword !== confirmPassword) {
      setError("New passwords don't match.");
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/auth/change-password', { currentPassword, newPassword, confirmPassword });
      setSuccess(true);
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not change your password.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader title="Change Password" />
      <form onSubmit={onSubmit} className="space-y-4 p-5">
        {error && <Banner tone="loss">{error}</Banner>}
        {success && <Banner tone="profit">Password updated.</Banner>}
        <div><Label htmlFor="currentPassword">Current Password</Label><Input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required /></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><Label htmlFor="newPassword">New Password</Label><Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} /></div>
          <div><Label htmlFor="confirmNewPassword">Confirm New Password</Label><Input id="confirmNewPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required /></div>
        </div>
        <div className="flex justify-end"><Button type="submit" loading={saving}>Update Password</Button></div>
      </form>
    </Card>
  );
}

function PreferencesCard({ settings, accounts, onSaved }: { settings: { theme: string; defaultAccountId: string; defaultRiskPercent: number; currency: string } | null; accounts: { id: string; name: string }[]; onSaved: () => void }) {
  const [theme, setTheme] = useState(settings?.theme ?? 'dark');
  const [defaultAccountId, setDefaultAccountId] = useState(settings?.defaultAccountId ?? '');
  const [defaultRiskPercent, setDefaultRiskPercent] = useState(String(settings?.defaultRiskPercent ?? 1));
  const [currency, setCurrency] = useState(settings?.currency ?? 'USD');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function onSave() {
    setSaving(true);
    try {
      await api.put('/api/settings', { theme, defaultAccountId, defaultRiskPercent: Number(defaultRiskPercent), currency });
      setSaved(true);
      onSaved();
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader title="Preferences" />
      <div className="space-y-4 p-5">
        <div>
          <Label>Theme</Label>
          <div className="flex gap-2">
            <button onClick={() => setTheme('dark')} className={`flex-1 rounded-lg border px-3 py-2.5 text-sm font-medium ${theme === 'dark' ? 'border-signal/40 bg-signal-bg text-signal' : 'border-ink-600 text-ink-300'}`}>Dark (default)</button>
            <button onClick={() => setTheme('light')} className={`flex-1 rounded-lg border px-3 py-2.5 text-sm font-medium ${theme === 'light' ? 'border-signal/40 bg-signal-bg text-signal' : 'border-ink-600 text-ink-300'}`}>Light</button>
          </div>
          {theme === 'light' && <p className="mt-1.5 text-xs text-ink-500">Light mode preference is saved to your account; a light stylesheet can be wired up in globals.css.</p>}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="defaultAccount">Default Account</Label>
            <Select id="defaultAccount" value={defaultAccountId} onChange={(e) => setDefaultAccountId(e.target.value)}>
              <option value="">None</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="defaultRisk">Default Risk %</Label>
            <Input id="defaultRisk" type="number" step="any" value={defaultRiskPercent} onChange={(e) => setDefaultRiskPercent(e.target.value)} />
          </div>
        </div>
        <div>
          <Label htmlFor="currency">Currency</Label>
          <Select id="currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {['USD', 'EUR', 'GBP', 'PKR', 'INR', 'AUD', 'CAD'].map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>
        <div className="flex items-center justify-end gap-3">
          {saved && <span className="text-xs text-profit">Saved</span>}
          <Button onClick={onSave} loading={saving}><Save className="h-4 w-4" /> Save Preferences</Button>
        </div>
      </div>
    </Card>
  );
}

function StrategiesCard({ strategies, onChanged }: { strategies: { id: string; name: string; description: string }[]; onChanged: () => void }) {
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);

  async function add() {
    if (!name.trim()) return;
    setAdding(true);
    try {
      await api.post('/api/strategies', { name: name.trim() });
      setName('');
      onChanged();
    } finally {
      setAdding(false);
    }
  }

  async function remove(id: string) {
    await api.del(`/api/strategies/${id}`);
    onChanged();
  }

  return (
    <Card>
      <CardHeader title="Strategies" subtitle="Manage the setups you tag trades with" />
      <div className="space-y-3 p-5">
        <div className="flex gap-2">
          <Input placeholder="New strategy name" value={name} onChange={(e) => setName(e.target.value)} />
          <Button variant="secondary" onClick={add} loading={adding}>Add</Button>
        </div>
        {strategies.length === 0 ? (
          <p className="text-sm text-ink-500">No strategies yet.</p>
        ) : (
          <ul className="divide-y divide-ink-800">
            {strategies.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2">
                <span className="text-sm text-ink-100">{s.name}</span>
                <button onClick={() => remove(s.id)} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-800 hover:text-loss" aria-label="Delete strategy"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function DataManagementCard() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');

  async function onImport(file: File | undefined) {
    if (!file) return;
    setError('');
    setImportResult(null);
    setImporting(true);
    try {
      const csv = await file.text();
      const res = await api.post<{ imported: number; skipped: number; errors: string[] }>('/api/trades/import', { csv });
      setImportResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not import that file.');
    } finally {
      setImporting(false);
    }
  }

  return (
    <Card>
      <CardHeader title="Data Management" subtitle="Everything here is scoped to your account only" />
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap gap-3">
          <a href="/api/export"><Button variant="secondary"><Download className="h-4 w-4" /> Export Trades (CSV)</Button></a>
          <a href="/api/backup"><Button variant="secondary"><Download className="h-4 w-4" /> Full Backup (JSON)</Button></a>
          <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} />
          <Button variant="secondary" onClick={() => fileRef.current?.click()} loading={importing}><Upload className="h-4 w-4" /> Import Trades (CSV)</Button>
        </div>
        {error && <Banner tone="loss">{error}</Banner>}
        {importResult && (
          <Banner tone={importResult.skipped > 0 ? 'signal' : 'profit'}>
            Imported {importResult.imported} trade{importResult.imported === 1 ? '' : 's'}
            {importResult.skipped > 0 ? `, skipped ${importResult.skipped}.` : '.'}
            {importResult.errors.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-xs">{importResult.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
            )}
          </Banner>
        )}
        <p className="text-xs text-ink-500">Import expects the same column layout as the CSV export.</p>
      </div>
    </Card>
  );
}
