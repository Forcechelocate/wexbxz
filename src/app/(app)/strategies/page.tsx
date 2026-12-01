// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Strategy } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, LineChart, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function StrategiesPage() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  const fetch_ = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.from('strategies').select('*').order('created_at', { ascending: false });
    if (data) setStrategies(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetch_(); }, [fetch_]);

  const addStrategy = async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('strategies').insert({ user_id: user.id, name: form.name, description: form.description });
    setDialogOpen(false);
    setForm({ name: '', description: '' });
    fetch_();
  };

  const deleteStrategy = async (id: string) => {
    const supabase = createClient();
    await supabase.from('strategies').delete().eq('id', id);
    fetch_();
  };

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-48" />{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Strategies</h1>
          <p className="text-sm text-muted-foreground">Define and tag your trading setups</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}><Plus className="mr-2 h-4 w-4" /> New Strategy</Button>
      </div>

      {strategies.length === 0 ? (
        <Card className="border-dashed"><CardContent className="py-16 text-center text-muted-foreground">No strategies defined yet. Create one to start tagging trades.</CardContent></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {strategies.map((s) => (
            <Card key={s.id} className="card-hover">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5"><LineChart className="h-4 w-4 text-primary" /></div>
                    <div>
                      <h3 className="font-semibold text-sm">{s.name}</h3>
                      {s.description && <p className="text-xs text-muted-foreground mt-0.5">{s.description}</p>}
                      <p className="text-[10px] text-muted-foreground mt-1">Created {format(parseISO(s.created_at), 'MMM dd, yyyy')}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => deleteStrategy(s.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Strategy</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Name</Label><Input placeholder="e.g. London Sweep" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1"><Label>Description</Label><Textarea placeholder="Entry rules, invalidation criteria..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <Button onClick={addStrategy} className="w-full">Create Strategy</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
