// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Trade, TradeNote } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, pnlColor } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { ArrowLeft, Save, Upload, Sparkles, Image as ImageIcon } from 'lucide-react';

export default function TradeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tradeId = params.id as string;
  const [trade, setTrade] = useState<Trade | null>(null);
  const [notes, setNotes] = useState<TradeNote[]>([]);
  const [newNote, setNewNote] = useState('');
  const [mistakeTag, setMistakeTag] = useState('');
  const [emotionTag, setEmotionTag] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiTagging, setAiTagging] = useState(false);
  const [aiResult, setAiResult] = useState<{ suggestedSetup: string; mistakes: string[] } | null>(null);

  const fetchData = useCallback(async () => {
    const supabase = createClient();
    const [tradeRes, notesRes] = await Promise.all([
      supabase.from('trades').select('*').eq('id', tradeId).single(),
      supabase.from('trade_notes').select('*').eq('trade_id', tradeId).order('created_at', { ascending: false }),
    ]);
    if (tradeRes.data) setTrade(tradeRes.data);
    if (notesRes.data) setNotes(notesRes.data);
    setLoading(false);
  }, [tradeId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const saveNote = async () => {
    if (!newNote.trim()) return;
    setSaving(true);
    const supabase = createClient();
    await supabase.from('trade_notes').insert({
      trade_id: tradeId,
      note: newNote,
      mistake_tag: mistakeTag || null,
      emotion_tag: emotionTag || null,
      screenshot_urls: [],
    });
    setNewNote('');
    setMistakeTag('');
    setEmotionTag('');
    setSaving(false);
    fetchData();
  };

  const uploadScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const supabase = createClient();
    const path = `${tradeId}/${Date.now()}_${file.name}`;
    const { error } = await supabase.storage.from('screenshots').upload(path, file);
    if (error) return;
    const { data: { publicUrl } } = supabase.storage.from('screenshots').getPublicUrl(path);
    await supabase.from('trade_notes').insert({
      trade_id: tradeId,
      note: 'Screenshot uploaded',
      screenshot_urls: [publicUrl],
    });
    fetchData();
  };

  const runAiTag = async () => {
    if (!trade) return;
    setAiTagging(true);
    try {
      const res = await fetch('/api/ai/auto-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trade }),
      });
      const data = await res.json();
      setAiResult(data);
    } catch { /* handled by empty state */ }
    setAiTagging(false);
  };

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64 w-full" /></div>;
  if (!trade) return <p className="text-muted-foreground">Trade not found</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{trade.symbol}</h1>
            <Badge variant={trade.direction === 'long' ? 'long' : 'short'}>{trade.direction.toUpperCase()}</Badge>
            {trade.status === 'open' && <Badge variant="outline" className="text-amber-400 border-amber-400/30">OPEN</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            {format(parseISO(trade.entry_time), 'MMM dd, yyyy HH:mm')}
            {trade.session && ` · ${trade.session} session`}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="card-hover">
          <CardContent className="p-4 space-y-3">
            <div className="flex justify-between"><span className="text-xs text-muted-foreground">Entry</span><span className="font-mono text-sm">{trade.entry_price}</span></div>
            <div className="flex justify-between"><span className="text-xs text-muted-foreground">Exit</span><span className="font-mono text-sm">{trade.exit_price ?? '—'}</span></div>
            <div className="flex justify-between"><span className="text-xs text-muted-foreground">Size</span><span className="font-mono text-sm">{trade.size}</span></div>
            <div className="flex justify-between"><span className="text-xs text-muted-foreground">Commission</span><span className="font-mono text-sm">{formatCurrency(trade.commission ?? 0)}</span></div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="p-4 flex flex-col items-center justify-center">
            <p className="text-xs text-muted-foreground mb-1">P/L</p>
            <p className={`text-3xl font-bold stat-value ${pnlColor(trade.pnl ?? 0)}`}>
              {trade.pnl !== null ? formatCurrency(trade.pnl) : '—'}
            </p>
            {trade.pnl_percent !== null && (
              <p className={`text-sm ${pnlColor(trade.pnl_percent)}`}>{trade.pnl_percent >= 0 ? '+' : ''}{trade.pnl_percent.toFixed(2)}%</p>
            )}
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="p-4 flex flex-col items-center justify-center">
            <p className="text-xs text-muted-foreground mb-1">R-Multiple</p>
            <p className={`text-3xl font-bold stat-value ${pnlColor(trade.r_multiple ?? 0)}`}>
              {trade.r_multiple !== null ? `${trade.r_multiple.toFixed(1)}R` : '—'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Source: {trade.source.replace('_', ' ')}</p>
          </CardContent>
        </Card>
      </div>

      {/* AI Auto-Tag */}
      <Card className="card-hover border-primary/20">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> AI Analysis</CardTitle>
            <Button size="sm" variant="outline" onClick={runAiTag} disabled={aiTagging}>
              {aiTagging ? 'Analyzing...' : 'Run Analysis'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {aiResult ? (
            <div className="space-y-2">
              <p className="text-sm"><span className="text-muted-foreground">Suggested setup:</span> <Badge>{aiResult.suggestedSetup}</Badge></p>
              {aiResult.mistakes.length > 0 && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Potential mistakes:</span>
                  <ul className="mt-1 list-disc pl-5 text-red-400">
                    {aiResult.mistakes.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Click &quot;Run Analysis&quot; to get AI-powered insights on this trade</p>
          )}
        </CardContent>
      </Card>

      {/* Notes & Screenshots */}
      <Card className="card-hover">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Notes & Screenshots</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <Textarea placeholder="What was your rationale? How did you feel? What could be improved?" value={newNote} onChange={(e) => setNewNote(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Mistake tag</Label>
                <Input placeholder="e.g. chased entry" value={mistakeTag} onChange={(e) => setMistakeTag(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Emotion tag</Label>
                <Input placeholder="e.g. FOMO, patient" value={emotionTag} onChange={(e) => setEmotionTag(e.target.value)} />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={saveNote} disabled={saving}><Save className="mr-1 h-3 w-3" />{saving ? 'Saving...' : 'Save Note'}</Button>
              <Button size="sm" variant="outline" asChild>
                <label className="cursor-pointer">
                  <Upload className="mr-1 h-3 w-3" /> Upload Screenshot
                  <input type="file" accept="image/*" className="hidden" onChange={uploadScreenshot} />
                </label>
              </Button>
            </div>
          </div>

          {notes.length > 0 && (
            <div className="space-y-3 border-t border-border pt-4">
              {notes.map((note) => (
                <div key={note.id} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-muted-foreground">{format(parseISO(note.created_at), 'MMM dd, HH:mm')}</p>
                    {note.mistake_tag && <Badge variant="destructive" className="text-[10px]">{note.mistake_tag}</Badge>}
                    {note.emotion_tag && <Badge variant="secondary" className="text-[10px]">{note.emotion_tag}</Badge>}
                  </div>
                  <p className="text-sm">{note.note}</p>
                  {note.screenshot_urls?.length > 0 && (
                    <div className="flex gap-2 mt-2">
                      {note.screenshot_urls.map((url, i) => (
                        <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="block rounded-md border border-border overflow-hidden hover:border-primary/50 transition-colors">
                          <ImageIcon className="h-16 w-16 p-4 text-muted-foreground" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
