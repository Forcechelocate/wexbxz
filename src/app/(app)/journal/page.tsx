// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Trade } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, pnlColor } from '@/lib/utils';
import { Plus, Search, ArrowUpDown } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import Link from 'next/link';
import { ManualTradeDialog } from '@/components/trades/manual-trade-dialog';

export default function JournalPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchTrades = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('trades')
      .select('*')
      .order('entry_time', { ascending: sortDir === 'asc' });
    if (data) setTrades(data);
    setLoading(false);
  }, [sortDir]);

  useEffect(() => { fetchTrades(); }, [fetchTrades]);

  const filtered = trades.filter((t) =>
    t.symbol.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trade Journal</h1>
          <p className="text-sm text-muted-foreground">{trades.length} trades</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Log Trade
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by symbol..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button variant="outline" size="sm" onClick={() => setSortDir(sortDir === 'asc' ? 'desc' : 'asc')}>
          <ArrowUpDown className="mr-2 h-4 w-4" />
          {sortDir === 'desc' ? 'Newest' : 'Oldest'}
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <p className="text-muted-foreground">
              {search ? 'No trades match your search' : 'No trades yet — log your first trade above'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((trade) => (
            <Link key={trade.id} href={`/journal/${trade.id}`}>
              <Card className="card-hover cursor-pointer">
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{trade.symbol}</span>
                        <Badge variant={trade.direction === 'long' ? 'long' : 'short'}>
                          {trade.direction.toUpperCase()}
                        </Badge>
                        {trade.status === 'open' && (
                          <Badge variant="outline" className="text-amber-400 border-amber-400/30">OPEN</Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {format(parseISO(trade.entry_time), 'MMM dd, yyyy HH:mm')}
                        {trade.session && ` · ${trade.session}`}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    {trade.pnl !== null ? (
                      <p className={`font-bold stat-value ${pnlColor(trade.pnl)}`}>{formatCurrency(trade.pnl)}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">—</p>
                    )}
                    {trade.r_multiple !== null && (
                      <p className={`text-xs ${pnlColor(trade.r_multiple)}`}>{trade.r_multiple.toFixed(1)}R</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <ManualTradeDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={fetchTrades} />
    </div>
  );
}
