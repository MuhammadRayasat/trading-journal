'use client';

import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
} from 'recharts';
import { format } from 'date-fns';
import type { Trade } from '@/lib/db/types';
import { fmtMoney } from '@/components/ui';

const AXIS_COLOR = '#5B6274';
const GRID_COLOR = '#1E222C';

function TooltipShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-ink-600 bg-ink-850 px-3 py-2 text-xs font-mono text-ink-100 shadow-panel">
      {children}
    </div>
  );
}

export function EquityCurve({ trades }: { trades: Trade[] }) {
  const sorted = [...trades].sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
  let running = 0;
  const data = sorted.map((t, i) => {
    running += t.pnl;
    return { i, date: t.dateTime, equity: Math.round(running * 100) / 100 };
  });
  if (data.length === 0) data.push({ i: 0, date: new Date().toISOString(), equity: 0 });

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2FD675" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#2FD675" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID_COLOR} vertical={false} />
        <XAxis dataKey="i" tick={false} axisLine={{ stroke: GRID_COLOR }} tickLine={false} />
        <YAxis
          tick={{ fill: AXIS_COLOR, fontSize: 11, fontFamily: 'var(--font-mono)' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => fmtMoney(v).replace('+', '')}
          width={70}
        />
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload as { equity: number; date: string };
            return (
              <TooltipShell>
                <div className="text-ink-400">{format(new Date(p.date), 'MMM d, yyyy')}</div>
                <div className={p.equity >= 0 ? 'text-profit' : 'text-loss'}>{fmtMoney(p.equity)}</div>
              </TooltipShell>
            );
          }}
        />
        <Area type="monotone" dataKey="equity" stroke="#2FD675" strokeWidth={2} fill="url(#equityFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function PnLBarChart({ trades }: { trades: Trade[] }) {
  const sorted = [...trades].sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
  const data = sorted.map((t, i) => ({ i, pnl: t.pnl, symbol: t.symbol, date: t.dateTime }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID_COLOR} vertical={false} />
        <XAxis dataKey="i" tick={false} axisLine={{ stroke: GRID_COLOR }} tickLine={false} />
        <YAxis
          tick={{ fill: AXIS_COLOR, fontSize: 11, fontFamily: 'var(--font-mono)' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => fmtMoney(v).replace('+', '')}
          width={70}
        />
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload as { pnl: number; symbol: string; date: string };
            return (
              <TooltipShell>
                <div className="text-ink-400">{p.symbol} · {format(new Date(p.date), 'MMM d')}</div>
                <div className={p.pnl >= 0 ? 'text-profit' : 'text-loss'}>{fmtMoney(p.pnl)}</div>
              </TooltipShell>
            );
          }}
        />
        <Bar dataKey="pnl" radius={[3, 3, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.pnl >= 0 ? '#2FD675' : '#F0495A'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function WinLossPie({ wins, losses, breakEven }: { wins: number; losses: number; breakEven: number }) {
  const data = [
    { name: 'Wins', value: wins, color: '#2FD675' },
    { name: 'Losses', value: losses, color: '#F0495A' },
    { name: 'Break even', value: breakEven, color: '#5B6274' },
  ].filter((d) => d.value > 0);

  if (data.length === 0) {
    return <div className="flex h-[220px] items-center justify-center text-sm text-ink-400">No trades yet</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color} stroke="none" />
          ))}
        </Pie>
        <Legend
          verticalAlign="bottom"
          formatter={(value) => <span className="text-xs text-ink-300">{value}</span>}
        />
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0];
            return (
              <TooltipShell>
                <span style={{ color: p.payload.color }}>{p.name}: {p.value}</span>
              </TooltipShell>
            );
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function BreakdownBarChart({ data }: { data: { label: string; pnl: number }[] }) {
  if (data.length === 0) {
    return <div className="flex h-[220px] items-center justify-center text-sm text-ink-400">No trades yet</div>;
  }
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, data.length * 40)}>
      <BarChart data={data} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 8 }}>
        <CartesianGrid stroke={GRID_COLOR} horizontal={false} />
        <XAxis type="number" tick={{ fill: AXIS_COLOR, fontSize: 11, fontFamily: 'var(--font-mono)' }} axisLine={false} tickLine={false} tickFormatter={(v) => fmtMoney(v).replace('+', '')} />
        <YAxis type="category" dataKey="label" tick={{ fill: '#B4B9C4', fontSize: 12 }} axisLine={false} tickLine={false} width={90} />
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload as { label: string; pnl: number };
            return (
              <TooltipShell>
                <div className="text-ink-400">{p.label}</div>
                <div className={p.pnl >= 0 ? 'text-profit' : 'text-loss'}>{fmtMoney(p.pnl)}</div>
              </TooltipShell>
            );
          }}
        />
        <Bar dataKey="pnl" radius={[0, 3, 3, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.pnl >= 0 ? '#2FD675' : '#F0495A'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
