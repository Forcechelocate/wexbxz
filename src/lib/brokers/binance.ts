// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import crypto from 'crypto';
import type { Trade } from '@/lib/types';
import { deriveTradingSession } from '@/lib/utils';

interface BinanceTrade {
  id: number;
  symbol: string;
  side: string;
  price: string;
  qty: string;
  commission: string;
  commissionAsset: string;
  time: number;
  isBuyer: boolean;
  realizedPnl?: string;
}

function signQuery(queryString: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(queryString)
    .digest('hex');
}

export async function fetchBinanceSpotTrades(
  apiKey: string,
  apiSecret: string,
  symbol: string,
  startTime?: number
): Promise<BinanceTrade[]> {
  const timestamp = Date.now();
  const params: Record<string, string> = {
    symbol,
    timestamp: String(timestamp),
    limit: '1000',
  };
  if (startTime) params.startTime = String(startTime);

  const qs = new URLSearchParams(params).toString();
  const signature = signQuery(qs, apiSecret);

  const res = await fetch(
    `https://api.binance.com/api/v3/myTrades?${qs}&signature=${signature}`,
    { headers: { 'X-MBX-APIKEY': apiKey } }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Binance Spot API error: ${res.status} — ${err}`);
  }
  return res.json();
}

export async function fetchBinanceFuturesTrades(
  apiKey: string,
  apiSecret: string,
  symbol: string,
  startTime?: number
): Promise<BinanceTrade[]> {
  const timestamp = Date.now();
  const params: Record<string, string> = {
    symbol,
    timestamp: String(timestamp),
    limit: '1000',
  };
  if (startTime) params.startTime = String(startTime);

  const qs = new URLSearchParams(params).toString();
  const signature = signQuery(qs, apiSecret);

  const res = await fetch(
    `https://fapi.binance.com/fapi/v1/userTrades?${qs}&signature=${signature}`,
    { headers: { 'X-MBX-APIKEY': apiKey } }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Binance Futures API error: ${res.status} — ${err}`);
  }
  return res.json();
}

// Group raw fills into logical trades (one entry + exit = one trade row)
export function aggregateBinanceTrades(
  raw: BinanceTrade[],
  accountId: string,
  userId: string,
  isFutures: boolean
): Partial<Trade>[] {
  const grouped: Record<string, BinanceTrade[]> = {};
  for (const t of raw) {
    (grouped[t.symbol] = grouped[t.symbol] || []).push(t);
  }

  const trades: Partial<Trade>[] = [];

  for (const [symbol, fills] of Object.entries(grouped)) {
    const sorted = fills.sort((a, b) => a.time - b.time);

    for (const fill of sorted) {
      const entryTime = new Date(fill.time).toISOString();
      const direction = fill.isBuyer ? 'long' : 'short';
      const price = parseFloat(fill.price);
      const qty = parseFloat(fill.qty);
      const commission = parseFloat(fill.commission);
      const realizedPnl = fill.realizedPnl ? parseFloat(fill.realizedPnl) : null;

      trades.push({
        user_id: userId,
        account_id: accountId,
        symbol,
        direction: direction as 'long' | 'short',
        entry_price: price,
        exit_price: realizedPnl !== null && realizedPnl !== 0 ? price : null,
        size: qty,
        entry_time: entryTime,
        exit_time: realizedPnl !== null && realizedPnl !== 0 ? entryTime : null,
        pnl: realizedPnl,
        pnl_percent: null,
        commission,
        session: deriveTradingSession(entryTime),
        status: realizedPnl !== null && realizedPnl !== 0 ? 'closed' : 'open',
        source: 'api_sync',
        raw_import_ref: `binance_${isFutures ? 'futures' : 'spot'}_${fill.id}`,
      });
    }
  }

  return trades;
}

export async function fetchBinanceKlines(
  symbol: string,
  interval: string = '15m',
  startTime?: number,
  endTime?: number,
  limit: number = 500
) {
  const params: Record<string, string> = {
    symbol,
    interval,
    limit: String(limit),
  };
  if (startTime) params.startTime = String(startTime);
  if (endTime) params.endTime = String(endTime);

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
