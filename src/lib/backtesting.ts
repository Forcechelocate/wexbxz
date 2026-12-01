// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import type { Candle, BacktestResults, BacktestTrade } from '@/lib/types';

export type StrategyPreset = 'ma_cross' | 'rsi_threshold' | 'session_sweep' | 'opening_range_breakout';

export interface BacktestConfig {
  preset: StrategyPreset;
  params: Record<string, number>;
  candles: Candle[];
}

function sma(data: number[], period: number): (number | null)[] {
  const result: (number | null)[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) { result.push(null); continue; }
    const slice = data.slice(i - period + 1, i + 1);
    result.push(slice.reduce((a, b) => a + b, 0) / period);
  }
  return result;
}

function rsi(closes: number[], period: number): (number | null)[] {
  const result: (number | null)[] = new Array(period).fill(null);
  let avgGain = 0, avgLoss = 0;

  for (let i = 1; i <= period; i++) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) avgGain += change;
    else avgLoss += Math.abs(change);
  }
  avgGain /= period;
  avgLoss /= period;
  result.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));

  for (let i = period + 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(change, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-change, 0)) / period;
    result.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));
  }
  return result;
}

export function runBacktest(config: BacktestConfig): BacktestResults {
  const { preset, params, candles } = config;

  switch (preset) {
    case 'ma_cross': return maCrossBacktest(candles, params.fastPeriod ?? 9, params.slowPeriod ?? 21, params.stopPct ?? 1);
    case 'rsi_threshold': return rsiBacktest(candles, params.period ?? 14, params.oversold ?? 30, params.overbought ?? 70, params.stopPct ?? 1);
    case 'session_sweep': return sessionSweepBacktest(candles, params.sessionStartHour ?? 8, params.sessionEndHour ?? 12, params.stopPct ?? 0.5);
    case 'opening_range_breakout': return orbBacktest(candles, params.rangeMinutes ?? 30, params.stopPct ?? 0.5);
  }
}

function maCrossBacktest(candles: Candle[], fast: number, slow: number, stopPct: number): BacktestResults {
  const closes = candles.map((c) => c.close);
  const fastMA = sma(closes, fast);
  const slowMA = sma(closes, slow);
  const trades: BacktestTrade[] = [];
  let position: { direction: 'long' | 'short'; entryPrice: number; entryTime: number } | null = null;

  for (let i = 1; i < candles.length; i++) {
    const fPrev = fastMA[i - 1], sPrev = slowMA[i - 1];
    const fCurr = fastMA[i], sCurr = slowMA[i];
    if (!fPrev || !sPrev || !fCurr || !sCurr) continue;

    if (!position) {
      if (fPrev <= sPrev && fCurr > sCurr) {
        position = { direction: 'long', entryPrice: candles[i].close, entryTime: candles[i].time };
      } else if (fPrev >= sPrev && fCurr < sCurr) {
        position = { direction: 'short', entryPrice: candles[i].close, entryTime: candles[i].time };
      }
    } else {
      const stopHit = position.direction === 'long'
        ? candles[i].low <= position.entryPrice * (1 - stopPct / 100)
        : candles[i].high >= position.entryPrice * (1 + stopPct / 100);

      const crossExit = position.direction === 'long'
        ? fPrev >= sPrev && fCurr < sCurr
        : fPrev <= sPrev && fCurr > sCurr;

      if (stopHit || crossExit) {
        const exitPrice = stopHit
          ? position.entryPrice * (1 + (position.direction === 'long' ? -1 : 1) * stopPct / 100)
          : candles[i].close;
        const pnl = position.direction === 'long'
          ? exitPrice - position.entryPrice
          : position.entryPrice - exitPrice;
        trades.push({
          entry_time: new Date(position.entryTime * 1000).toISOString(),
          exit_time: new Date(candles[i].time * 1000).toISOString(),
          direction: position.direction,
          entry_price: position.entryPrice,
          exit_price: exitPrice,
          pnl,
          r_multiple: pnl / (position.entryPrice * stopPct / 100),
        });
        position = null;
      }
    }
  }

  return buildResults(trades);
}

