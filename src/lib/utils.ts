// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

export function formatNumber(value: number, decimals = 2): string {
  return value.toFixed(decimals);
}

export function pnlColor(pnl: number): string {
  if (pnl > 0) return 'text-emerald-400';
  if (pnl < 0) return 'text-red-400';
  return 'text-zinc-400';
}

export function pnlBg(pnl: number): string {
  if (pnl > 0) return 'bg-emerald-500/10';
  if (pnl < 0) return 'bg-red-500/10';
  return 'bg-zinc-500/10';
}

export function deriveTradingSession(entryTime: string): 'Asia' | 'London' | 'NY' | 'Off-hours' {
  const hour = new Date(entryTime).getUTCHours();
  if (hour >= 0 && hour < 8) return 'Asia';
  if (hour >= 8 && hour < 13) return 'London';
  if (hour >= 13 && hour < 22) return 'NY';
  return 'Off-hours';
}

export function calculateRMultiple(
  direction: 'long' | 'short',
  entryPrice: number,
  exitPrice: number,
  stopLoss?: number
): number | null {
  if (!stopLoss) return null;
  const risk = Math.abs(entryPrice - stopLoss);
  if (risk === 0) return null;
  const reward =
    direction === 'long' ? exitPrice - entryPrice : entryPrice - exitPrice;
  return reward / risk;
}

export function groupBy<T>(arr: T[], key: (item: T) => string): Record<string, T[]> {
  return arr.reduce(
    (acc, item) => {
      const k = key(item);
      (acc[k] = acc[k] || []).push(item);
      return acc;
    },
    {} as Record<string, T[]>
  );
}
