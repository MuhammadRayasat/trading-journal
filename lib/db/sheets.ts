import { google, sheets_v4 } from 'googleapis';
import { v4 as uuid } from 'uuid';
import type {
  DbAdapter,
  User,
  TradingAccount,
  Strategy,
  Trade,
  UserSettings,
} from './types';

// ── Sheet tab layout ────────────────────────────────────────────────────
// Every table in the spec (Users, Trades, Accounts, Strategies, Settings)
// maps 1:1 to a tab in the workbook. Row 1 of each tab is the header row
// below — order matters, it's how we read/write columns.

const TABS = {
  Users: ['id', 'username', 'email', 'passwordHash', 'createdAt'],
  Accounts: ['id', 'userId', 'name', 'broker', 'startingBalance', 'currency', 'isArchived', 'createdAt'],
  Strategies: ['id', 'userId', 'name', 'description', 'createdAt'],
  Trades: [
    'id', 'userId', 'accountId', 'symbol', 'market', 'direction',
    'entryPrice', 'exitPrice', 'stopLoss', 'takeProfit', 'positionSize',
    'leverage', 'riskPercent', 'fees', 'strategyId', 'timeframe', 'dateTime',
    'result', 'notes', 'psychology', 'psychologyNotes', 'chartScreenshotUrl',
    'pnl', 'riskAmount', 'rMultiple', 'percentGain', 'createdAt', 'updatedAt',
  ],
  Settings: ['userId', 'theme', 'defaultAccountId', 'defaultRiskPercent', 'currency'],
} as const;

type TabName = keyof typeof TABS;

const NUMERIC_FIELDS = new Set([
  'startingBalance', 'entryPrice', 'exitPrice', 'stopLoss', 'takeProfit',
  'positionSize', 'leverage', 'riskPercent', 'fees', 'pnl', 'riskAmount',
  'rMultiple', 'percentGain', 'defaultRiskPercent',
]);
const BOOLEAN_FIELDS = new Set(['isArchived']);
const ARRAY_FIELDS = new Set(['psychology']);

let sheetIdCache: Map<string, number> | null = null;
let clientPromise: Promise<sheets_v4.Sheets> | null = null;

