import { Candle, Pair, ScannerRow, Session } from '../types';

export function analyzeMarketStructure(pair: Pair, candles: Candle[]): ScannerRow {
  if (!candles || candles.length < 50) {
    return {
      pair,
      session: getCurrentSession(),
      trend: 'Range',
      bias: 'Neutral',
      bsl: false,
      ssl: false,
      sweep: false,
      bos: false,
      score: 0,
    };
  }

  const session = getCurrentSession();

  // Basic trend based on last 20 candles
  const recent20 = candles.slice(-20);
  const first20 = recent20[0].close;
  const lastClose = recent20[recent20.length - 1].close;
  const change = ((lastClose - first20) / first20) * 100;
  const trend = change > 0.05 ? 'Bullish' : change < -0.05 ? 'Bearish' : 'Range';

  // Bias based on last 50 candles
  const recent50 = candles.slice(-50);
  const high50 = Math.max(...recent50.map(c => c.high));
  const low50 = Math.min(...recent50.map(c => c.low));
  const mid50 = (high50 + low50) / 2;
  const bias = lastClose > mid50 * 1.001 ? 'Premium' : lastClose < mid50 * 0.999 ? 'Discount' : 'Neutral';

  // Find Pivot Highs and Lows (5 candle lookback: 2 left, 2 right)
  const pivots = findPivots(candles, 2, 2);
  const highs = pivots.filter(p => p.type === 'high');
  const lows = pivots.filter(p => p.type === 'low');

  // BSL: Are there prominent untested swing highs above current price?
  // We'll consider the last 5 swing points for current liquidity pools
  const recentHighs = highs.slice(-5);
  const recentLows = lows.slice(-5);

  let bsl = false;
  let ssl = false;
  let sweep = false;
  let bos = false;

  const currentPrice = candles[candles.length - 1].close;

  // BSL/SSL logic: If price is approaching a recent prominent swing point
  if (recentHighs.length > 0) {
    const highestRecent = Math.max(...recentHighs.map(h => h.price));
    if (currentPrice < highestRecent && currentPrice > highestRecent * 0.9995) bsl = true;
  }
  if (recentLows.length > 0) {
    const lowestRecent = Math.min(...recentLows.map(l => l.price));
    if (currentPrice > lowestRecent && currentPrice < lowestRecent * 1.0005) ssl = true;
  }

  // Sweep / BOS logic:
  // Check the last few candles against the older swing points
  const lastCandle = candles[candles.length - 1];
  for (const h of recentHighs) {
    if (h.index < candles.length - 1) { // exclude current candle
      // Swept the high but closed below it
      if (lastCandle.high > h.price && lastCandle.close < h.price) {
        sweep = true;
      }
      // Completely broke the high
      if (lastCandle.close > h.price) {
        bos = true;
      }
    }
  }

  for (const l of recentLows) {
    if (l.index < candles.length - 1) {
      // Swept the low but closed above it
      if (lastCandle.low < l.price && lastCandle.close > l.price) {
        sweep = true;
      }
      // Completely broke the low
      if (lastCandle.close < l.price) {
        bos = true;
      }
    }
  }

  // Compute probability score based on confluence
  let score = 40; // Base score
  if (trend === 'Bullish' || trend === 'Bearish') score += 10; // Having a trend is better than ranging
  if (bsl || ssl) score += 15; // Price approaching liquidity
  if (sweep) score += 20; // Sweeping liquidity is a strong signal
  if (bos) score += 15; // Breaking structure confirms the move
  
  // Cap at 99
  score = Math.min(score, 99);

  return { pair, session, trend, bias, bsl, ssl, sweep, bos, score };
}

function getCurrentSession(): Session {
  const utcH = new Date().getUTCHours();
  if (utcH >= 12 && utcH < 21) return 'New York';
  if (utcH >= 7 && utcH < 16) return 'London';
  if (utcH >= 0 && utcH < 8) return 'Asia';
  return 'Off';
}

function findPivots(candles: Candle[], left: number, right: number) {
  const pivots: { index: number; type: 'high' | 'low'; price: number }[] = [];
  for (let i = left; i < candles.length - right; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = 1; j <= left; j++) {
      if (candles[i - j].high > candles[i].high) isHigh = false;
      if (candles[i - j].low < candles[i].low) isLow = false;
    }
    for (let j = 1; j <= right; j++) {
      if (candles[i + j].high >= candles[i].high) isHigh = false;
      if (candles[i + j].low <= candles[i].low) isLow = false;
    }
    if (isHigh) pivots.push({ index: i, type: 'high', price: candles[i].high });
    if (isLow) pivots.push({ index: i, type: 'low', price: candles[i].low });
  }
  return pivots;
}
