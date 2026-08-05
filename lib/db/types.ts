export type Market = 'Crypto' | 'Forex' | 'Stocks';
export type Direction = 'Buy' | 'Sell';
export type TradeResult = 'Win' | 'Loss' | 'Break Even';
export type Psychology =
  | 'Calm'
  | 'Confident'
  | 'Fear'
  | 'Greed'
  | 'FOMO'
  | 'Revenge Trading'
  | 'Overconfidence';

export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

export interface TradingAccount {
  id: string;
  userId: string;
  name: string; // e.g. "Binance", "Prop Firm", "Demo Account"
  broker: string;
  startingBalance: number;
  currency: string;
  isArchived: boolean;
  createdAt: string;
}

export interface Strategy {
  id: string;
  userId: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface Trade {
  id: string;
  userId: string;
  accountId: string;
  symbol: string;
  market: Market;
  direction: Direction;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  positionSize: number;
  leverage: number;
  riskPercent: number;
  fees: number;
  strategyId: string;
  timeframe: string;
  dateTime: string; // ISO
  result: TradeResult;
  notes: string;
  psychology: Psychology[];
  psychologyNotes: string;
  chartScreenshotUrl: string;
  // calculated + stored for fast reads
  pnl: number;
  riskAmount: number;
  rMultiple: number;
  percentGain: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  userId: string;
  theme: 'dark' | 'light';
  defaultAccountId: string;
  defaultRiskPercent: number;
  currency: string;
}

export interface DbAdapter {
  // Users
  createUser(user: Omit<User, 'id' | 'createdAt'>): Promise<User>;
  getUserByEmail(email: string): Promise<User | null>;
  getUserByUsername(username: string): Promise<User | null>;
  getUserById(id: string): Promise<User | null>;
  updateUserPassword(id: string, passwordHash: string): Promise<void>;

  // Accounts
  listAccounts(userId: string): Promise<TradingAccount[]>;
  createAccount(account: Omit<TradingAccount, 'id' | 'createdAt'>): Promise<TradingAccount>;
  updateAccount(id: string, userId: string, patch: Partial<TradingAccount>): Promise<void>;
  deleteAccount(id: string, userId: string): Promise<void>;

  // Strategies
  listStrategies(userId: string): Promise<Strategy[]>;
  createStrategy(strategy: Omit<Strategy, 'id' | 'createdAt'>): Promise<Strategy>;
  deleteStrategy(id: string, userId: string): Promise<void>;

  // Trades
  listTrades(userId: string): Promise<Trade[]>;
  getTrade(id: string, userId: string): Promise<Trade | null>;
  createTrade(trade: Omit<Trade, 'id' | 'createdAt' | 'updatedAt'>): Promise<Trade>;
  updateTrade(id: string, userId: string, patch: Partial<Trade>): Promise<Trade | null>;
  deleteTrade(id: string, userId: string): Promise<void>;

  // Settings
  getSettings(userId: string): Promise<UserSettings | null>;
  upsertSettings(settings: UserSettings): Promise<void>;
}
