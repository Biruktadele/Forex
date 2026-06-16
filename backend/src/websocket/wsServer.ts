import WebSocket, { WebSocketServer } from 'ws';
import { Candle, Pair, Timeframe, WSMessage, PAIRS } from '../types';

interface ClientSubscription {
  pair: Pair;
  timeframe: Timeframe;
}

const clients = new Map<WebSocket, ClientSubscription>();

export function createWsServer(port: number) {
  const wss = new WebSocketServer({ port });

  wss.on('connection', (ws) => {
    console.log(`[WS] Client connected. Total: ${wss.clients.size}`);

    // Default subscription
    clients.set(ws, { pair: 'EURUSD', timeframe: '1min' });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());

        if (msg.type === 'subscribe') {
          const pair = msg.pair as Pair;
          const timeframe = msg.timeframe as Timeframe;
          if (PAIRS.includes(pair)) {
            clients.set(ws, { pair, timeframe });
            console.log(`[WS] Client subscribed to ${pair} ${timeframe}`);
          }
        }
      } catch {
        // ignore malformed messages
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      console.log(`[WS] Client disconnected. Total: ${wss.clients.size}`);
    });

    ws.on('error', (err) => {
      console.error('[WS] Error:', err.message);
    });
  });

  // Heartbeat every 30s
  setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'heartbeat', timestamp: Date.now() }));
      }
    });
  }, 30_000);

  console.log(`[WS] WebSocket server running on ws://localhost:${port}`);
  return wss;
}

export function broadcastCandle(pair: Pair, timeframe: Timeframe, candle: Candle) {
  const message: WSMessage = {
    type: 'candle',
    pair,
    timeframe,
    data: candle,
    timestamp: Date.now(),
  };
  const payload = JSON.stringify(message);

  clients.forEach((sub, ws) => {
    if (ws.readyState === WebSocket.OPEN && sub.pair === pair && sub.timeframe === timeframe) {
      ws.send(payload);
    }
  });
}

export function broadcastInit(ws: WebSocket, pair: Pair, timeframe: Timeframe, candles: Candle[]) {
  if (ws.readyState === WebSocket.OPEN) {
    const message: WSMessage = {
      type: 'candles_init',
      pair,
      timeframe,
      data: candles,
      timestamp: Date.now(),
    };
    ws.send(JSON.stringify(message));
  }
}

export function broadcastScannerData(rows: import('../types').ScannerRow[]) {
  const message: WSMessage = {
    type: 'scanner_update',
    data: rows,
    timestamp: Date.now(),
  };
  const payload = JSON.stringify(message);

  clients.forEach((_, ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  });
}

export function getClients() { return clients; }
