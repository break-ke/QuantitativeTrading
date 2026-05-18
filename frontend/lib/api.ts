const API_BASE = "http://127.0.0.1:8000/api";

export interface StockItem {
  code: string;
  name: string;
  price: number;
  pct_change: number;
  change: number;
  volume: number;
  amount: number;
  pe: number;
}

export interface HistoryItem {
  date: string;
  open: number;
  close: number;
  high: number;
  low: number;
  volume: number;
  pct_change: number;
}

export interface BacktestParams {
  code: string;
  strategy: string;
  initial_capital: number;
  fast_period: number;
  slow_period: number;
  days: number;
}

export interface BacktestResult {
  total_return: number;
  annual_return: number;
  max_drawdown: number;
  sharpe_ratio: number;
  win_rate: number;
  total_trades: number;
  equity_curve: { date: string; value: number }[];
  trades: { date: string; type: string; price: number }[];
  config: BacktestParams;
}

export async function fetchStocks(): Promise<StockItem[]> {
  const res = await fetch(`${API_BASE}/stocks`);
  return res.json();
}

export interface AnalysisReport {
  summary: string;
  trend: { direction: string; strength: string; stage?: string };
  risk: { level: string; color: string; score: number; volatility_annual?: number; volatility?: number; max_drawdown_20d: number; factors: string[]; description?: string; risk_items?: string[]; max_dd_20d?: number; max_dd_60d?: number; consecutive_up?: number; consecutive_down?: number };
  signals: { type: string; strength: string; reason: string }[];
  confidence: number;
  sections?: {
    technical: any;
    capital: any;
    risk_analysis: any;
    conclusion: any;
  };
  volume_analysis?: any;
}

export async function fetchStock(code: string, days = 250): Promise<{
  history: HistoryItem[];
  indicators: Record<string, any>;
  analysis: AnalysisReport;
}> {
  const res = await fetch(`${API_BASE}/stock/${code}?days=${days}`);
  return res.json();
}

export async function runBacktest(params: BacktestParams): Promise<BacktestResult> {
  const res = await fetch(`${API_BASE}/backtest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return res.json();
}
