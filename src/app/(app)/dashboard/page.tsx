// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { computeStats, computeEquityCurve, computeCalendarHeatmap, computeDrawdownCurve } from '@/lib/analytics';
import type { Trade, DashboardStats, CalendarDay } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatPercent, pnlColor } from '@/lib/utils';
import { TrendingUp, TrendingDown, Target, Percent, BarChart3, Flame, Award, AlertTriangle } from 'lucide-react';
import { EquityCurveChart } from '@/components/charts/equity-curve';
import { DrawdownChart } from '@/components/charts/drawdown-chart';
import { CalendarHeatmap } from '@/components/charts/calendar-heatmap';

export default function DashboardPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [equityCurve, setEquityCurve] = useState<{ date: string; equity: number }[]>([]);
  const [drawdownCurve, setDrawdownCurve] = useState<{ date: string; drawdown: number }[]>([]);
  const [calendarData, setCalendarData] = useState<CalendarDay[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTrades = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('trades')
      .select('*')
      .order('entry_time', { ascending: true });

    if (data) {
      setTrades(data);
      setStats(computeStats(data));
      setEquityCurve(computeEquityCurve(data));
      setDrawdownCurve(computeDrawdownCurve(data));
      setCalendarData(computeCalendarHeatmap(data));
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchTrades(); }, [fetchTrades]);

  if (loading) return <DashboardSkeleton />;

  const statCards = stats ? [
    { label: 'Total P/L', value: formatCurrency(stats.totalPnl), icon: stats.totalPnl >= 0 ? TrendingUp : TrendingDown, color: pnlColor(stats.totalPnl) },
    { label: 'Win Rate', value: `${stats.winRate.toFixed(1)}%`, icon: Target, color: stats.winRate >= 50 ? 'text-emerald-400' : 'text-red-400' },
    { label: 'Profit Factor', value: stats.profitFactor === Infinity ? '∞' : stats.profitFactor.toFixed(2), icon: BarChart3, color: stats.profitFactor >= 1.5 ? 'text-emerald-400' : stats.profitFactor >= 1 ? 'text-amber-400' : 'text-red-400' },
    { label: 'Expectancy', value: formatCurrency(stats.expectancy), icon: Percent, color: pnlColor(stats.expectancy) },
    { label: 'Avg Win', value: formatCurrency(stats.avgWin), icon: TrendingUp, color: 'text-emerald-400' },
    { label: 'Avg Loss', value: formatCurrency(stats.avgLoss), icon: TrendingDown, color: 'text-red-400' },
    { label: 'Streak', value: `${stats.currentStreak > 0 ? '+' : ''}${stats.currentStreak}`, icon: Flame, color: stats.currentStreak > 0 ? 'text-emerald-400' : 'text-red-400' },
    { label: 'Max Drawdown', value: formatCurrency(stats.maxDrawdown), icon: AlertTriangle, color: 'text-red-400' },
  ] : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">{trades.length} trades tracked</p>
        </div>
      </div>

      {trades.length === 0 ? (
        <EmptyDashboard />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {statCards.map((s) => (
              <Card key={s.label} className="card-hover">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
                    <s.icon className={`h-4 w-4 ${s.color}`} />
                  </div>
                  <p className={`mt-1 text-xl font-bold stat-value ${s.color}`}>{s.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="card-hover">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Equity Curve</CardTitle>
              </CardHeader>
              <CardContent>
                <EquityCurveChart data={equityCurve} />
              </CardContent>
            </Card>
            <Card className="card-hover">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Drawdown</CardTitle>
              </CardHeader>
              <CardContent>
                <DrawdownChart data={drawdownCurve} />
              </CardContent>
            </Card>
          </div>

          <Card className="card-hover">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Daily P/L Heatmap</CardTitle>
            </CardHeader>
            <CardContent>
              <CalendarHeatmap data={calendarData} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function EmptyDashboard() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-16">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mb-4">
          <Award className="h-7 w-7 text-primary" />
        </div>
        <h3 className="text-lg font-semibold">No trades yet</h3>
        <p className="mt-1 text-sm text-muted-foreground text-center max-w-sm">
          Log your first trade manually, connect a Binance account, or import a broker statement to get started.
        </p>
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div><Skeleton className="h-8 w-32" /><Skeleton className="mt-1 h-4 w-24" /></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-4 w-20" /><Skeleton className="mt-2 h-6 w-16" /></CardContent></Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardContent className="p-6"><Skeleton className="h-[200px] w-full" /></CardContent></Card>
        <Card><CardContent className="p-6"><Skeleton className="h-[200px] w-full" /></CardContent></Card>
      </div>
    </div>
  );
}
