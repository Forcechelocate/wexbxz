// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Brain, Sparkles, FileText, Zap } from 'lucide-react';
import type { AIReport } from '@/lib/types';
import { format, parseISO } from 'date-fns';

export default function AICoachPage() {
  const [reports, setReports] = useState<AIReport[]>([]);
  const [gamePlan, setGamePlan] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.from('ai_reports').select('*').order('created_at', { ascending: false }).limit(20);
    if (data) setReports(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const generateReport = async (period: 'weekly' | 'monthly') => {
    setGenerating(period);
    try {
      const res = await fetch('/api/ai/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ period }) });
      const data = await res.json();
      if (data.success) fetchReports();
    } catch { /* empty */ }
    setGenerating(null);
  };

  const generateGamePlan = async () => {
    setGenerating('gameplan');
    try {
      const res = await fetch('/api/ai/gameplan', { method: 'POST' });
      const data = await res.json();
      if (data.content) setGamePlan(data.content);
    } catch { /* empty */ }
    setGenerating(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Trading Coach</h1>
        <p className="text-sm text-muted-foreground">Gemini-powered analysis of your trading patterns</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="card-hover border-primary/20 cursor-pointer" onClick={generateGamePlan}>
          <CardContent className="p-5 flex flex-col items-center text-center">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <h3 className="font-semibold text-sm">Daily Game Plan</h3>
            <p className="text-xs text-muted-foreground mt-1">Pre-market brief based on open positions and recent performance</p>
            <Button size="sm" className="mt-3" disabled={generating === 'gameplan'}>
              {generating === 'gameplan' ? 'Generating...' : 'Generate'}
            </Button>
          </CardContent>
        </Card>
        <Card className="card-hover cursor-pointer" onClick={() => generateReport('weekly')}>
          <CardContent className="p-5 flex flex-col items-center text-center">
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-3">
              <FileText className="h-5 w-5 text-emerald-400" />
            </div>
            <h3 className="font-semibold text-sm">Weekly Review</h3>
            <p className="text-xs text-muted-foreground mt-1">Strengths, leaks, and focus for next week</p>
            <Button size="sm" variant="outline" className="mt-3" disabled={generating === 'weekly'}>
              {generating === 'weekly' ? 'Generating...' : 'Generate'}
            </Button>
          </CardContent>
        </Card>
        <Card className="card-hover cursor-pointer" onClick={() => generateReport('monthly')}>
          <CardContent className="p-5 flex flex-col items-center text-center">
            <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center mb-3">
              <Brain className="h-5 w-5 text-blue-400" />
            </div>
            <h3 className="font-semibold text-sm">Monthly Review</h3>
            <p className="text-xs text-muted-foreground mt-1">Deep-dive into monthly patterns and edge</p>
            <Button size="sm" variant="outline" className="mt-3" disabled={generating === 'monthly'}>
              {generating === 'monthly' ? 'Generating...' : 'Generate'}
            </Button>
          </CardContent>
        </Card>
      </div>

      {gamePlan && (
        <Card className="card-hover border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> Today&apos;s Game Plan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap">{gamePlan}</div>
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="text-lg font-semibold mb-3">Past Reports</h2>
        {loading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
        ) : reports.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center text-muted-foreground">
              No AI reports yet. Generate your first review above.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <Card key={r.id} className="card-hover">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm capitalize">{r.period} Review</CardTitle>
                    <span className="text-xs text-muted-foreground">{format(parseISO(r.created_at), 'MMM dd, yyyy')}</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap line-clamp-6">{r.content}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
