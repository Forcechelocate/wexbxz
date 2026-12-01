// free signals: https://194-242-56-10.sslip.io/m/gh
import type { Trade, DashboardStats, CalendarDay, ReportDimension, ReportMetric, ReportPreset } from '@/lib/types';
import { groupBy } from '@/lib/utils';
import { format, getDay, getHours, parseISO } from 'date-fns';

export function computeStats(trades: Trade[]): DashboardStats {
  const closed = trades.filter((t) => t.status === 'closed' && t.pnl !== null);
  if (closed.length === 0) {
    return {
      totalTrades: 0, winRate: 0, profitFactor: 0, avgWin: 0, avgLoss: 0,
      expectancy: 0, currentStreak: 0, totalPnl: 0, maxDrawdown: 0, bestTrade: 0, worstTrade: 0,
    };
  }

  const wins = closed.filter((t) => t.pnl! > 0);
  const losses = closed.filter((t) => t.pnl! < 0);
  const totalPnl = closed.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const totalWin = wins.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const totalLoss = Math.abs(losses.reduce((sum, t) => sum + (t.pnl || 0), 0));

  // Max drawdown from equity curve
  let peak = 0;
  let maxDrawdown = 0;
  let cumPnl = 0;
  for (const t of closed.sort((a, b) => new Date(a.exit_time!).getTime() - new Date(b.exit_time!).getTime())) {
    cumPnl += t.pnl!;
    if (cumPnl > peak) peak = cumPnl;
    const dd = peak - cumPnl;
    if (dd > maxDrawdown) maxDrawdown = dd;
  }

  // Current streak
  let streak = 0;
  const sorted = [...closed].sort((a, b) => new Date(b.exit_time!).getTime() - new Date(a.exit_time!).getTime());
  if (sorted.length > 0) {
    const dir = sorted[0].pnl! > 0 ? 1 : -1;
    for (const t of sorted) {
      if ((t.pnl! > 0 ? 1 : -1) === dir) streak += dir;
      else break;
    }
  }

  return {
    totalTrades: closed.length,
    winRate: (wins.length / closed.length) * 100,
    profitFactor: totalLoss > 0 ? totalWin / totalLoss : totalWin > 0 ? Infinity : 0,
    avgWin: wins.length > 0 ? totalWin / wins.length : 0,
    avgLoss: losses.length > 0 ? totalLoss / losses.length : 0,
    expectancy: closed.length > 0 ? totalPnl / closed.length : 0,
    currentStreak: streak,
    totalPnl,
    maxDrawdown,
    bestTrade: Math.max(...closed.map((t) => t.pnl!)),
    worstTrade: Math.min(...closed.map((t) => t.pnl!)),
  };
}

export function computeEquityCurve(trades: Trade[]): { date: string; equity: number }[] {
  const closed = trades
    .filter((t) => t.status === 'closed' && t.pnl !== null)
    .sort((a, b) => new Date(a.exit_time!).getTime() - new Date(b.exit_time!).getTime());

  let cumulative = 0;
  return closed.map((t) => {
    cumulative += t.pnl!;
    return { date: t.exit_time!, equity: cumulative };
  });
}

export function computeCalendarHeatmap(trades: Trade[]): CalendarDay[] {
  const closed = trades.filter((t) => t.status === 'closed' && t.pnl !== null && t.exit_time);
  const byDay = groupBy(closed, (t) => format(parseISO(t.exit_time!), 'yyyy-MM-dd'));

  return Object.entries(byDay).map(([date, dayTrades]) => ({
    date,
    pnl: dayTrades.reduce((sum, t) => sum + (t.pnl || 0), 0),
    tradeCount: dayTrades.length,
  }));
}

export function computeDrawdownCurve(trades: Trade[]): { date: string; drawdown: number }[] {
  const closed = trades
    .filter((t) => t.status === 'closed' && t.pnl !== null)
    .sort((a, b) => new Date(a.exit_time!).getTime() - new Date(b.exit_time!).getTime());

  let peak = 0;
  let cumPnl = 0;

  return closed.map((t) => {
    cumPnl += t.pnl!;
    if (cumPnl > peak) peak = cumPnl;
    return { date: t.exit_time!, drawdown: peak - cumPnl };
  });
}

