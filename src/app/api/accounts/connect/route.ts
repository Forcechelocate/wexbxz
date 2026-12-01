// free signals: https://194-242-56-10.sslip.io/m/gh
import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { encrypt } from '@/lib/encryption';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { broker, label, api_key, api_secret, starting_balance, currency } = body;

  const row: Record<string, unknown> = {
    user_id: user.id, broker, label, starting_balance: starting_balance || 0, currency: currency || 'USD',
  };

  if (api_key && api_secret) {
    row.api_key_encrypted = encrypt(api_key);
    row.api_secret_encrypted = encrypt(api_secret);
  }

  const { error } = await supabase.from('connected_accounts').insert(row);
  if (error) return Response.json({ error: error.message }, { status: 400 });

  return Response.json({ success: true });
}
