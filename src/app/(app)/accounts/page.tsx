'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ConnectedAccount } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, RefreshCw, Upload, Link2, AlertCircle, Info } from 'lucide-react';

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [importAccountId, setImportAccountId] = useState('');
  const [form, setForm] = useState({ broker: 'manual' as string, label: '', api_key: '', api_secret: '', starting_balance: '', currency: 'USD' });

  const fetchAccounts = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.from('connected_accounts').select('*').order('created_at', { ascending: false });
    if (data) setAccounts(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);

  const addAccount = async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (form.broker === 'binance_spot' || form.broker === 'binance_futures') {
      await fetch('/api/accounts/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ broker: form.broker, label: form.label, api_key: form.api_key, api_secret: form.api_secret, starting_balance: parseFloat(form.starting_balance) || 0, currency: form.currency }),
      });
    } else {
      await supabase.from('connected_accounts').insert({
        user_id: user.id, broker: form.broker, label: form.label, starting_balance: parseFloat(form.starting_balance) || 0, currency: form.currency,
      });
    }
    setDialogOpen(false);
    setForm({ broker: 'manual', label: '', api_key: '', api_secret: '', starting_balance: '', currency: 'USD' });
    fetchAccounts();
  };

  const syncAccount = async (accountId: string) => {
    setSyncing(accountId);
    try {
      await fetch('/api/sync/binance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accountId }) });
    } catch { /* empty */ }
    setSyncing(null);
    fetchAccounts();
  };

  const importStatement = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !importAccountId) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('accountId', importAccountId);
    try {
      await fetch('/api/import/statement', { method: 'POST', body: formData });
    } catch { /* empty */ }
    setImportDialogOpen(false);
    fetchAccounts();
  };

  const isBinance = (b: string) => b === 'binance_spot' || b === 'binance_futures';
  const isStatement = (b: string) => b === 'xm' || b === 'exness';

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-48" />{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Connected Accounts</h1>
          <p className="text-sm text-muted-foreground">Manage broker connections and imports</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add Account</Button>
      </div>

      {accounts.length === 0 ? (
        <Card className="border-dashed"><CardContent className="py-16 text-center text-muted-foreground">No accounts connected yet.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {accounts.map((a) => (
            <Card key={a.id} className="card-hover">
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-secondary flex items-center justify-center"><Link2 className="h-4 w-4 text-muted-foreground" /></div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{a.label}</span>
                      <Badge variant="secondary" className="text-[10px]">{a.broker.replace('_', ' ')}</Badge>
                      {a.is_active && <span className="h-2 w-2 rounded-full bg-emerald-400 pulse-dot" />}
                    </div>
                    <span className="text-xs text-muted-foreground">Balance: {a.starting_balance} {a.currency}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  {isBinance(a.broker) && (
                    <Button size="sm" variant="outline" onClick={() => syncAccount(a.id)} disabled={syncing === a.id}>
                      <RefreshCw className={`mr-1 h-3 w-3 ${syncing === a.id ? 'animate-spin' : ''}`} />
                      {syncing === a.id ? 'Syncing...' : 'Sync'}
                    </Button>
                  )}
                  {isStatement(a.broker) && (
                    <Button size="sm" variant="outline" onClick={() => { setImportAccountId(a.id); setImportDialogOpen(true); }}>
                      <Upload className="mr-1 h-3 w-3" /> Import
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add account dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Connect Account</DialogTitle>
            <DialogDescription>Add a broker account for trade tracking</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Broker</Label>
              <Select value={form.broker} onValueChange={(v) => setForm({ ...form, broker: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="binance_spot">Binance Spot</SelectItem>
                  <SelectItem value="binance_futures">Binance Futures</SelectItem>
                  <SelectItem value="xm">XM (Statement Import)</SelectItem>
                  <SelectItem value="exness">Exness (Statement Import)</SelectItem>
                  <SelectItem value="manual">Manual</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isStatement(form.broker) && (
              <div className="flex items-start gap-2 rounded-md bg-blue-500/10 border border-blue-500/20 p-3">
                <Info className="h-4 w-4 text-blue-400 mt-0.5 shrink-0" />
                <p className="text-xs text-blue-300">
                  XM and Exness don&apos;t offer live account sync — import your statement
                  (MT4/5 → File → Save as Report, or MyAccount → History) instead.
                  For live sync, MetaApi.cloud can bridge MT4/5 accounts for a paid fee.
                </p>
              </div>
            )}

            <div className="space-y-1"><Label>Account Label</Label><Input placeholder='e.g. "XM Live #4021"' value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></div>

            {isBinance(form.broker) && (
              <>
                <div className="flex items-start gap-2 rounded-md bg-amber-500/10 border border-amber-500/20 p-3">
                  <AlertCircle className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-amber-300">Use a <strong>read-only</strong> API key — uncheck &quot;Enable Trading&quot; when creating it on Binance. Keys are encrypted at rest.</p>
                </div>
                <div className="space-y-1"><Label>API Key</Label><Input value={form.api_key} onChange={(e) => setForm({ ...form, api_key: e.target.value })} /></div>
                <div className="space-y-1"><Label>API Secret</Label><Input type="password" value={form.api_secret} onChange={(e) => setForm({ ...form, api_secret: e.target.value })} /></div>
              </>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Starting Balance</Label><Input type="number" step="any" value={form.starting_balance} onChange={(e) => setForm({ ...form, starting_balance: e.target.value })} /></div>
              <div className="space-y-1"><Label>Currency</Label><Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} /></div>
            </div>
            <Button onClick={addAccount} className="w-full">Connect Account</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Import dialog */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import Statement</DialogTitle>
            <DialogDescription>Upload a CSV or MT4/5 HTML statement report</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Export from MT4/5: File → Save as Detailed Report. Or download from your broker&apos;s web portal as CSV.</p>
            <Input type="file" accept=".csv,.html,.htm" onChange={importStatement} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
