// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateSessionReview } from '@/lib/ai/gemini';
import { computeStats } from '@/lib/analytics';
import { subDays, subMonths, format } from 'date-fns';

export async function POST(request: NextRequest) {
  const isCron = request.headers.get('authorization') === `Bearer ${process.env.CRON_SECRET}`;

  let userId: string;
  if (isCron) {
    // For cron, generate for all users (simplified: get first user)
    const { createServiceClient } = await import('@/lib/supabase/server');
    const svc = await createServiceClient();
    const { data } = await svc.from('users_profile').select('id').limit(1).single();
    if (!data) return Response.json({ error: 'No users' }, { status: 404 });
    userId = data.id;
  } else {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    userId = user.id;
  }

  const body = isCron ? { period: request.nextUrl.searchParams.get('period') || 'weekly' } : await request.json();
  const period = body.period as 'weekly' | 'monthly';

  const supabase = await createClient();
  const since = period === 'weekly' ? subDays(new Date(), 7) : subMonths(new Date(), 1);

  const { data: trades } = await supabase
    .from('trades')
    .select('*')
    .eq('user_id', userId)
    .gte('entry_time', since.toISOString())
    .eq('status', 'closed')
    .order('entry_time', { ascending: true });

  if (!trades || trades.length === 0) return Response.json({ error: 'No trades in period' }, { status: 400 });

  const stats = computeStats(trades);
  const content = await generateSessionReview(trades, stats, period);

  await supabase.from('ai_reports').insert({
    user_id: userId,
    period,
    period_start: format(since, 'yyyy-MM-dd'),
    content,
    stats_snapshot: stats as unknown as Record<string, unknown>,
  });

  return Response.json({ success: true, content });
}
