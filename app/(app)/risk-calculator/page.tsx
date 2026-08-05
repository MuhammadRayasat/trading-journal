'use client';

import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { Card, CardHeader, Input, Label, fmtMoney } from '@/components/ui';
import { calcRisk } from '@/lib/utils/calculations';

export default function RiskCalculatorPage() {
  const [accountBalance, setAccountBalance] = useState('10000');
  const [riskPercent, setRiskPercent] = useState('1');
  const [entryPrice, setEntryPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');

  const result = useMemo(() => {
    const balance = Number(accountBalance) || 0;
    const risk = Number(riskPercent) || 0;
    const entry = Number(entryPrice) || 0;
    const sl = Number(stopLoss) || 0;
    const tp = Number(takeProfit) || 0;
    if (!balance || !risk || !entry || !sl) return null;
    return calcRisk({ accountBalance: balance, riskPercent: risk, entryPrice: entry, stopLoss: sl, takeProfit: tp });
  }, [accountBalance, riskPercent, entryPrice, stopLoss, takeProfit]);

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center gap-2">
        <Calculator className="h-5 w-5 text-signal" />
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-100">Risk Calculator</h1>
          <p className="text-sm text-ink-400">Works independently — nothing here is saved to your journal.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="space-y-4">
            <div>
              <Label htmlFor="accountBalance">Account Balance</Label>
              <Input id="accountBalance" type="number" step="any" value={accountBalance} onChange={(e) => setAccountBalance(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="riskPercent">Risk %</Label>
              <Input id="riskPercent" type="number" step="any" value={riskPercent} onChange={(e) => setRiskPercent(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="entryPrice">Entry Price</Label>
              <Input id="entryPrice" type="number" step="any" value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="stopLoss">Stop Loss</Label>
              <Input id="stopLoss" type="number" step="any" value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="takeProfit">Take Profit</Label>
              <Input id="takeProfit" type="number" step="any" value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)} />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Result" />
          <div className="space-y-4 p-5">
            {result ? (
              <>
                <ResultRow label="Risk Amount" value={fmtMoney(result.riskAmount)} />
                <ResultRow label="Stop Loss Distance" value={String(result.stopLossDistance)} />
                <ResultRow label="Position Size" value={String(result.positionSize)} highlight />
                <ResultRow label="Potential Profit" value={fmtMoney(result.potentialProfit)} tone="profit" />
                <ResultRow label="Potential Loss" value={fmtMoney(-result.potentialLoss)} tone="loss" />
                <ResultRow label="Risk / Reward Ratio" value={`1 : ${result.riskRewardRatio}`} highlight />
              </>
            ) : (
              <p className="text-sm text-ink-400">Enter your account balance, risk %, entry, and stop loss to see position sizing.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ResultRow({ label, value, tone, highlight }: { label: string; value: string; tone?: 'profit' | 'loss'; highlight?: boolean }) {
  const color = tone === 'profit' ? 'text-profit' : tone === 'loss' ? 'text-loss' : highlight ? 'text-signal' : 'text-ink-100';
  return (
    <div className="flex items-center justify-between border-b border-ink-800 pb-3 last:border-0 last:pb-0">
      <span className="text-sm text-ink-400">{label}</span>
      <span className={`font-mono text-base font-semibold tabular-figures ${color}`}>{value}</span>
    </div>
  );
}
