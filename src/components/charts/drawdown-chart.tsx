'use client';

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { format, parseISO } from 'date-fns';
import { formatCurrency } from '@/lib/utils';

interface Props {
  data: { date: string; drawdown: number }[];
}

export function DrawdownChart({ data }: Props) {
  if (data.length === 0) return <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">No data</div>;

  const formatted = data.map((d) => ({
    ...d,
    drawdown: -d.drawdown,
    dateLabel: format(parseISO(d.date), 'MMM dd'),
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={formatted}>
        <defs>
          <linearGradient id="ddGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#f87171" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
        <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
        <Tooltip
          contentStyle={{ backgroundColor: '#111113', border: '1px solid #27272a', borderRadius: '8px', fontSize: '12px' }}
          formatter={(value: unknown) => [formatCurrency(Math.abs(Number(value))), 'Drawdown']}
        />
        <Area type="monotone" dataKey="drawdown" stroke="#f87171" fill="url(#ddGradient)" strokeWidth={2} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