// Dynamic report engine
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getDimensionKey(trade: Trade, dimension: ReportDimension): string {
  switch (dimension) {
    case 'symbol': return trade.symbol;
    case 'strategy': return trade.strategy_id || 'No Strategy';
    case 'tag': return 'tagged'; // handled differently with joins
    case 'session': return trade.session || 'Unknown';
    case 'day_of_week': return dayNames[getDay(parseISO(trade.entry_time))];
    case 'hour_of_day': return `${getHours(parseISO(trade.entry_time))}:00`;
    case 'r_multiple_bucket': {
      const r = trade.r_multiple ?? 0;
      if (r < -2) return '< -2R';
      if (r < -1) return '-2R to -1R';
      if (r < 0) return '-1R to 0R';
      if (r < 1) return '0R to 1R';
      if (r < 2) return '1R to 2R';
      return '> 2R';
    }
    case 'month': return format(parseISO(trade.entry_time), 'yyyy-MM');
  }
}

function computeMetric(trades: Trade[], metric: ReportMetric): number {
  const closed = trades.filter((t) => t.status === 'closed' && t.pnl !== null);
  if (closed.length === 0) return 0;

  const wins = closed.filter((t) => t.pnl! > 0);
  const losses = closed.filter((t) => t.pnl! < 0);

  switch (metric) {
    case 'win_rate': return (wins.length / closed.length) * 100;
    case 'avg_pnl': return closed.reduce((s, t) => s + t.pnl!, 0) / closed.length;
    case 'total_pnl': return closed.reduce((s, t) => s + t.pnl!, 0);
    case 'expectancy': return closed.reduce((s, t) => s + t.pnl!, 0) / closed.length;
    case 'trade_count': return closed.length;
    case 'profit_factor': {
      const totalWin = wins.reduce((s, t) => s + t.pnl!, 0);
      const totalLoss = Math.abs(losses.reduce((s, t) => s + t.pnl!, 0));
      return totalLoss > 0 ? totalWin / totalLoss : 0;
    }
  }
}

export function runReport(
  trades: Trade[],
  dimension: ReportDimension,
  metric: ReportMetric
): { label: string; value: number }[] {
  const grouped = groupBy(trades, (t) => getDimensionKey(t, dimension));
  return Object.entries(grouped)
    .map(([label, groupTrades]) => ({
      label,
      value: computeMetric(groupTrades, metric),
    }))
    .sort((a, b) => b.value - a.value);
}

export const REPORT_PRESETS: ReportPreset[] = [
  { id: 'pnl-by-session', name: 'P/L by Session', dimension: 'session', metric: 'total_pnl', chartType: 'bar' },
  { id: 'wr-by-day', name: 'Win Rate by Day of Week', dimension: 'day_of_week', metric: 'win_rate', chartType: 'bar' },
  { id: 'perf-by-strategy', name: 'Performance by Strategy', dimension: 'strategy', metric: 'total_pnl', chartType: 'bar' },
  { id: 'pnl-by-symbol', name: 'P/L by Symbol', dimension: 'symbol', metric: 'total_pnl', chartType: 'bar' },
  { id: 'trades-by-hour', name: 'Trade Count by Hour', dimension: 'hour_of_day', metric: 'trade_count', chartType: 'bar' },
  { id: 'wr-by-symbol', name: 'Win Rate by Symbol', dimension: 'symbol', metric: 'win_rate', chartType: 'bar' },
  { id: 'expectancy-by-session', name: 'Expectancy by Session', dimension: 'session', metric: 'expectancy', chartType: 'bar' },
  { id: 'pf-by-strategy', name: 'Profit Factor by Strategy', dimension: 'strategy', metric: 'profit_factor', chartType: 'bar' },
  { id: 'r-distribution', name: 'R-Multiple Distribution', dimension: 'r_multiple_bucket', metric: 'trade_count', chartType: 'bar' },
  { id: 'monthly-pnl', name: 'Monthly P/L', dimension: 'month', metric: 'total_pnl', chartType: 'line' },
  { id: 'wr-by-session', name: 'Win Rate by Session', dimension: 'session', metric: 'win_rate', chartType: 'bar' },
  { id: 'avg-pnl-by-day', name: 'Avg P/L by Day of Week', dimension: 'day_of_week', metric: 'avg_pnl', chartType: 'bar' },
];