function getClient(): Promise<sheets_v4.Sheets> {
  if (clientPromise) return clientPromise;
  clientPromise = (async () => {
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
    if (!email || !key) {
      throw new Error(
        'Missing GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY. See .env.example.'
      );
    }
    const auth = new google.auth.JWT({
      email,
      key: key.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    return google.sheets({ version: 'v4', auth });
  })();
  return clientPromise;
}

function sheetId(): string {
  const id = process.env.GOOGLE_SHEET_ID;
  if (!id) throw new Error('Missing GOOGLE_SHEET_ID. See .env.example.');
  return id;
}

/** Ensures every required tab exists with a correct header row. Safe to call repeatedly. */
async function ensureTabs(): Promise<void> {
  const client = await getClient();
  const meta = await client.spreadsheets.get({ spreadsheetId: sheetId() });
  const existing = new Set((meta.data.sheets ?? []).map((s) => s.properties?.title));
  const cache = new Map<string, number>();
  for (const s of meta.data.sheets ?? []) {
    if (s.properties?.title && s.properties.sheetId != null) {
      cache.set(s.properties.title, s.properties.sheetId);
    }
  }

  const toCreate = (Object.keys(TABS) as TabName[]).filter((t) => !existing.has(t));
  if (toCreate.length) {
    const res = await client.spreadsheets.batchUpdate({
      spreadsheetId: sheetId(),
      requestBody: {
        requests: toCreate.map((title) => ({ addSheet: { properties: { title } } })),
      },
    });
    for (const r of res.data.replies ?? []) {
      const p = r.addSheet?.properties;
      if (p?.title && p.sheetId != null) cache.set(p.title, p.sheetId);
    }
    // write header rows for newly created tabs
    await client.spreadsheets.values.batchUpdate({
      spreadsheetId: sheetId(),
      requestBody: {
        valueInputOption: 'RAW',
        data: toCreate.map((title) => ({
          range: `${title}!A1`,
          values: [[...TABS[title]]],
        })),
      },
    });
  }
  sheetIdCache = cache;
}

async function getSheetGid(tab: TabName): Promise<number> {
  if (!sheetIdCache) await ensureTabs();
  const gid = sheetIdCache?.get(tab);
  if (gid == null) throw new Error(`Tab ${tab} not found`);
  return gid;
}

function coerce(field: string, raw: string): unknown {
  if (raw === undefined || raw === '') return NUMERIC_FIELDS.has(field) ? 0 : '';
  if (NUMERIC_FIELDS.has(field)) return Number(raw);
  if (BOOLEAN_FIELDS.has(field)) return raw === 'TRUE' || raw === 'true';
  if (ARRAY_FIELDS.has(field)) {
    try { return JSON.parse(raw); } catch { return []; }
  }
  return raw;
}

function encode(field: string, value: unknown): string {
  if (value == null) return '';
  if (ARRAY_FIELDS.has(field)) return JSON.stringify(value);
  if (BOOLEAN_FIELDS.has(field)) return value ? 'TRUE' : 'FALSE';
  return String(value);
}

function rowToObject<T>(tab: TabName, row: string[]): T {
  const headers = TABS[tab];
  const obj: Record<string, unknown> = {};
  headers.forEach((h, i) => {
    obj[h] = coerce(h, row[i]);
  });
  return obj as T;
}

function objectToRow(tab: TabName, obj: Record<string, unknown>): string[] {
  const headers = TABS[tab];
  return headers.map((h) => encode(h, obj[h]));
}

/** Reads every data row (excluding header) of a tab, tagged with its 1-based sheet row number. */
async function readAll(tab: TabName): Promise<{ row: number; values: string[] }[]> {
  await ensureTabs();
  const client = await getClient();
  const res = await client.spreadsheets.values.get({
    spreadsheetId: sheetId(),
    range: `${tab}!A2:ZZ`,
  });
  const rows = res.data.values ?? [];
  return rows
    .map((values, i) => ({ row: i + 2, values: values as string[] }))
    .filter((r) => r.values.some((v) => v !== undefined && v !== ''));
}

async function appendRow(tab: TabName, obj: Record<string, unknown>): Promise<void> {
  await ensureTabs();
  const client = await getClient();
  await client.spreadsheets.values.append({
    spreadsheetId: sheetId(),
    range: `${tab}!A1`,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [objectToRow(tab, obj)] },
  });
}

async function writeRow(tab: TabName, rowNumber: number, obj: Record<string, unknown>): Promise<void> {
  const client = await getClient();
  await client.spreadsheets.values.update({
    spreadsheetId: sheetId(),
    range: `${tab}!A${rowNumber}`,
    valueInputOption: 'RAW',
    requestBody: { values: [objectToRow(tab, obj)] },
  });
}

async function deleteRow(tab: TabName, rowNumber: number): Promise<void> {
  const client = await getClient();
  const gid = await getSheetGid(tab);
  await client.spreadsheets.batchUpdate({
    spreadsheetId: sheetId(),
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: gid,
              dimension: 'ROWS',
              startIndex: rowNumber - 1,
              endIndex: rowNumber,
            },
          },
        },
      ],
    },
  });
}

async function findRow(
  tab: TabName,
  predicate: (obj: Record<string, unknown>) => boolean
): Promise<{ row: number; obj: Record<string, unknown> } | null> {
  const rows = await readAll(tab);
  for (const r of rows) {
    const obj = rowToObject<Record<string, unknown>>(tab, r.values);
    if (predicate(obj)) return { row: r.row, obj };
  }
  return null;
}

