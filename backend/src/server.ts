import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createWsServer, broadcastCandle, broadcastInit, getClients, broadcastScannerData } from './websocket/wsServer';
import { fetchHistoricalCandles, generateNextMockCandle } from './data/marketDataService';
import { Candle, Pair, Timeframe, PAIRS, TIMEFRAMES, ScannerRow } from './types';
import { analyzeMarketStructure } from './engine/smc';
import WebSocket from 'ws';

const app = express();
const HTTP_PORT = parseInt(process.env.PORT || '4000');
const WS_PORT = 4001;

app.use(cors());
app.use(express.json());

// ─── Candle Cache ──────────────────────────────────────────────────────────────
// In-memory rolling buffer: pair → timeframe → candles[]
const candleCache = new Map<string, Candle[]>();

function cacheKey(pair: Pair, timeframe: Timeframe) {
  return `${pair}:${timeframe}`;
}

function getCache(pair: Pair, timeframe: Timeframe): Candle[] {
  return candleCache.get(cacheKey(pair, timeframe)) || [];
}

function setCache(pair: Pair, timeframe: Timeframe, candles: Candle[]) {
  const key = cacheKey(pair, timeframe);
  // Keep only latest 500
  const trimmed = candles.slice(-500);
  candleCache.set(key, trimmed);
}

function appendCandle(pair: Pair, timeframe: Timeframe, candle: Candle) {
  const existing = getCache(pair, timeframe);
  const updated = [...existing, candle].slice(-500);
  candleCache.set(cacheKey(pair, timeframe), updated);
}

// ─── REST API ─────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

app.get('/api/candles/:pair/:timeframe', async (req, res) => {
  const pair = req.params.pair.toUpperCase() as Pair;
  const timeframe = req.params.timeframe as Timeframe;

  if (!PAIRS.includes(pair)) {
    return res.status(400).json({ error: `Unknown pair: ${pair}` });
  }

  let candles = getCache(pair, timeframe);
  if (candles.length === 0) {
    candles = await fetchHistoricalCandles(pair, timeframe);
    setCache(pair, timeframe, candles);
  }

  return res.json({ pair, timeframe, candles, count: candles.length });
});

app.get('/api/pairs', (_req, res) => {
  res.json({ pairs: PAIRS });
});

// ─── WebSocket Server ─────────────────────────────────────────────────────────
const wss = createWsServer(WS_PORT);

// When a client connects, send them their initial candle history
wss.on('connection', async (ws) => {
  // Small delay to let the client send its subscription
  setTimeout(async () => {
    const clients = getClients();
    const sub = clients.get(ws as WebSocket);
    if (!sub) return;

    let candles = getCache(sub.pair, sub.timeframe);
    if (candles.length === 0) {
      candles = await fetchHistoricalCandles(sub.pair, sub.timeframe);
      setCache(sub.pair, sub.timeframe, candles);
    }
    broadcastInit(ws as WebSocket, sub.pair, sub.timeframe, candles);
  }, 500);
});

// ─── Pre-load EURUSD 1min at startup ─────────────────────────────────────────
async function preload() {
  console.log('[Server] Pre-loading EURUSD 1min...');
  const candles = await fetchHistoricalCandles('EURUSD', '1min', 200);
  setCache('EURUSD', '1min', candles);
  console.log(`[Server] Loaded ${candles.length} candles.`);
}

// ─── Live Candle Simulation ───────────────────────────────────────────────────
// Simulates new candles every 5 seconds for demo purposes
// Replace with real Twelve Data WebSocket stream when you have an API key
function startLiveSimulation() {
  console.log('[Server] Starting live candle simulation (5s tick)...');

  setInterval(() => {
    const clients = getClients();
    const activeSubs = new Set<string>();

    // Collect unique pair:timeframe subscriptions
    clients.forEach((sub) => {
      activeSubs.add(cacheKey(sub.pair, sub.timeframe));
    });

    activeSubs.forEach((key) => {
      const [pair, timeframe] = key.split(':') as [Pair, Timeframe];
      const existing = getCache(pair, timeframe);
      if (existing.length === 0) return;

      const lastCandle = existing[existing.length - 1];
      const newCandle = generateNextMockCandle(pair, lastCandle);
      appendCandle(pair, timeframe, newCandle);
      broadcastCandle(pair, timeframe, newCandle);
    });
  }, 5000); // every 5 seconds
}

// ─── SMC Scanner Loop ─────────────────────────────────────────────────────────
function startScanner() {
  console.log('[Server] Starting SMC scanner (10s tick)...');
  setInterval(async () => {
    const rows: ScannerRow[] = [];
    for (const pair of PAIRS) {
      const timeframe: Timeframe = '15min'; // Baseline timeframe for the scanner
      let candles = getCache(pair, timeframe);
      
      if (candles.length < 50) {
        candles = await fetchHistoricalCandles(pair, timeframe, 200);
        setCache(pair, timeframe, candles);
      }
      
      const row = analyzeMarketStructure(pair, candles);
      rows.push(row);
    }
    
    broadcastScannerData(rows);
  }, 10000);
}

// ─── Start HTTP + init ────────────────────────────────────────────────────────
app.listen(HTTP_PORT, async () => {
  console.log(`[Server] HTTP API running on http://localhost:${HTTP_PORT}`);
  console.log(`[Server] WebSocket running on ws://localhost:${WS_PORT}`);
  await preload();
  startLiveSimulation();
  startScanner();
});

export default app;
