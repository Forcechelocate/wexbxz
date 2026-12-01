// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import Papa from 'papaparse';
import type { Trade } from '@/lib/types';
import { deriveTradingSession } from '@/lib/utils';

interface ParsedTrade {
  symbol: string;
  direction: 'long' | 'short';
  entryPrice: number;
  exitPrice: number;
  size: number;
  entryTime: string;
  exitTime: string;
  pnl: number;
  commission: number;
  rawRef: string;
}

export function parseCSVStatement(csvText: string, broker: 'xm' | 'exness'): ParsedTrade[] {
  const result = Papa.parse(csvText, { header: true, skipEmptyLines: true });
  const trades: ParsedTrade[] = [];

  for (const row of result.data as Record<string, string>[]) {
    const trade = broker === 'xm' ? parseXMRow(row) : parseExnessRow(row);
    if (trade) trades.push(trade);
  }

  return trades;
}

function parseXMRow(row: Record<string, string>): ParsedTrade | null {
  const type = (row['Type'] || row['type'] || '').toLowerCase();
  if (type !== 'buy' && type !== 'sell') return null;

  return {
    symbol: row['Symbol'] || row['symbol'] || row['Item'] || '',
    direction: type === 'buy' ? 'long' : 'short',
    entryPrice: parseFloat(row['Open Price'] || row['Price'] || '0'),
    exitPrice: parseFloat(row['Close Price'] || row['S/L'] || '0'),
    size: parseFloat(row['Volume'] || row['Size'] || '0'),
    entryTime: row['Open Time'] || row['Time'] || new Date().toISOString(),
    exitTime: row['Close Time'] || row['Time'] || new Date().toISOString(),
    pnl: parseFloat(row['Profit'] || row['P/L'] || '0'),
    commission: parseFloat(row['Commission'] || '0'),
    rawRef: `${row['Ticket'] || row['Order'] || row['Deal'] || Math.random()}`,
  };
}

function parseExnessRow(row: Record<string, string>): ParsedTrade | null {
  const type = (row['Type'] || row['type'] || row['Direction'] || '').toLowerCase();
  if (type !== 'buy' && type !== 'sell') return null;

  return {
    symbol: row['Symbol'] || row['Instrument'] || '',
    direction: type === 'buy' ? 'long' : 'short',
    entryPrice: parseFloat(row['Open price'] || row['Entry'] || '0'),
    exitPrice: parseFloat(row['Close price'] || row['Exit'] || '0'),
    size: parseFloat(row['Volume'] || row['Lots'] || '0'),
    entryTime: row['Open time'] || row['Time'] || new Date().toISOString(),
    exitTime: row['Close time'] || row['Time'] || new Date().toISOString(),
    pnl: parseFloat(row['Profit'] || row['P&L'] || '0'),
    commission: parseFloat(row['Commission'] || '0'),
    rawRef: `${row['Position'] || row['Order'] || row['Ticket'] || Math.random()}`,
  };
}

// MT4/5 HTML statement report parser
export function parseMT4HTMLStatement(html: string): ParsedTrade[] {
  const trades: ParsedTrade[] = [];
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;

  let match;
  const rows: string[][] = [];
  while ((match = rowRegex.exec(html)) !== null) {
    const cells: string[] = [];
    let cellMatch;
    while ((cellMatch = cellRegex.exec(match[1])) !== null) {
      cells.push(cellMatch[1].replace(/<[^>]+>/g, '').trim());
    }
    if (cells.length > 5) rows.push(cells);
  }

  for (const cells of rows) {
    const type = cells[2]?.toLowerCase();
    if (type !== 'buy' && type !== 'sell') continue;

    const trade: ParsedTrade = {
      symbol: cells[4] || '',
      direction: type === 'buy' ? 'long' : 'short',
      entryPrice: parseFloat(cells[5] || '0'),
      exitPrice: parseFloat(cells[9] || cells[8] || '0'),
      size: parseFloat(cells[3] || '0'),
      entryTime: cells[1] || new Date().toISOString(),
      exitTime: cells[8] || cells[1] || new Date().toISOString(),
      pnl: parseFloat(cells[cells.length - 1] || '0'),
      commission: parseFloat(cells[cells.length - 3] || '0'),
      rawRef: cells[0] || String(Math.random()),
    };
    trades.push(trade);
  }

  return trades;
}

export function convertToTradeRows(
  parsed: ParsedTrade[],
  accountId: string,
  userId: string,
  broker: string
): Partial<Trade>[] {
  return parsed.map((p) => ({
    user_id: userId,
    account_id: accountId,
    symbol: p.symbol,
    direction: p.direction,
    entry_price: p.entryPrice,
    exit_price: p.exitPrice,
    size: p.size,
    entry_time: p.entryTime,
    exit_time: p.exitTime,
    pnl: p.pnl,
    pnl_percent: p.entryPrice > 0 ? (p.pnl / (p.entryPrice * p.size)) * 100 : null,
    commission: p.commission,
    session: deriveTradingSession(p.entryTime),
    status: 'closed' as const,
    source: 'csv_import' as const,
    raw_import_ref: `${broker}_${p.rawRef}`,
  }));
}