function rsiBacktest(candles: Candle[], period: number, oversold: number, overbought: number, stopPct: number): BacktestResults {
  const closes = candles.map((c) => c.close);
  const rsiValues = rsi(closes, period);
  const trades: BacktestTrade[] = [];
  let position: { direction: 'long' | 'short'; entryPrice: number; entryTime: number } | null = null;

  for (let i = 1; i < candles.length; i++) {
    const prev = rsiValues[i - 1], curr = rsiValues[i];
    if (prev === null || curr === null) continue;

    if (!position) {
      if (prev <= oversold && curr > oversold) {
        position = { direction: 'long', entryPrice: candles[i].close, entryTime: candles[i].time };
      } else if (prev >= overbought && curr < overbought) {
        position = { direction: 'short', entryPrice: candles[i].close, entryTime: candles[i].time };
      }
    } else {
      const stopHit = position.direction === 'long'
        ? candles[i].low <= position.entryPrice * (1 - stopPct / 100)
        : candles[i].high >= position.entryPrice * (1 + stopPct / 100);

      const signalExit = position.direction === 'long' ? curr >= overbought : curr <= oversold;

      if (stopHit || signalExit) {
        const exitPrice = stopHit
          ? position.entryPrice * (1 + (position.direction === 'long' ? -1 : 1) * stopPct / 100)
          : candles[i].close;
        const pnl = position.direction === 'long' ? exitPrice - position.entryPrice : position.entryPrice - exitPrice;
        trades.push({
          entry_time: new Date(position.entryTime * 1000).toISOString(),
          exit_time: new Date(candles[i].time * 1000).toISOString(),
          direction: position.direction, entry_price: position.entryPrice, exit_price: exitPrice,
          pnl, r_multiple: pnl / (position.entryPrice * stopPct / 100),
        });
        position = null;
      }
    }
  }
  return buildResults(trades);
}

function sessionSweepBacktest(candles: Candle[], startHour: number, endHour: number, stopPct: number): BacktestResults {
  const trades: BacktestTrade[] = [];
  let sessionHigh = -Infinity, sessionLow = Infinity;
  let sessionActive = false;
  let position: { direction: 'long' | 'short'; entryPrice: number; entryTime: number } | null = null;

  for (let i = 0; i < candles.length; i++) {
    const hour = new Date(candles[i].time * 1000).getUTCHours();

    if (hour >= startHour && hour < endHour) {
      sessionHigh = Math.max(sessionHigh, candles[i].high);
      sessionLow = Math.min(sessionLow, candles[i].low);
      sessionActive = true;
    } else if (sessionActive && hour >= endHour) {
      sessionActive = false;
      // Look for sweeps after session
      if (!position) {
        if (candles[i].low < sessionLow && candles[i].close > sessionLow) {
          position = { direction: 'long', entryPrice: candles[i].close, entryTime: candles[i].time };
        } else if (candles[i].high > sessionHigh && candles[i].close < sessionHigh) {
          position = { direction: 'short', entryPrice: candles[i].close, entryTime: candles[i].time };
        }
      }
    }

    if (position && !sessionActive) {
      const stopHit = position.direction === 'long'
        ? candles[i].low <= position.entryPrice * (1 - stopPct / 100)
        : candles[i].high >= position.entryPrice * (1 + stopPct / 100);

      const hoursSince = (candles[i].time - position.entryTime) / 3600;
      if (stopHit || hoursSince > 8) {
        const exitPrice = stopHit
          ? position.entryPrice * (1 + (position.direction === 'long' ? -1 : 1) * stopPct / 100)
          : candles[i].close;
        const pnl = position.direction === 'long' ? exitPrice - position.entryPrice : position.entryPrice - exitPrice;
        trades.push({
          entry_time: new Date(position.entryTime * 1000).toISOString(),
          exit_time: new Date(candles[i].time * 1000).toISOString(),
          direction: position.direction, entry_price: position.entryPrice, exit_price: exitPrice,
          pnl, r_multiple: pnl / (position.entryPrice * stopPct / 100),
        });
        position = null;
      }
    }

    if (hour === 0) { sessionHigh = -Infinity; sessionLow = Infinity; }
  }
  return buildResults(trades);
}

