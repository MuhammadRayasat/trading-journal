import type { Direction } from '@/lib/db/types';

/** Realized P&L in account currency for a closed trade. */
export function calcPnl(
  direction: Direction,
  entryPrice: number,
  exitPrice: number,
  positionSize: number,
  fees: number
): number {
  const gross =
    direction === 'Buy'
      ? (exitPrice - entryPrice) * positionSize
      : (entryPrice - exitPrice) * positionSize;
  return round2(gross - (fees || 0));
}

/** Dollar amount at risk based on the distance to the stop loss. */
export function calcRiskAmount(entryPrice: number, stopLoss: number, positionSize: number): number {
  return round2(Math.abs(entryPrice - stopLoss) * positionSize);
}

/** R-multiple: how many "units of risk" the trade returned. */
export function calcRMultiple(pnl: number, riskAmount: number): number {
  if (!riskAmount) return 0;
  return round2(pnl / riskAmount);
}

/** Percentage gain/loss relative to capital actually committed (margin, if leveraged). */
export function calcPercentGain(
  pnl: number,
  entryPrice: number,
  positionSize: number,
  leverage: number
): number {
  const margin = (entryPrice * positionSize) / (leverage || 1);
  if (!margin) return 0;
  return round2((pnl / margin) * 100);
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// ── Standalone Risk Calculator ──────────────────────────────────────────

export interface RiskCalcInput {
  accountBalance: number;
  riskPercent: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  direction?: Direction;
}

export interface RiskCalcOutput {
  riskAmount: number;
  stopLossDistance: number;
  positionSize: number;
  potentialProfit: number;
  potentialLoss: number;
  riskRewardRatio: number;
}

export function calcRisk(input: RiskCalcInput): RiskCalcOutput {
  const { accountBalance, riskPercent, entryPrice, stopLoss, takeProfit } = input;
  const riskAmount = round2(accountBalance * (riskPercent / 100));
  const stopLossDistance = Math.abs(entryPrice - stopLoss);
  const positionSize = stopLossDistance > 0 ? round2(riskAmount / stopLossDistance) : 0;
  const takeProfitDistance = Math.abs(takeProfit - entryPrice);
  const potentialProfit = round2(takeProfitDistance * positionSize);
  const potentialLoss = riskAmount;
  const riskRewardRatio = potentialLoss > 0 ? round2(potentialProfit / potentialLoss) : 0;

  return { riskAmount, stopLossDistance: round2(stopLossDistance), positionSize, potentialProfit, potentialLoss, riskRewardRatio };
}

// ── Aggregate stats used by Dashboard / Analytics ───────────────────────

export interface TradeStats {
  totalTrades: number;
  wins: number;
  losses: number;
  breakEven: number;
  winRate: number;
  totalPnl: number;
  avgWin: number;
  avgLoss: number;
  avgR: number;
  profitFactor: number;
  bestTrade: number;
  worstTrade: number;
  currentStreak: { type: 'win' | 'loss' | 'none'; count: number };
}

export function computeStats(trades: { result: string; pnl: number; rMultiple: number; dateTime: string }[]): TradeStats {
  const sorted = [...trades].sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
  const wins = sorted.filter((t) => t.result === 'Win');
  const losses = sorted.filter((t) => t.result === 'Loss');
  const breakEven = sorted.filter((t) => t.result === 'Break Even');

  const totalPnl = round2(sorted.reduce((s, t) => s + t.pnl, 0));
  const grossWin = wins.reduce((s, t) => s + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));

  let streakType: 'win' | 'loss' | 'none' = 'none';
  let streakCount = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const r = sorted[i].result;
    if (r === 'Break Even') break;
    const type = r === 'Win' ? 'win' : 'loss';
    if (streakCount === 0) {
      streakType = type;
      streakCount = 1;
    } else if (type === streakType) {
      streakCount++;
    } else {
      break;
    }
  }

  return {
    totalTrades: sorted.length,
    wins: wins.length,
    losses: losses.length,
    breakEven: breakEven.length,
    winRate: sorted.length ? round2((wins.length / sorted.length) * 100) : 0,
    totalPnl,
    avgWin: wins.length ? round2(grossWin / wins.length) : 0,
    avgLoss: losses.length ? round2(-grossLoss / losses.length) : 0,
    avgR: sorted.length ? round2(sorted.reduce((s, t) => s + t.rMultiple, 0) / sorted.length) : 0,
    profitFactor: grossLoss > 0 ? round2(grossWin / grossLoss) : grossWin > 0 ? Infinity : 0,
    bestTrade: sorted.length ? Math.max(...sorted.map((t) => t.pnl)) : 0,
    worstTrade: sorted.length ? Math.min(...sorted.map((t) => t.pnl)) : 0,
    currentStreak: { type: streakType, count: streakCount },
  };
}
