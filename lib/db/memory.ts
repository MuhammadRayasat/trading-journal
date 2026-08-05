import { v4 as uuid } from 'uuid';
import type {
  DbAdapter,
  User,
  TradingAccount,
  Strategy,
  Trade,
  UserSettings,
} from './types';

// Simple process-memory store. Data resets on server restart — this exists
// purely so the app is runnable and testable before Google Sheets
// credentials are wired up (DB_PROVIDER=memory in .env).

const g = globalThis as unknown as {
  __tj_users?: User[];
  __tj_accounts?: TradingAccount[];
  __tj_strategies?: Strategy[];
  __tj_trades?: Trade[];
  __tj_settings?: UserSettings[];
};

g.__tj_users ??= [];
g.__tj_accounts ??= [];
g.__tj_strategies ??= [];
g.__tj_trades ??= [];
g.__tj_settings ??= [];

export const memoryAdapter: DbAdapter = {
  async createUser(user) {
    const full: User = { ...user, id: uuid(), createdAt: new Date().toISOString() };
    g.__tj_users!.push(full);
    return full;
  },
  async getUserByEmail(email) {
    return g.__tj_users!.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
  },
  async getUserByUsername(username) {
    return g.__tj_users!.find((u) => u.username.toLowerCase() === username.toLowerCase()) ?? null;
  },
  async getUserById(id) {
    return g.__tj_users!.find((u) => u.id === id) ?? null;
  },
  async updateUserPassword(id, passwordHash) {
    const u = g.__tj_users!.find((u) => u.id === id);
    if (u) u.passwordHash = passwordHash;
  },

  async listAccounts(userId) {
    return g.__tj_accounts!.filter((a) => a.userId === userId);
  },
  async createAccount(account) {
    const full: TradingAccount = { ...account, id: uuid(), createdAt: new Date().toISOString() };
    g.__tj_accounts!.push(full);
    return full;
  },
  async updateAccount(id, userId, patch) {
    const a = g.__tj_accounts!.find((a) => a.id === id && a.userId === userId);
    if (a) Object.assign(a, patch);
  },
  async deleteAccount(id, userId) {
    g.__tj_accounts = g.__tj_accounts!.filter((a) => !(a.id === id && a.userId === userId));
  },

  async listStrategies(userId) {
    return g.__tj_strategies!.filter((s) => s.userId === userId);
  },
  async createStrategy(strategy) {
    const full: Strategy = { ...strategy, id: uuid(), createdAt: new Date().toISOString() };
    g.__tj_strategies!.push(full);
    return full;
  },
  async deleteStrategy(id, userId) {
    g.__tj_strategies = g.__tj_strategies!.filter((s) => !(s.id === id && s.userId === userId));
  },

  async listTrades(userId) {
    return g.__tj_trades!.filter((t) => t.userId === userId);
  },
  async getTrade(id, userId) {
    return g.__tj_trades!.find((t) => t.id === id && t.userId === userId) ?? null;
  },
  async createTrade(trade) {
    const now = new Date().toISOString();
    const full: Trade = { ...trade, id: uuid(), createdAt: now, updatedAt: now };
    g.__tj_trades!.push(full);
    return full;
  },
  async updateTrade(id, userId, patch) {
    const t = g.__tj_trades!.find((t) => t.id === id && t.userId === userId);
    if (!t) return null;
    Object.assign(t, patch, { updatedAt: new Date().toISOString() });
    return t;
  },
  async deleteTrade(id, userId) {
    g.__tj_trades = g.__tj_trades!.filter((t) => !(t.id === id && t.userId === userId));
  },

  async getSettings(userId) {
    return g.__tj_settings!.find((s) => s.userId === userId) ?? null;
  },
  async upsertSettings(settings) {
    const idx = g.__tj_settings!.findIndex((s) => s.userId === settings.userId);
    if (idx >= 0) g.__tj_settings![idx] = settings;
    else g.__tj_settings!.push(settings);
  },
};
