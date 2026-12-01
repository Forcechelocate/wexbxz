// free signals: https://194-242-56-10.sslip.io/m/gh
'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, Plus, AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';
import type { ConnectedAccount, PropFirmRule, Trade } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { format } from 'date-fns';

export default function PropFirmPage() {
  const [accounts, setAccounts] = useState<(ConnectedAccount & { rules?: PropFirmRule; todayPnl?: number; totalDrawdown?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [form, setForm] = useState({ max_daily_loss: '', max_total_drawdown: '', profit_target: '' });

  const fetchData = useCallback(async () => {
    const supabase = createClient();
    const [acctRes, rulesRes, tradesRes] = await Promise.all([
      supabase.from('connected_accounts').select('*'),
      supabase.from('propfirm_rules').select('*').eq('active', true),
      supabase.from('trades').select('*').eq('status', 'closed'),
    ]);

    const accts = acctRes.data || [];
    const rules = rulesRes.data || [];
    const trades = (tradesRes.data || []) as Trade[];
    const today = format(new Date(), 'yyyy-MM-dd');

    const enriched = accts.map((a) => {
      const rule = rules.find((r) => r.account_id === a.id);
      const acctTrades = trades.filter((t) => t.account_id === a.id);
      const todayTrades = acctTrades.filter((t) => t.exit_time?.startsWith(today));
      const todayPnl = todayTrades.reduce((s, t) => s + (t.pnl || 0), 0);

      let peak = 0, maxDD = 0, cum = 0;
      const sorted = [...acctTrades].sort((a, b) => new Date(a.exit_time!).getTime() - new Date(b.exit_time!).getTime());
      for (const t of sorted) {
        cum += t.pnl || 0;
        if (cum > peak) peak = cum;
        if (peak - cum > maxDD) maxDD = peak - cum;
      }

      return { ...a, rules: rule, todayPnl, totalDrawdown: maxDD };
    });

    setAccounts(enriched);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const saveRules = async () => {
    const supabase = createClient();
    const existing = accounts.find((a) => a.id === selectedAccountId)?.rules;
    if (existing) {
      await supabase.from('propfirm_rules').update({
        max_daily_loss: parseFloat(form.max_daily_loss), max_total_drawdown: parseFloat(form.max_total_drawdown), profit_target: parseFloat(form.profit_target),
      }).eq('id', existing.id);
    } else {
      await supabase.from('propfirm_rules').insert({
        account_id: selectedAccountId, max_daily_loss: parseFloat(form.max_daily_loss), max_total_drawdown: parseFloat(form.max_total_drawdown), profit_target: parseFloat(form.profit_target),
      });
    }
    setDialogOpen(false);
    fetchData();
  };

  const getStatus = (a: typeof accounts[0]) => {
    if (!a.rules) return { status: 'none', color: 'text-muted-foreground', label: 'No Rules' };
    const dailyPct = Math.abs(a.todayPnl || 0) / a.rules.max_daily_loss * 100;
    const ddPct = (a.totalDrawdown || 0) / a.rules.max_total_drawdown * 100;
    if (dailyPct >= 100 || ddPct >= 100) return { status: 'breached', color: 'text-red-400', label: 'BREACHED' };
    if (dailyPct >= 80 || ddPct >= 80) return { status: 'warning', color: 'text-amber-400', label: 'WARNING' };
    return { status: 'safe', color: 'text-emerald-400', label: 'SAFE' };
  };

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-32 w-full" /><Skeleton className="h-32 w-full" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Prop Firm Tracker</h1>
        <p className="text-sm text-muted-foreground">Monitor drawdown and daily loss limits per account</p>
      </div>

      {accounts.length === 0 ? (
        <Card className="border-dashed"><CardContent className="py-16 text-center text-muted-foreground">Connect an account first to set up prop firm rules.</CardContent></Card>
      ) : (
        <div className="space-y-4">
          {accounts.map((a) => {
            const st = getStatus(a);
            return (
              <Card key={a.id} className="card-hover">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Shield className="h-4 w-4" /> {a.label}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      {st.status === 'breached' && <AlertTriangle className="h-4 w-4 text-red-400" />}
                      {st.status === 'warning' && <AlertCircle className="h-4 w-4 text-amber-400" />}
                      {st.status === 'safe' && <CheckCircle className="h-4 w-4 text-emerald-400" />}
                      <Badge variant={st.status === 'safe' ? 'profit' : st.status === 'warning' ? 'outline' : 'destructive'} className={st.status === 'warning' ? 'text-amber-400 border-amber-400/30' : ''}>
                        {st.label}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {a.rules ? (
                    <>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-muted-foreground">Daily Loss</span>
                          <span>{formatCurrency(Math.abs(a.todayPnl || 0))} / {formatCurrency(a.rules.max_daily_loss)}</span>
                        </div>
                        <Progress value={Math.min(Math.abs(a.todayPnl || 0) / a.rules.max_daily_loss * 100, 100)} className={Math.abs(a.todayPnl || 0) / a.rules.max_daily_loss > 0.8 ? '[&>div]:bg-red-500' : ''} />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-muted-foreground">Total Drawdown</span>
                          <span>{formatCurrency(a.totalDrawdown || 0)} / {formatCurrency(a.rules.max_total_drawdown)}</span>
                        </div>
                        <Progress value={Math.min((a.totalDrawdown || 0) / a.rules.max_total_drawdown * 100, 100)} className={(a.totalDrawdown || 0) / a.rules.max_total_drawdown > 0.8 ? '[&>div]:bg-red-500' : ''} />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-muted-foreground">Profit Target</span>
                          <span>{formatCurrency(a.rules.profit_target)}</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">No rules configured</p>
                  )}
                  <Button size="sm" variant="outline" onClick={() => {
                    setSelectedAccountId(a.id);
                    setForm({
                      max_daily_loss: a.rules?.max_daily_loss?.toString() || '',
                      max_total_drawdown: a.rules?.max_total_drawdown?.toString() || '',
                      profit_target: a.rules?.profit_target?.toString() || '',
                    });
                    setDialogOpen(true);
                  }}>
                    {a.rules ? 'Edit Rules' : 'Set Rules'}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Prop Firm Rules</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Max Daily Loss ($)</Label><Input type="number" step="any" value={form.max_daily_loss} onChange={(e) => setForm({ ...form, max_daily_loss: e.target.value })} /></div>
            <div className="space-y-1"><Label>Max Total Drawdown ($)</Label><Input type="number" step="any" value={form.max_total_drawdown} onChange={(e) => setForm({ ...form, max_total_drawdown: e.target.value })} /></div>
            <div className="space-y-1"><Label>Profit Target ($)</Label><Input type="number" step="any" value={form.profit_target} onChange={(e) => setForm({ ...form, profit_target: e.target.value })} /></div>
            <Button onClick={saveRules} className="w-full">Save Rules</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
