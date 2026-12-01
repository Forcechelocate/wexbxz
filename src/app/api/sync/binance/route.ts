// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import { NextRequest } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { createClient } from '@/lib/supabase/server';
import { decrypt } from '@/lib/encryption';
import { fetchBinanceSpotTrades, fetchBinanceFuturesTrades, aggregateBinanceTrades } from '@/lib/brokers/binance';

const SYMBOLS_SPOT = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT'];
const SYMBOLS_FUTURES = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT'];

export async function POST(request: NextRequest) {
  const isCron = request.headers.get('authorization') === `Bearer ${process.env.CRON_SECRET}`;

  let accounts;
  if (isCron) {
    const serviceClient = await createServiceClient();
    const { data } = await serviceClient.from('connected_accounts').select('*').in('broker', ['binance_spot', 'binance_futures']).eq('is_active', true);
    accounts = data;
  } else {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await request.json();
    const { data } = await supabase.from('connected_accounts').select('*').eq('id', body.accountId).single();
    accounts = data ? [data] : [];
  }

  if (!accounts || accounts.length === 0) return Response.json({ error: 'No accounts found' }, { status: 404 });

  const serviceClient = await createServiceClient();
  let totalSynced = 0;

  for (const account of accounts) {
    if (!account.api_key_encrypted || !account.api_secret_encrypted) continue;

    const apiKey = decrypt(account.api_key_encrypted);
    const apiSecret = decrypt(account.api_secret_encrypted);
    const isFutures = account.broker === 'binance_futures';
    const symbols = isFutures ? SYMBOLS_FUTURES : SYMBOLS_SPOT;

    for (const symbol of symbols) {
      try {
        const raw = isFutures
          ? await fetchBinanceFuturesTrades(apiKey, apiSecret, symbol)
          : await fetchBinanceSpotTrades(apiKey, apiSecret, symbol);

        const trades = aggregateBinanceTrades(raw, account.id, account.user_id, isFutures);

        for (const trade of trades) {
          await serviceClient.from('trades').upsert(trade, { onConflict: 'user_id,raw_import_ref', ignoreDuplicates: true });
          totalSynced++;
        }
      } catch (e) {
        console.error(`Sync error for ${symbol} on account ${account.id}:`, e);
      }
    }
  }

  return Response.json({ success: true, synced: totalSynced });
}
