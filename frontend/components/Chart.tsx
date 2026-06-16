'use client';
import { useEffect, useRef, useLayoutEffect } from 'react';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  CandlestickData,
  ColorType,
  CrosshairMode,
  UTCTimestamp,
} from 'lightweight-charts';
import { Candle, Pair, Timeframe } from '@/types/liquidity';

interface ChartProps {
  candles: Candle[];
  pair: Pair;
  timeframe: Timeframe;
  isLoading?: boolean;
}

function toChartCandle(c: Candle): CandlestickData {
  return {
    time: c.time as UTCTimestamp,
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
  };
}

export default function ChartComponent({ candles, pair, timeframe, isLoading }: ChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  // ── Create chart once ──────────────────────────────────────────────
  useLayoutEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#080c14' },
        textColor: '#8b9fc4',
        fontSize: 11,
        fontFamily: "'JetBrains Mono', monospace",
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.03)' },
        horzLines: { color: 'rgba(255,255,255,0.03)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: 'rgba(245,158,11,0.4)', labelBackgroundColor: '#1a2535' },
        horzLine: { color: 'rgba(245,158,11,0.4)', labelBackgroundColor: '#1a2535' },
      },
      rightPriceScale: {
        borderColor: 'rgba(255,255,255,0.06)',
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: {
        borderColor: 'rgba(255,255,255,0.06)',
        timeVisible: true,
        secondsVisible: false,
        fixLeftEdge: false,
      },
      watermark: {
        visible: true,
        text: `AZRA LIS — ${pair}`,
        color: 'rgba(255,255,255,0.03)',
        fontSize: 48,
        fontFamily: 'Inter, sans-serif',
        fontStyle: 'bold',
        horzAlign: 'center',
        vertAlign: 'center',
      },
    });

    const series = chart.addCandlestickSeries({
      upColor:          '#22c55e',
      downColor:        '#ef4444',
      borderUpColor:    '#22c55e',
      borderDownColor:  '#ef4444',
      wickUpColor:      '#22c55e',
      wickDownColor:    '#ef4444',
    });

    chartRef.current = chart;
    seriesRef.current = series;

    // ResizeObserver for responsive sizing
    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      chart.resize(width, height);
    });
    observer.observe(containerRef.current);
    resizeObserverRef.current = observer;

    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);  // eslint-disable-line

  // ── Update watermark when pair changes ────────────────────────────
  useEffect(() => {
    chartRef.current?.applyOptions({
      watermark: {
        text: `AZRA LIS — ${pair} ${timeframe}`,
        visible: true,
        color: 'rgba(255,255,255,0.03)',
        fontSize: 42,
        fontFamily: 'Inter, sans-serif',
        fontStyle: 'bold',
        horzAlign: 'center',
        vertAlign: 'center',
      },
    });
  }, [pair, timeframe]);

  // ── Full candle reload ────────────────────────────────────────────
  useEffect(() => {
    if (!seriesRef.current || candles.length === 0) return;
    const data = candles.map(toChartCandle);
    seriesRef.current.setData(data);
    chartRef.current?.timeScale().fitContent();
  }, [pair, timeframe]); // eslint-disable-line

  // ── Append newest candle (live update) ───────────────────────────
  useEffect(() => {
    if (!seriesRef.current || candles.length === 0) return;

    const all = candles.map(toChartCandle);

    // On first load for this pair/tf, set full data
    try {
      seriesRef.current.setData(all);
      chartRef.current?.timeScale().scrollToRealTime();
    } catch {
      // update last bar only
      const last = all[all.length - 1];
      seriesRef.current.update(last);
    }
  }, [candles]);

  return (
    <div
      style={{
        gridArea: 'chart',
        position: 'relative',
        background: '#080c14',
        overflow: 'hidden',
      }}
    >
      {/* Chart container */}
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {/* Loading overlay */}
      {isLoading && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(8,12,20,0.85)',
          backdropFilter: 'blur(4px)',
          zIndex: 20,
          flexDirection: 'column', gap: '12px',
        }}>
          <div style={{
            width: '36px', height: '36px', borderRadius: '50%',
            border: '3px solid rgba(245,158,11,0.2)',
            borderTopColor: 'var(--accent-gold)',
            animation: 'spin 0.8s linear infinite',
          }} />
          <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            Loading {pair} {timeframe}…
          </span>
        </div>
      )}

      {/* No data state */}
      {!isLoading && candles.length === 0 && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column', gap: '8px',
        }}>
          <span style={{ fontSize: '32px' }}>📊</span>
          <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            Waiting for market data…
          </span>
        </div>
      )}

      {/* Pair + TF label overlay */}
      <div style={{
        position: 'absolute', top: '10px', left: '12px',
        display: 'flex', alignItems: 'center', gap: '8px',
        pointerEvents: 'none', zIndex: 10,
      }}>
        <span style={{
          fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)',
          background: 'rgba(8,12,20,0.7)', padding: '3px 8px', borderRadius: '6px',
          backdropFilter: 'blur(8px)',
        }}>
          {pair}
        </span>
        <span style={{
          fontSize: '11px', color: 'var(--accent-gold)',
          background: 'rgba(245,158,11,0.12)', padding: '3px 8px', borderRadius: '6px',
          fontWeight: '600',
        }}>
          {timeframe}
        </span>
        <span style={{
          fontSize: '10px', color: 'var(--text-muted)',
          background: 'rgba(8,12,20,0.7)', padding: '3px 8px', borderRadius: '6px',
        }}>
          {candles.length} candles
        </span>
      </div>

      {/* Spin animation */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
