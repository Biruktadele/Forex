'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { Candle, Pair, Timeframe, WSMessage, ScannerRow } from '@/types/liquidity';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4001';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

interface UseWebSocketReturn {
  candles: Candle[];
  status: ConnectionStatus;
  subscribe: (pair: Pair, timeframe: Timeframe) => void;
  lastCandle: Candle | null;
  scannerData: ScannerRow[];
}

export function useWebSocket(
  initialPair: Pair,
  initialTimeframe: Timeframe
): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [lastCandle, setLastCandle] = useState<Candle | null>(null);
  const [scannerData, setScannerData] = useState<ScannerRow[]>([]);
  const pairRef = useRef<Pair>(initialPair);
  const timeframeRef = useRef<Timeframe>(initialTimeframe);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setStatus('connecting');
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus('connected');
      ws.send(JSON.stringify({
        type: 'subscribe',
        pair: pairRef.current,
        timeframe: timeframeRef.current,
      }));
    };

    ws.onmessage = (event) => {
      try {
        const msg: WSMessage = JSON.parse(event.data);

        if (msg.type === 'candles_init') {
          const data = msg.data as Candle[];
          setCandles(data);
          if (data.length > 0) setLastCandle(data[data.length - 1]);
        } else if (msg.type === 'candle') {
          const candle = msg.data as Candle;
          setLastCandle(candle);
          setCandles((prev) => {
            const updated = [...prev, candle].slice(-500);
            return updated;
          });
        } else if (msg.type === 'scanner_update') {
          const rows = msg.data as ScannerRow[];
          setScannerData(rows);
        }
      } catch {
        // ignore malformed
      }
    };

    ws.onerror = () => setStatus('error');

    ws.onclose = () => {
      setStatus('disconnected');
      // Auto-reconnect after 3s
      setTimeout(() => connect(), 3000);
    };
  }, []);

  const subscribe = useCallback((pair: Pair, timeframe: Timeframe) => {
    pairRef.current = pair;
    timeframeRef.current = timeframe;
    setCandles([]);
    setLastCandle(null);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'subscribe', pair, timeframe }));
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  return { candles, status, subscribe, lastCandle, scannerData };
}
