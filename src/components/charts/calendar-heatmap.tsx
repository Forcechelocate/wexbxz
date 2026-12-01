'use client';

import { useMemo } from 'react';
import { format, parseISO, startOfWeek, eachDayOfInterval, subMonths } from 'date-fns';
import type { CalendarDay } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface Props {
  data: CalendarDay[];
}

export function CalendarHeatmap({ data }: Props) {
  const { weeks, maxAbsPnl } = useMemo(() => {
    const now = new Date();
    const start = subMonths(now, 6);
    const days = eachDayOfInterval({ start, end: now });

    const pnlMap = new Map(data.map((d) => [d.date, d]));
    let maxAbs = 0;

    const cells = days.map((day) => {
      const key = format(day, 'yyyy-MM-dd');
      const item = pnlMap.get(key);
      if (item) maxAbs = Math.max(maxAbs, Math.abs(item.pnl));
      return { date: key, day: day.getDay(), pnl: item?.pnl ?? null, tradeCount: item?.tradeCount ?? 0 };
    });

    const grouped: typeof cells[] = [];
    let currentWeek: typeof cells = [];
    for (const cell of cells) {
      if (cell.day === 0 && currentWeek.length > 0) {
        grouped.push(currentWeek);
        currentWeek = [];
      }
      currentWeek.push(cell);
    }
    if (currentWeek.length > 0) grouped.push(currentWeek);

    return { weeks: grouped, maxAbsPnl: maxAbs || 1 };
  }, [data]);

  const getColor = (pnl: number | null) => {
    if (pnl === null) return 'bg-[#1a1a1d]';
    const intensity = Math.min(Math.abs(pnl) / maxAbsPnl, 1);
    if (pnl > 0) {
      if (intensity > 0.7) return 'bg-emerald-500';
      if (intensity > 0.4) return 'bg-emerald-600/70';
      return 'bg-emerald-700/50';
    }
    if (intensity > 0.7) return 'bg-red-500';
    if (intensity > 0.4) return 'bg-red-600/70';
    return 'bg-red-700/50';
  };

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-[3px]">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {week.map((cell) => (
              <Tooltip key={cell.date}>
                <TooltipTrigger asChild>
                  <div className={`cal-cell h-3 w-3 ${getColor(cell.pnl)}`} />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="font-medium">{format(parseISO(cell.date), 'MMM dd, yyyy')}</p>
                  {cell.pnl !== null ? (
                    <>
                      <p className={cell.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}>{formatCurrency(cell.pnl)}</p>
                      <p className="text-muted-foreground">{cell.tradeCount} trade{cell.tradeCount !== 1 ? 's' : ''}</p>
                    </>
                  ) : (
                    <p className="text-muted-foreground">No trades</p>
                  )}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
