import { sheetsAdapter } from './sheets';
import { memoryAdapter } from './memory';
import type { DbAdapter } from './types';

// Swappable storage layer. Set DB_PROVIDER=sheets (default, Google Sheets)
// or DB_PROVIDER=memory (local dev without credentials). To migrate to
// Postgres/Supabase later, implement DbAdapter in a new file and add it here
// — nothing in /app or /components needs to change.
export const db: DbAdapter =
  process.env.DB_PROVIDER === 'memory' ? memoryAdapter : sheetsAdapter;

export * from './types';
