import { createClient } from '@/lib/supabase/server';
import { generateDailyGamePlan } from '@/lib/ai/gemini';
import { computeStats } from '@/lib/analytics';

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const [openRes, recentRes] = await Promise.all([
    supabase.from('trades').select('*').eq('user_id', user.id).eq('status', 'open'),
    supabase.from('trades').select('*').eq('user_id', user.id).eq('status', 'closed').order('exit_time', { ascending: false }).limit(30),
  ]);

  const openPositions = openRes.data || [];
  const recentTrades = recentRes.data || [];
  const stats = computeStats(recentTrades);

  const content = await generateDailyGamePlan(openPositions, stats);
  return Response.json({ content });
}
