// free signals: https://194-242-56-10.sslip.io/m/gh
import { NextRequest } from 'next/server';
import { fetchHistoricalCandles } from '@/lib/market-data';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const symbol = searchParams.get('symbol') || 'BTCUSDT';
  const interval = searchParams.get('interval') || '15min';
  const startDate = searchParams.get('startDate') || undefined;
  const endDate = searchParams.get('endDate') || undefined;

  try {
    const candles = await fetchHistoricalCandles(symbol, interval, startDate, endDate);
    return Response.json({ candles });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return Response.json({ error: message }, { status: 500 });
  }
}
