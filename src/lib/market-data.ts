// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import type { Candle } from '@/lib/types';

// Fetches historical OHLC candles for forex/gold via Twelve Data, crypto via Binance public API
export async function fetchHistoricalCandles(
  symbol: string,
  interval: string = '15min',
  startDate?: string,
  endDate?: string
): Promise<Candle[]> {
  const isCrypto = symbol.includes('USDT') || symbol.includes('BTC') || symbol.includes('ETH');

  if (isCrypto) {
    return fetchBinancePublicCandles(symbol, mapIntervalToBinance(interval), startDate, endDate);
  }
  return fetchTwelveDataCandles(symbol, interval, startDate, endDate);
}

function mapIntervalToBinance(interval: string): string {
  const map: Record<string, string> = {
    '1min': '1m', '5min': '5m', '15min': '15m', '30min': '30m',
    '1h': '1h', '4h': '4h', '1day': '1d', '1week': '1w',
  };
  return map[interval] || '15m';
}

async function fetchBinancePublicCandles(
  symbol: string,
  interval: string,
  startDate?: string,
  endDate?: string
): Promise<Candle[]> {
  const params: Record<string, string> = { symbol, interval, limit: '1000' };
  if (startDate) params.startTime = String(new Date(startDate).getTime());
  if (endDate) params.endTime = String(new Date(endDate).getTime());

  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`https://api.binance.com/api/v3/klines?${qs}`);
  if (!res.ok) throw new Error(`Binance klines error: ${res.status}`);

  const data: number[][] = await res.json();
  return data.map((k) => ({
    time: Math.floor(k[0] / 1000),
    open: parseFloat(String(k[1])),
    high: parseFloat(String(k[2])),
    low: parseFloat(String(k[3])),
    close: parseFloat(String(k[4])),
    volume: parseFloat(String(k[5])),
  }));
}

async function fetchTwelveDataCandles(
  symbol: string,
  interval: string,
  startDate?: string,
  endDate?: string
): Promise<Candle[]> {
  const apiKey = process.env.TWELVEDATA_API_KEY;
  if (!apiKey) throw new Error('TWELVEDATA_API_KEY not configured');

  // Map common forex symbols to Twelve Data format
  const symbolMap: Record<string, string> = {
    XAUUSD: 'XAU/USD',
    EURUSD: 'EUR/USD',
    GBPUSD: 'GBP/USD',
    USDJPY: 'USD/JPY',
  };

  const mappedSymbol = symbolMap[symbol.toUpperCase()] || symbol;
  const params: Record<string, string> = {
    symbol: mappedSymbol,
    interval,
    apikey: apiKey,
    outputsize: '500',
    format: 'JSON',
  };
  if (startDate) params.start_date = startDate;
  if (endDate) params.end_date = endDate;

  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`https://api.twelvedata.com/time_series?${qs}`);
  if (!res.ok) throw new Error(`Twelve Data API error: ${res.status}`);

  const data = await res.json();
  if (data.status === 'error') throw new Error(data.message);

  const values = data.values || [];
  return values
    .map((v: Record<string, string>) => ({
      time: Math.floor(new Date(v.datetime).getTime() / 1000),
      open: parseFloat(v.open),
      high: parseFloat(v.high),
      low: parseFloat(v.low),
      close: parseFloat(v.close),
      volume: v.volume ? parseFloat(v.volume) : undefined,
    }))
    .reverse(); // Twelve Data returns newest first
}
