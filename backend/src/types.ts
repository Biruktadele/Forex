export type Pair =
  | 'EURUSD' | 'GBPUSD' | 'USDJPY' | 'AUDUSD'
  | 'USDCHF' | 'USDCAD' | 'EURGBP' | 'EURAUD' | 'XAUUSD';

export type Timeframe = '1min' | '5min' | '15min' | '1h' | '4h' | '1day';

export type Session = 'Asia' | 'London' | 'New York' | 'Off';

export interface Candle {
  time: number;       // Unix timestamp (seconds)
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface MarketState {
  pair: Pair;
  timeframe: Timeframe;
  candles: Candle[];
  lastUpdate: number;
}

export interface ScannerRow {
  pair: Pair;
  session: Session;
  trend: 'Bullish' | 'Bearish' | 'Range';
  bias: 'Premium' | 'Discount' | 'Neutral';
  bsl: boolean;
  ssl: boolean;
  sweep: boolean;
  bos: boolean;
  score: number;
}

export interface WSMessage {
  type: 'candle' | 'candles_init' | 'scanner_update' | 'heartbeat' | 'error';
  pair?: Pair;
  timeframe?: Timeframe;
  data: Candle | Candle[] | ScannerRow[] | string;
  timestamp: number;
}

export const PAIRS: Pair[] = [
  'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD',
  'USDCHF', 'USDCAD', 'EURGBP', 'EURAUD', 'XAUUSD'
];

export const TIMEFRAMES: Timeframe[] = ['1min', '5min', '15min', '1h', '4h', '1day'];

export const PIP_SIZE: Record<Pair, number> = {
  EURUSD: 0.0001, GBPUSD: 0.0001, USDJPY: 0.01,
  AUDUSD: 0.0001, USDCHF: 0.0001, USDCAD: 0.0001,
  EURGBP: 0.0001, EURAUD: 0.0001, XAUUSD: 0.1,
};
