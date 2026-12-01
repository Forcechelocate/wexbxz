// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
'use client';

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { format, parseISO } from 'date-fns';
import { formatCurrency } from '@/lib/utils';

interface Props {
  data: { date: string; equity: number }[];
}

export function EquityCurveChart({ data }: Props) {
  if (data.length === 0) return <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">No data</div>;

  const formatted = data.map((d) => ({
    ...d,
    dateLabel: format(parseISO(d.date), 'MMM dd'),
  }));

  const isPositive = formatted[formatted.length - 1]?.equity >= 0;

  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={formatted}>
        <defs>
          <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={isPositive ? '#34d399' : '#f87171'} stopOpacity={0.3} />
            <stop offset="95%" stopColor={isPositive ? '#34d399' : '#f87171'} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
        <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
        <Tooltip
          contentStyle={{ backgroundColor: '#111113', border: '1px solid #27272a', borderRadius: '8px', fontSize: '12px' }}
          labelStyle={{ color: '#71717a' }}
          formatter={(value: unknown) => [formatCurrency(Number(value)), 'Equity']}
        />
        <Area type="monotone" dataKey="equity" stroke={isPositive ? '#34d399' : '#f87171'} fill="url(#equityGradient)" strokeWidth={2} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
