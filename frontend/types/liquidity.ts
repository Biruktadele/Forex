export type Pair =
  | 'EURUSD' | 'GBPUSD' | 'USDJPY' | 'AUDUSD'
  | 'USDCHF' | 'USDCAD' | 'EURGBP' | 'EURAUD' | 'XAUUSD';

export type Timeframe = '1min' | '5min' | '15min' | '1h' | '4h' | '1day';

export type Session = 'Asia' | 'London' | 'New York' | 'Off';

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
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
  'USDCHF', 'USDCAD', 'EURGBP', 'EURAUD', 'XAUUSD',
];

export const TIMEFRAMES: { label: string; value: Timeframe }[] = [
  { label: '1M', value: '1min' },
  { label: '5M', value: '5min' },
  { label: '15M', value: '15min' },
  { label: '1H', value: '1h' },
  { label: '4H', value: '4h' },
  { label: '1D', value: '1day' },
];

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
