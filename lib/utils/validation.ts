import { z } from 'zod';

export const signupSchema = z
  .object({
    username: z.string().min(3, 'Username must be at least 3 characters').max(30),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  identifier: z.string().min(1, 'Enter your username or email'),
  password: z.string().min(1, 'Enter your password'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

const psychologyEnum = z.enum(['Calm', 'Confident', 'Fear', 'Greed', 'FOMO', 'Revenge Trading', 'Overconfidence']);

export const tradeSchema = z.object({
  accountId: z.string().min(1, 'Select a trading account'),
  symbol: z.string().min(1, 'Symbol is required').max(20),
  market: z.enum(['Crypto', 'Forex', 'Stocks']),
  direction: z.enum(['Buy', 'Sell']),
  entryPrice: z.coerce.number().positive('Entry price must be positive'),
  exitPrice: z.coerce.number().nonnegative().default(0),
  stopLoss: z.coerce.number().nonnegative().default(0),
  takeProfit: z.coerce.number().nonnegative().default(0),
  positionSize: z.coerce.number().positive('Position size must be positive'),
  leverage: z.coerce.number().min(1).default(1),
  riskPercent: z.coerce.number().min(0).max(100).default(1),
  fees: z.coerce.number().min(0).default(0),
  strategyId: z.string().optional().default(''),
  timeframe: z.string().optional().default(''),
  dateTime: z.string().min(1, 'Date & time is required'),
  result: z.enum(['Win', 'Loss', 'Break Even']),
  notes: z.string().optional().default(''),
  psychology: z.array(psychologyEnum).optional().default([]),
  psychologyNotes: z.string().optional().default(''),
  chartScreenshotUrl: z.string().optional().default(''),
});

export const accountSchema = z.object({
  name: z.string().min(1, 'Account name is required').max(50),
  broker: z.string().max(50).optional().default(''),
  startingBalance: z.coerce.number().nonnegative().default(0),
  currency: z.string().min(1).max(10).default('USD'),
});

export const strategySchema = z.object({
  name: z.string().min(1, 'Strategy name is required').max(60),
  description: z.string().max(500).optional().default(''),
});

export const riskCalcSchema = z.object({
  accountBalance: z.coerce.number().positive('Enter your account balance'),
  riskPercent: z.coerce.number().min(0.01).max(100),
  entryPrice: z.coerce.number().positive('Enter an entry price'),
  stopLoss: z.coerce.number().positive('Enter a stop loss'),
  takeProfit: z.coerce.number().positive('Enter a take profit'),
});
