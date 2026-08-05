import { TradeForm } from '@/components/trades/TradeForm';

export default function AddTradePage() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-xl font-semibold text-ink-100">Add Trade</h1>
      <p className="mt-1 text-sm text-ink-400">P&L, risk, and R are calculated automatically as you type.</p>
      <div className="mt-6">
        <TradeForm />
      </div>
    </div>
  );
}
