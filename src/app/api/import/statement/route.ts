// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { parseCSVStatement, parseMT4HTMLStatement, convertToTradeRows } from '@/lib/brokers/statement-parser';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get('file') as File;
  const accountId = formData.get('accountId') as string;

  if (!file || !accountId) return Response.json({ error: 'Missing file or accountId' }, { status: 400 });

  const { data: account } = await supabase.from('connected_accounts').select('*').eq('id', accountId).single();
  if (!account) return Response.json({ error: 'Account not found' }, { status: 404 });

  const text = await file.text();
  const isHTML = file.name.endsWith('.html') || file.name.endsWith('.htm') || text.trim().startsWith('<');
  const broker = account.broker as 'xm' | 'exness';

  let parsed;
  if (isHTML) {
    parsed = parseMT4HTMLStatement(text);
  } else {
    parsed = parseCSVStatement(text, broker);
  }

  if (parsed.length === 0) return Response.json({ error: 'No trades found in file' }, { status: 400 });

  const tradeRows = convertToTradeRows(parsed, accountId, user.id, broker);

  let imported = 0;
  for (const trade of tradeRows) {
    const { error } = await supabase.from('trades').upsert(trade, { onConflict: 'user_id,raw_import_ref', ignoreDuplicates: true });
    if (!error) imported++;
  }

  return Response.json({ success: true, imported, total: parsed.length });
}
