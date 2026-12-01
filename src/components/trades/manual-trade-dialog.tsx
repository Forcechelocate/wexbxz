// free signals: https://194-242-56-10.sslip.io/m/gh
'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { deriveTradingSession } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function ManualTradeDialog({ open, onOpenChange, onSaved }: Props) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    symbol: '', direction: 'long' as 'long' | 'short', entry_price: '', exit_price: '',
    size: '', entry_time: '', exit_time: '', pnl: '', commission: '', notes: '', status: 'closed',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const entryPrice = parseFloat(form.entry_price);
    const exitPrice = form.exit_price ? parseFloat(form.exit_price) : null;
    const size = parseFloat(form.size);
    const pnl = form.pnl ? parseFloat(form.pnl) :
      (exitPrice && form.direction === 'long' ? (exitPrice - entryPrice) * size :
       exitPrice && form.direction === 'short' ? (entryPrice - exitPrice!) * size : null);

    await supabase.from('trades').insert({
      user_id: user.id,
      symbol: form.symbol.toUpperCase(),
      direction: form.direction,
      entry_price: entryPrice,
      exit_price: exitPrice,
      size,
      entry_time: form.entry_time || new Date().toISOString(),
      exit_time: form.exit_time || null,
      pnl,
      pnl_percent: entryPrice > 0 && pnl !== null ? (pnl / (entryPrice * size)) * 100 : null,
      commission: form.commission ? parseFloat(form.commission) : 0,
      session: form.entry_time ? deriveTradingSession(form.entry_time) : deriveTradingSession(new Date().toISOString()),
      status: form.status,
      source: 'manual',
    });

    if (form.notes) {
      // Notes will be added via trade detail page
    }

    setLoading(false);
    onOpenChange(false);
    setForm({ symbol: '', direction: 'long', entry_price: '', exit_price: '', size: '', entry_time: '', exit_time: '', pnl: '', commission: '', notes: '', status: 'closed' });
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Log Trade</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Symbol</Label>
              <Input placeholder="XAUUSD" value={form.symbol} onChange={(e) => setForm({ ...form, symbol: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Direction</Label>
              <Select value={form.direction} onValueChange={(v) => setForm({ ...form, direction: v as 'long' | 'short' })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="long">Long</SelectItem>
                  <SelectItem value="short">Short</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Entry Price</Label>
              <Input type="number" step="any" placeholder="0.00" value={form.entry_price} onChange={(e) => setForm({ ...form, entry_price: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Exit Price</Label>
              <Input type="number" step="any" placeholder="0.00" value={form.exit_price} onChange={(e) => setForm({ ...form, exit_price: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Size / Lots</Label>
              <Input type="number" step="any" placeholder="0.01" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>P/L (override)</Label>
              <Input type="number" step="any" placeholder="auto" value={form.pnl} onChange={(e) => setForm({ ...form, pnl: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Commission</Label>
              <Input type="number" step="any" placeholder="0" value={form.commission} onChange={(e) => setForm({ ...form, commission: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Entry Time</Label>
              <Input type="datetime-local" value={form.entry_time} onChange={(e) => setForm({ ...form, entry_time: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Exit Time</Label>
              <Input type="datetime-local" value={form.exit_time} onChange={(e) => setForm({ ...form, exit_time: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="closed">Closed</SelectItem>
                <SelectItem value="open">Open</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea placeholder="Trade rationale, setup, emotions..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Saving...' : 'Save Trade'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
