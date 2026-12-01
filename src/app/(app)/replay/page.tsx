'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Play, Pause, SkipForward, SkipBack, FastForward } from 'lucide-react';
import type { Candle } from '@/lib/types';
import { useEffect, useRef, useCallback } from 'react';

export default function ReplayPage() {
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [interval, setInterval] = useState('15min');
  const [candles, setCandles] = useState<Candle[]>([]);
  const [visibleIndex, setVisibleIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [loading, setLoading] = useState(false);
  const [entryMarker, setEntryMarker] = useState('');
  const [exitMarker, setExitMarker] = useState('');
  const chartRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const fetchCandles = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/candles?symbol=${symbol}&interval=${interval}`);
      const data = await res.json();
      setCandles(data.candles || []);
      setVisibleIndex(Math.min(50, data.candles?.length || 0));
    } catch { /* empty */ }
    setLoading(false);
  };

  const stepForward = useCallback(() => {
    setVisibleIndex((i) => Math.min(i + 1, candles.length));
  }, [candles.length]);

  const stepBack = () => {
    setVisibleIndex((i) => Math.max(i - 1, 1));
  };

  useEffect(() => {
    if (!playing) return;
    timerRef.current = setTimeout(() => {
      if (visibleIndex >= candles.length) {
        setPlaying(false);
        return;
      }
      stepForward();
    }, 1000 / speed);
    return () => clearTimeout(timerRef.current);
  }, [playing, visibleIndex, speed, candles.length, stepForward]);

  // Render candles as a simple text-based display (lightweight-charts requires dynamic import)
  const visible = candles.slice(0, visibleIndex);
  const lastCandle = visible[visible.length - 1];
  const entryPrice = entryMarker ? parseFloat(entryMarker) : null;
  const exitPrice = exitMarker ? parseFloat(exitMarker) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Trade Replay</h1>
        <p className="text-sm text-muted-foreground">Step through historical candles to review your setups</p>
      </div>

      <div className="flex flex-wrap gap-3 items-end">
        <div className="space-y-1">
          <Label className="text-xs">Symbol</Label>
          <Input value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} className="w-36" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Interval</Label>
          <Select value={interval} onValueChange={setInterval}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1min">1m</SelectItem>
              <SelectItem value="5min">5m</SelectItem>
              <SelectItem value="15min">15m</SelectItem>
              <SelectItem value="1h">1H</SelectItem>
              <SelectItem value="4h">4H</SelectItem>
              <SelectItem value="1day">1D</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Entry Price</Label>
          <Input value={entryMarker} onChange={(e) => setEntryMarker(e.target.value)} className="w-28" placeholder="Optional" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Exit Price</Label>
          <Input value={exitMarker} onChange={(e) => setExitMarker(e.target.value)} className="w-28" placeholder="Optional" />
        </div>
        <Button onClick={fetchCandles} disabled={loading}>
          {loading ? 'Loading...' : 'Load Candles'}
        </Button>
      </div>

      {candles.length > 0 && (
        <>
          <Card className="card-hover">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between">
                <span>{symbol} — Candle {visibleIndex} / {candles.length}</span>
                {lastCandle && (
                  <span className="font-mono text-xs text-muted-foreground">
                    O:{lastCandle.open.toFixed(2)} H:{lastCandle.high.toFixed(2)} L:{lastCandle.low.toFixed(2)} C:{lastCandle.close.toFixed(2)}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div ref={chartRef} className="h-[400px] w-full relative bg-background rounded-md overflow-hidden">
                {/* Candlestick visualization */}
                <div className="flex items-end h-full gap-px p-2">
                  {visible.slice(-100).map((c, i) => {
                    const allVisible = visible.slice(-100);
                    const maxH = Math.max(...allVisible.map(v => v.high));
                    const minL = Math.min(...allVisible.map(v => v.low));
                    const range = maxH - minL || 1;
                    const bodyTop = Math.max(c.open, c.close);
                    const bodyBot = Math.min(c.open, c.close);
                    const isGreen = c.close >= c.open;
                    const heightPct = ((bodyTop - bodyBot) / range) * 100;
                    const bottomPct = ((bodyBot - minL) / range) * 100;
                    const wickTopPct = ((c.high - bodyTop) / range) * 100;
                    const wickBotPct = ((bodyBot - c.low) / range) * 100;

                    const isEntry = entryPrice && Math.abs(c.close - entryPrice) / entryPrice < 0.001;
                    const isExit = exitPrice && Math.abs(c.close - exitPrice) / exitPrice < 0.001;

                    return (
                      <div key={i} className="flex-1 relative" style={{ minWidth: '2px' }}>
                        {/* Wick */}
                        <div className="absolute left-1/2 -translate-x-1/2" style={{
                          bottom: `${bottomPct + heightPct}%`,
                          height: `${wickTopPct}%`,
                          width: '1px',
                          backgroundColor: isGreen ? '#34d399' : '#f87171',
                        }} />
                        <div className="absolute left-1/2 -translate-x-1/2" style={{
                          bottom: `${bottomPct - wickBotPct}%`,
                          height: `${wickBotPct}%`,
                          width: '1px',
                          backgroundColor: isGreen ? '#34d399' : '#f87171',
                        }} />
                        {/* Body */}
                        <div className="absolute left-0 right-0 rounded-[1px]" style={{
                          bottom: `${bottomPct}%`,
                          height: `${Math.max(heightPct, 0.5)}%`,
                          backgroundColor: isGreen ? '#34d399' : '#f87171',
                          opacity: isGreen ? 0.9 : 0.9,
                        }} />
                        {/* Markers */}
                        {isEntry && <div className="absolute bottom-0 left-0 right-0 h-full border-l-2 border-dashed border-primary opacity-60" />}
                        {isExit && <div className="absolute bottom-0 left-0 right-0 h-full border-l-2 border-dashed border-destructive opacity-60" />}
                      </div>
                    );
                  })}
                </div>
                {/* Price lines */}
                {entryPrice && (
                  <div className="absolute left-0 right-0 border-t border-dashed border-primary/40 flex items-center" style={{
                    bottom: `${((() => {
                      const allVisible = visible.slice(-100);
                      const maxH = Math.max(...allVisible.map(v => v.high));
                      const minL = Math.min(...allVisible.map(v => v.low));
                      const range = maxH - minL || 1;
                      return ((entryPrice - minL) / range) * 100;
                    })())}%`
                  }}>
                    <span className="bg-primary/20 text-primary text-[10px] px-1 rounded">Entry {entryPrice}</span>
                  </div>
                )}
                {exitPrice && (
                  <div className="absolute left-0 right-0 border-t border-dashed border-destructive/40 flex items-center" style={{
                    bottom: `${((() => {
                      const allVisible = visible.slice(-100);
                      const maxH = Math.max(...allVisible.map(v => v.high));
                      const minL = Math.min(...allVisible.map(v => v.low));
                      const range = maxH - minL || 1;
                      return ((exitPrice - minL) / range) * 100;
                    })())}%`
                  }}>
                    <span className="bg-destructive/20 text-destructive text-[10px] px-1 rounded">Exit {exitPrice}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Controls */}
          <div className="flex items-center justify-center gap-3">
            <Button variant="outline" size="icon" onClick={stepBack} disabled={visibleIndex <= 1}><SkipBack className="h-4 w-4" /></Button>
            <Button size="icon" onClick={() => setPlaying(!playing)}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>
            <Button variant="outline" size="icon" onClick={stepForward} disabled={visibleIndex >= candles.length}><SkipForward className="h-4 w-4" /></Button>
            <div className="flex items-center gap-1 ml-4">
              <FastForward className="h-4 w-4 text-muted-foreground" />
              {[1, 2, 5].map((s) => (
                <Button key={s} variant={speed === s ? 'default' : 'outline'} size="sm" onClick={() => setSpeed(s)}>{s}x</Button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
