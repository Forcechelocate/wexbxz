'use client';

import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface Props {
  data: { label: string; value: number }[];
  chartType: 'bar' | 'line' | 'pie';
  metric: string;
}

export function ReportChart({ data, chartType, metric }: Props) {
  if (data.length === 0) {
    return <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">No data for this report</div>;
  }

  const tooltipStyle = {
    contentStyle: { backgroundColor: '#111113', border: '1px solid #27272a', borderRadius: '8px', fontSize: '12px' },
    labelStyle: { color: '#a1a1aa' },
  };

  if (chartType === 'line') {
    return (
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} angle={-45} textAnchor="end" height={60} />
          <YAxis tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
          <Tooltip {...tooltipStyle} formatter={(v: unknown) => [Number(v).toFixed(2), metric]} />
          <Line type="monotone" dataKey="value" stroke="#d4a047" strokeWidth={2} dot={{ r: 3, fill: '#d4a047' }} />
        </LineChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} angle={-45} textAnchor="end" height={60} />
        <YAxis tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
        <Tooltip {...tooltipStyle} formatter={(v: unknown) => [Number(v).toFixed(2), metric]} />
        <Bar dataKey="value" fill="#d4a047" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
