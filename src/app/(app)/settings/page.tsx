// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings as SettingsIcon, Save } from 'lucide-react';

export default function SettingsPage() {
  const [displayName, setDisplayName] = useState('');
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from('users_profile').select('*').eq('id', user.id).single();
      if (data) {
        setDisplayName(data.display_name || '');
        setBaseCurrency(data.base_currency || 'USD');
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('users_profile').upsert({ id: user.id, display_name: displayName, base_currency: baseCurrency });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Profile and preferences</p>
      </div>

      <Card className="card-hover max-w-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2"><SettingsIcon className="h-4 w-4" /> Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label>Display Name</Label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Base Currency</Label>
            <Select value={baseCurrency} onValueChange={setBaseCurrency}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
                <SelectItem value="GBP">GBP</SelectItem>
                <SelectItem value="JPY">JPY</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? 'Saving...' : saved ? 'Saved ✓' : 'Save Changes'}
          </Button>
        </CardContent>
      </Card>

      <Card className="card-hover max-w-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Environment Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between"><span className="text-muted-foreground">Supabase</span><span className="text-emerald-400">Connected</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Gemini AI</span><span className="text-muted-foreground">Configured via env</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Market Data</span><span className="text-muted-foreground">Twelve Data / Binance</span></div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
