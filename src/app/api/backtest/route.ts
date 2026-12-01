// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import { NextRequest } from 'next/server';
import { fetchHistoricalCandles } from '@/lib/market-data';
import { runBacktest } from '@/lib/backtesting';
import type { StrategyPreset } from '@/lib/backtesting';

export async function POST(request: NextRequest) {
  const { preset, symbol, interval, params } = await request.json();

  try {
    const candles = await fetchHistoricalCandles(symbol, interval);

    if (candles.length < 50) {
      return Response.json({ error: 'Not enough candle data' }, { status: 400 });
    }

    const results = runBacktest({
      preset: preset as StrategyPreset,
      params,
      candles,
    });

    return Response.json({ results });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Backtest error';
    return Response.json({ error: message }, { status: 500 });
  }
}
