// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { runReport, REPORT_PRESETS } from '@/lib/analytics';
import type { Trade, ReportDimension, ReportMetric } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ReportChart } from '@/components/charts/report-chart';
import { Skeleton } from '@/components/ui/skeleton';

const dimensions: { value: ReportDimension; label: string }[] = [
  { value: 'symbol', label: 'Symbol' }, { value: 'strategy', label: 'Strategy' },
  { value: 'session', label: 'Session' }, { value: 'day_of_week', label: 'Day of Week' },
  { value: 'hour_of_day', label: 'Hour of Day' }, { value: 'r_multiple_bucket', label: 'R-Multiple' },
  { value: 'month', label: 'Month' },
];
const metrics: { value: ReportMetric; label: string }[] = [
  { value: 'total_pnl', label: 'Total P/L' }, { value: 'win_rate', label: 'Win Rate' },
  { value: 'avg_pnl', label: 'Avg P/L' }, { value: 'expectancy', label: 'Expectancy' },
  { value: 'trade_count', label: 'Trade Count' }, { value: 'profit_factor', label: 'Profit Factor' },
];

export default function AnalyticsPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [dimension, setDimension] = useState<ReportDimension>('session');
  const [metric, setMetric] = useState<ReportMetric>('total_pnl');
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');

  const fetchTrades = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.from('trades').select('*').eq('status', 'closed');
    if (data) setTrades(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchTrades(); }, [fetchTrades]);

  const reportData = runReport(trades, dimension, metric);

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-[400px] w-full" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">Dynamic report engine — pick a dimension and metric</p>
      </div>

      <Tabs defaultValue="custom">
        <TabsList>
          <TabsTrigger value="custom">Custom Report</TabsTrigger>
          <TabsTrigger value="presets">Presets</TabsTrigger>
        </TabsList>

        <TabsContent value="custom" className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="w-48">
              <Select value={dimension} onValueChange={(v) => setDimension(v as ReportDimension)}>
                <SelectTrigger><SelectValue placeholder="Dimension" /></SelectTrigger>
                <SelectContent>
                  {dimensions.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <Select value={metric} onValueChange={(v) => setMetric(v as ReportMetric)}>
                <SelectTrigger><SelectValue placeholder="Metric" /></SelectTrigger>
                <SelectContent>
                  {metrics.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="w-32">
              <Select value={chartType} onValueChange={(v) => setChartType(v as 'bar' | 'line')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bar">Bar</SelectItem>
                  <SelectItem value="line">Line</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Card className="card-hover">
            <CardContent className="p-6">
              <ReportChart data={reportData} chartType={chartType} metric={metric} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="presets">
          <div className="grid gap-4 md:grid-cols-2">
            {REPORT_PRESETS.map((preset) => {
              const data = runReport(trades, preset.dimension, preset.metric);
              return (
                <Card key={preset.id} className="card-hover">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{preset.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ReportChart data={data} chartType={preset.chartType} metric={preset.metric} />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