export const sheetsAdapter: DbAdapter = {
  // ── Users ──────────────────────────────────────────────────────────
  async createUser(user) {
    const full: User = { ...user, id: uuid(), createdAt: new Date().toISOString() };
    await appendRow('Users', full as unknown as Record<string, unknown>);
    return full;
  },
  async getUserByEmail(email) {
    const found = await findRow('Users', (u) => (u.email as string).toLowerCase() === email.toLowerCase());
    return found ? (found.obj as unknown as User) : null;
  },
  async getUserByUsername(username) {
    const found = await findRow('Users', (u) => (u.username as string).toLowerCase() === username.toLowerCase());
    return found ? (found.obj as unknown as User) : null;
  },
  async getUserById(id) {
    const found = await findRow('Users', (u) => u.id === id);
    return found ? (found.obj as unknown as User) : null;
  },
  async updateUserPassword(id, passwordHash) {
    const found = await findRow('Users', (u) => u.id === id);
    if (!found) throw new Error('User not found');
    await writeRow('Users', found.row, { ...found.obj, passwordHash });
  },

  // ── Accounts ───────────────────────────────────────────────────────
  async listAccounts(userId) {
    const rows = await readAll('Accounts');
    return rows
      .map((r) => rowToObject<TradingAccount>('Accounts', r.values))
      .filter((a) => a.userId === userId);
  },
  async createAccount(account) {
    const full: TradingAccount = { ...account, id: uuid(), createdAt: new Date().toISOString() };
    await appendRow('Accounts', full as unknown as Record<string, unknown>);
    return full;
  },
  async updateAccount(id, userId, patch) {
    const found = await findRow('Accounts', (a) => a.id === id && a.userId === userId);
    if (!found) throw new Error('Account not found');
    await writeRow('Accounts', found.row, { ...found.obj, ...patch });
  },
  async deleteAccount(id, userId) {
    const found = await findRow('Accounts', (a) => a.id === id && a.userId === userId);
    if (!found) return;
    await deleteRow('Accounts', found.row);
  },

  // ── Strategies ─────────────────────────────────────────────────────
  async listStrategies(userId) {
    const rows = await readAll('Strategies');
    return rows
      .map((r) => rowToObject<Strategy>('Strategies', r.values))
      .filter((s) => s.userId === userId);
  },
  async createStrategy(strategy) {
    const full: Strategy = { ...strategy, id: uuid(), createdAt: new Date().toISOString() };
    await appendRow('Strategies', full as unknown as Record<string, unknown>);
    return full;
  },
  async deleteStrategy(id, userId) {
    const found = await findRow('Strategies', (s) => s.id === id && s.userId === userId);
    if (!found) return;
    await deleteRow('Strategies', found.row);
  },

  // ── Trades ─────────────────────────────────────────────────────────
  async listTrades(userId) {
    const rows = await readAll('Trades');
    return rows
      .map((r) => rowToObject<Trade>('Trades', r.values))
      .filter((t) => t.userId === userId);
  },
  async getTrade(id, userId) {
    const found = await findRow('Trades', (t) => t.id === id && t.userId === userId);
    return found ? (found.obj as unknown as Trade) : null;
  },
  async createTrade(trade) {
    const now = new Date().toISOString();
    const full: Trade = { ...trade, id: uuid(), createdAt: now, updatedAt: now };
    await appendRow('Trades', full as unknown as Record<string, unknown>);
    return full;
  },
  async updateTrade(id, userId, patch) {
    const found = await findRow('Trades', (t) => t.id === id && t.userId === userId);
    if (!found) return null;
    const merged = { ...found.obj, ...patch, updatedAt: new Date().toISOString() };
    await writeRow('Trades', found.row, merged);
    return merged as unknown as Trade;
  },
  async deleteTrade(id, userId) {
    const found = await findRow('Trades', (t) => t.id === id && t.userId === userId);
    if (!found) return;
    await deleteRow('Trades', found.row);
  },

  // ── Settings ───────────────────────────────────────────────────────
  async getSettings(userId) {
    const found = await findRow('Settings', (s) => s.userId === userId);
    return found ? (found.obj as unknown as UserSettings) : null;
  },
  async upsertSettings(settings) {
    const found = await findRow('Settings', (s) => s.userId === settings.userId);
    if (found) {
      await writeRow('Settings', found.row, { ...found.obj, ...settings });
    } else {
      await appendRow('Settings', settings as unknown as Record<string, unknown>);
    }
  },
};
