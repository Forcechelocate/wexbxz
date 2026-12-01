// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
export type TradeDirection = 'long' | 'short';
export type TradeStatus = 'open' | 'closed';
export type TradeSource = 'api_sync' | 'csv_import' | 'manual';
export type BrokerType = 'binance_spot' | 'binance_futures' | 'xm' | 'exness' | 'manual';
export type TradingSession = 'Asia' | 'London' | 'NY' | 'Off-hours';
export type TagCategory = 'setup' | 'mistake' | 'emotion';
export type ReportPeriod = 'daily' | 'weekly' | 'monthly';

export interface UserProfile {
  id: string;
  display_name: string | null;
  base_currency: string;
  created_at: string;
}

export interface ConnectedAccount {
  id: string;
  user_id: string;
  broker: BrokerType;
  label: string;
  api_key_encrypted: string | null;
  api_secret_encrypted: string | null;
  starting_balance: number;
  currency: string;
  is_active: boolean;
  created_at: string;
}

export interface Trade {
  id: string;
  user_id: string;
  account_id: string;
  symbol: string;
  direction: TradeDirection;
  entry_price: number;
  exit_price: number | null;
  size: number;
  entry_time: string;
  exit_time: string | null;
  pnl: number | null;
  pnl_percent: number | null;
  commission: number | null;
  r_multiple: number | null;
  strategy_id: string | null;
  session: TradingSession | null;
  status: TradeStatus;
  source: TradeSource;
  raw_import_ref: string | null;
  created_at: string;
}

export interface TradeNote {
  id: string;
  trade_id: string;
  note: string;
  mistake_tag: string | null;
  emotion_tag: string | null;
  screenshot_urls: string[];
  created_at: string;
}

export interface Strategy {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  rules: Record<string, unknown> | null;
  created_at: string;
}

export interface Tag {
  id: string;
  user_id: string;
  name: string;
  category: TagCategory;
}

export interface TradeTag {
  trade_id: string;
  tag_id: string;
}

export interface PropFirmRule {
  id: string;
  account_id: string;
  max_daily_loss: number;
  max_total_drawdown: number;
  profit_target: number;
  active: boolean;
}

export interface AIReport {
  id: string;
  user_id: string;
  period: ReportPeriod;
  period_start: string;
  content: string;
  stats_snapshot: Record<string, unknown>;
  created_at: string;
}

export interface Backtest {
  id: string;
  user_id: string;
  strategy_id: string;
  symbol: string;
  timeframe: string;
  date_range: { start: string; end: string };
  results: BacktestResults;
  created_at: string;
}

export interface BacktestResults {
  total_trades: number;
  wins: number;
  losses: number;
  win_rate: number;
  profit_factor: number;
  expectancy: number;
  max_drawdown: number;
  equity_curve: { date: string; equity: number }[];
  trades: BacktestTrade[];
}

export interface BacktestTrade {
  entry_time: string;
  exit_time: string;
  direction: TradeDirection;
  entry_price: number;
  exit_price: number;
  pnl: number;
  r_multiple: number;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface ReportPreset {
  id: string;
  name: string;
  dimension: ReportDimension;
  metric: ReportMetric;
  chartType: 'bar' | 'line' | 'pie';
}

export type ReportDimension =
  | 'symbol'
  | 'strategy'
  | 'tag'
  | 'session'
  | 'day_of_week'
  | 'hour_of_day'
  | 'r_multiple_bucket'
  | 'month';

export type ReportMetric =
  | 'win_rate'
  | 'avg_pnl'
  | 'total_pnl'
  | 'expectancy'
  | 'trade_count'
  | 'profit_factor';

export interface DashboardStats {
  totalTrades: number;
  winRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  expectancy: number;
  currentStreak: number;
  totalPnl: number;
  maxDrawdown: number;
  bestTrade: number;
  worstTrade: number;
}

export interface CalendarDay {
  date: string;
  pnl: number;
  tradeCount: number;
}