function orbBacktest(candles: Candle[], rangeMinutes: number, stopPct: number): BacktestResults {
  const trades: BacktestTrade[] = [];
  let rangeHigh = -Infinity, rangeLow = Infinity;
  let rangeSet = false, dayStart = 0;
  let position: { direction: 'long' | 'short'; entryPrice: number; entryTime: number } | null = null;

  for (let i = 0; i < candles.length; i++) {
    const d = new Date(candles[i].time * 1000);
    const hour = d.getUTCHours();
    const minuteOfDay = hour * 60 + d.getUTCMinutes();

    if (hour === 0 && (!dayStart || candles[i].time - dayStart > 3600)) {
      rangeHigh = -Infinity; rangeLow = Infinity; rangeSet = false;
      dayStart = candles[i].time;
    }

    if (minuteOfDay < rangeMinutes) {
      rangeHigh = Math.max(rangeHigh, candles[i].high);
      rangeLow = Math.min(rangeLow, candles[i].low);
    } else if (!rangeSet && rangeHigh > -Infinity) {
      rangeSet = true;
    }

    if (rangeSet && !position) {
      if (candles[i].close > rangeHigh) {
        position = { direction: 'long', entryPrice: candles[i].close, entryTime: candles[i].time };
      } else if (candles[i].close < rangeLow) {
        position = { direction: 'short', entryPrice: candles[i].close, entryTime: candles[i].time };
      }
    }

    if (position) {
      const stopHit = position.direction === 'long'
        ? candles[i].low <= position.entryPrice * (1 - stopPct / 100)
        : candles[i].high >= position.entryPrice * (1 + stopPct / 100);
      const eod = hour >= 22;

      if (stopHit || eod) {
        const exitPrice = stopHit
          ? position.entryPrice * (1 + (position.direction === 'long' ? -1 : 1) * stopPct / 100)
          : candles[i].close;
        const pnl = position.direction === 'long' ? exitPrice - position.entryPrice : position.entryPrice - exitPrice;
        trades.push({
          entry_time: new Date(position.entryTime * 1000).toISOString(),
          exit_time: new Date(candles[i].time * 1000).toISOString(),
          direction: position.direction, entry_price: position.entryPrice, exit_price: exitPrice,
          pnl, r_multiple: pnl / (position.entryPrice * stopPct / 100),
        });
        position = null;
      }
    }
  }
  return buildResults(trades);
}

function buildResults(trades: BacktestTrade[]): BacktestResults {
  const wins = trades.filter((t) => t.pnl > 0);
  const losses = trades.filter((t) => t.pnl <= 0);
  const totalWin = wins.reduce((s, t) => s + t.pnl, 0);
  const totalLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));

  let peak = 0, maxDD = 0, cum = 0;
  const equityCurve = trades.map((t) => {
    cum += t.pnl;
    if (cum > peak) peak = cum;
    if (peak - cum > maxDD) maxDD = peak - cum;
    return { date: t.exit_time, equity: cum };
  });

  return {
    total_trades: trades.length,
    wins: wins.length,
    losses: losses.length,
    win_rate: trades.length > 0 ? (wins.length / trades.length) * 100 : 0,
    profit_factor: totalLoss > 0 ? totalWin / totalLoss : 0,
    expectancy: trades.length > 0 ? cum / trades.length : 0,
    max_drawdown: maxDD,
    equity_curve: equityCurve,
    trades,
  };
}
