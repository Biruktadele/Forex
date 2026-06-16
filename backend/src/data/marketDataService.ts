import axios from 'axios';
import { Candle, Pair, Timeframe } from '../types';

const API_KEY = process.env.TWELVE_DATA_API_KEY || 'demo';
const BASE_URL = 'https://api.twelvedata.com';

// Symbol map for Twelve Data (XAUUSD = XAU/USD)
const SYMBOL_MAP: Record<string, string> = {
  EURUSD: 'EUR/USD', GBPUSD: 'GBP/USD', USDJPY: 'USD/JPY',
  AUDUSD: 'AUD/USD', USDCHF: 'USD/CHF', USDCAD: 'USD/CAD',
  EURGBP: 'EUR/GBP', EURAUD: 'EUR/AUD', XAUUSD: 'XAU/USD',
};

export async function fetchHistoricalCandles(
  pair: Pair,
  timeframe: Timeframe,
  outputsize = 500
): Promise<Candle[]> {
  const symbol = SYMBOL_MAP[pair] || pair;

  try {
    const response = await axios.get(`${BASE_URL}/time_series`, {
      params: {
        symbol,
        interval: timeframe,
        outputsize,
        apikey: API_KEY,
        format: 'JSON',
      },
      timeout: 10000,
    });

    const data = response.data;

    if (data.status === 'error' || !data.values) {
      console.warn(`[MarketData] API error for ${pair}: ${data.message || 'No values'}. Using mock data.`);
      return generateMockCandles(pair, outputsize);
    }

    // Twelve Data returns newest first — reverse for chronological order
    const candles: Candle[] = data.values
      .reverse()
      .map((v: Record<string, string>) => ({
        time: Math.floor(new Date(v.datetime).getTime() / 1000),
        open: parseFloat(v.open),
        high: parseFloat(v.high),
        low: parseFloat(v.low),
        close: parseFloat(v.close),
        volume: v.volume ? parseFloat(v.volume) : undefined,
      }));

    console.log(`[MarketData] Loaded ${candles.length} candles for ${pair} ${timeframe}`);
    return candles;
  } catch (err) {
    console.warn(`[MarketData] Failed to fetch ${pair} ${timeframe}, using mock data:`, (err as Error).message);
    return generateMockCandles(pair, outputsize);
  }
}

// ─── Mock candle generator (used when no API key / rate limited) ───────────────
const BASE_PRICES: Record<string, number> = {
  EURUSD: 1.0850, GBPUSD: 1.2650, USDJPY: 149.50,
  AUDUSD: 0.6580, USDCHF: 0.9020, USDCAD: 1.3650,
  EURGBP: 0.8580, EURAUD: 1.6480, XAUUSD: 2320.00,
};

export function generateMockCandles(pair: string, count = 500): Candle[] {
  const basePrice = BASE_PRICES[pair] || 1.0;
  const volatility = pair === 'XAUUSD' ? 2.0 : pair.includes('JPY') ? 0.3 : 0.0008;
  const candles: Candle[] = [];

  let price = basePrice;
  const now = Math.floor(Date.now() / 1000);
  const intervalSec = 60; // 1-min candles

  for (let i = count; i >= 0; i--) {
    const time = now - i * intervalSec;
    const move = (Math.random() - 0.49) * volatility * 2;
    const open = price;
    const close = Math.max(price + move, 0.0001);
    const high = Math.max(open, close) + Math.random() * volatility;
    const low = Math.min(open, close) - Math.random() * volatility;

    candles.push({ time, open, high, low, close });
    price = close;
  }

  return candles;
}

// Live mock tick — simulates a new closing candle every minute
export function generateNextMockCandle(pair: string, lastCandle: Candle): Candle {
  const volatility = pair === 'XAUUSD' ? 2.0 : pair.includes('JPY') ? 0.3 : 0.0008;
  const move = (Math.random() - 0.49) * volatility * 2;
  const open = lastCandle.close;
  const close = Math.max(open + move, 0.0001);
  const high = Math.max(open, close) + Math.random() * volatility * 0.5;
  const low = Math.min(open, close) - Math.random() * volatility * 0.5;

  return {
    time: lastCandle.time + 60,
    open, high, low, close,
  };
}
