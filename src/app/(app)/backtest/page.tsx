// free signals: https://194-242-56-10.sslip.io/m/gh
'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { EquityCurveChart } from '@/components/charts/equity-curve';
import { formatCurrency } from '@/lib/utils';
import type { BacktestResults } from '@/lib/types';
import type { StrategyPreset } from '@/lib/backtesting';
import { FlaskConical, TrendingUp, TrendingDown, Target, BarChart3 } from 'lucide-react';

const presetLabels: Record<StrategyPreset, string> = {
  ma_cross: 'Moving Average Cross',
  rsi_threshold: 'RSI Threshold',
  session_sweep: 'Session Liquidity Sweep',
  opening_range_breakout: 'Opening Range Breakout',
};

const presetParams: Record<StrategyPreset, { key: string; label: string; defaultVal: number }[]> = {
  ma_cross: [
    { key: 'fastPeriod', label: 'Fast MA', defaultVal: 9 },
    { key: 'slowPeriod', label: 'Slow MA', defaultVal: 21 },
    { key: 'stopPct', label: 'Stop %', defaultVal: 1 },
  ],
  rsi_threshold: [
    { key: 'period', label: 'RSI Period', defaultVal: 14 },
    { key: 'oversold', label: 'Oversold', defaultVal: 30 },
    { key: 'overbought', label: 'Overbought', defaultVal: 70 },
    { key: 'stopPct', label: 'Stop %', defaultVal: 1 },
  ],
  session_sweep: [
    { key: 'sessionStartHour', label: 'Session Start (UTC)', defaultVal: 8 },
    { key: 'sessionEndHour', label: 'Session End (UTC)', defaultVal: 12 },
    { key: 'stopPct', label: 'Stop %', defaultVal: 0.5 },
  ],
  opening_range_breakout: [
    { key: 'rangeMinutes', label: 'Range (min)', defaultVal: 30 },
    { key: 'stopPct', label: 'Stop %', defaultVal: 0.5 },
  ],
};

export default function BacktestPage() {
  const [preset, setPreset] = useState<StrategyPreset>('ma_cross');
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [interval, setInterval] = useState('15min');
  const [params, setParams] = useState<Record<string, number>>({});
  const [results, setResults] = useState<BacktestResults | null>(null);
  const [loading, setLoading] = useState(false);

  const currentParams = presetParams[preset];

  const getParam = (key: string, def: number) => params[key] ?? def;

  const runBacktest = async () => {
    setLoading(true);
    try {
      const paramValues: Record<string, number> = {};
      currentParams.forEach((p) => { paramValues[p.key] = getParam(p.key, p.defaultVal); });

      const res = await fetch('/api/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preset, symbol, interval, params: paramValues }),
      });
      const data = await res.json();
      if (data.results) setResults(data.results);
    } catch { /* empty */ }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Backtesting</h1>
        <p className="text-sm text-muted-foreground">Test rule-based strategies against historical candles</p>
      </div>

      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Strategy Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Strategy</Label>
              <Select value={preset} onValueChange={(v) => { setPreset(v as StrategyPreset); setParams({}); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(presetLabels).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Symbol</Label>
              <Input value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Timeframe</Label>
              <Select value={interval} onValueChange={setInterval}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="5min">5m</SelectItem>
                  <SelectItem value="15min">15m</SelectItem>
                  <SelectItem value="1h">1H</SelectItem>
                  <SelectItem value="4h">4H</SelectItem>
                  <SelectItem value="1day">1D</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {currentParams.map((p) => (
              <div key={p.key} className="space-y-1">
                <Label className="text-xs">{p.label}</Label>
                <Input type="number" step="any" value={getParam(p.key, p.defaultVal)} onChange={(e) => setParams({ ...params, [p.key]: parseFloat(e.target.value) })} />
              </div>
            ))}
          </div>
          <Button onClick={runBacktest} disabled={loading}>
            <FlaskConical className="mr-2 h-4 w-4" />
            {loading ? 'Running...' : 'Run Backtest'}
          </Button>
        </CardContent>
      </Card>

      {loading && <Skeleton className="h-[400px] w-full" />}

      {results && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Total Trades', value: results.total_trades, icon: BarChart3, color: 'text-foreground' },
              { label: 'Win Rate', value: `${results.win_rate.toFixed(1)}%`, icon: Target, color: results.win_rate >= 50 ? 'text-emerald-400' : 'text-red-400' },
              { label: 'Profit Factor', value: results.profit_factor.toFixed(2), icon: TrendingUp, color: results.profit_factor >= 1 ? 'text-emerald-400' : 'text-red-400' },
              { label: 'Expectancy', value: formatCurrency(results.expectancy), icon: results.expectancy >= 0 ? TrendingUp : TrendingDown, color: results.expectancy >= 0 ? 'text-emerald-400' : 'text-red-400' },
            ].map((s) => (
              <Card key={s.label} className="card-hover">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <s.icon className={`h-4 w-4 ${s.color}`} />
                  </div>
                  <p className={`mt-1 text-xl font-bold stat-value ${s.color}`}>{s.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="card-hover">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Backtest Equity Curve</CardTitle>
            </CardHeader>
            <CardContent>
              <EquityCurveChart data={results.equity_curve} />
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Trade Log ({results.trades.length} trades)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-[300px] overflow-auto">
                <table className="w-full text-xs">
                  <thead className="text-muted-foreground border-b border-border">
                    <tr><th className="py-2 text-left">Entry</th><th className="text-left">Direction</th><th className="text-right">Entry $</th><th className="text-right">Exit $</th><th className="text-right">P/L</th><th className="text-right">R</th></tr>
                  </thead>
                  <tbody>
                    {results.trades.slice(0, 100).map((t, i) => (
                      <tr key={i} className="border-b border-border/50 hover:bg-accent/50">
                        <td className="py-1.5">{new Date(t.entry_time).toLocaleDateString()}</td>
                        <td className={t.direction === 'long' ? 'text-emerald-400' : 'text-red-400'}>{t.direction}</td>
                        <td className="text-right font-mono">{t.entry_price.toFixed(2)}</td>
                        <td className="text-right font-mono">{t.exit_price.toFixed(2)}</td>
                        <td className={`text-right font-mono font-semibold ${t.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{t.pnl.toFixed(2)}</td>
                        <td className={`text-right font-mono ${t.r_multiple >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{t.r_multiple.toFixed(1)}R</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
