'use client';
import { PAIRS, Pair, ScannerRow } from '@/types/liquidity';
import { useMemo } from 'react';
import { Candle } from '@/types/liquidity';

interface BottomPanelProps {
  activePair: Pair;
  onSelectPair: (p: Pair) => void;
  scannerData: ScannerRow[];
}

export default function BottomPanel({ activePair, onSelectPair, scannerData }: BottomPanelProps) {
  // Use the data from the backend scanner engine.
  // Sort rows to put activePair first, or just map them directly.
  const rows = useMemo<ScannerRow[]>(() => {
    if (!scannerData || scannerData.length === 0) {
      // Fallback empty rows if no data yet
      return PAIRS.map(pair => ({
        pair, session: 'Off', trend: 'Range', bias: 'Neutral', bsl: false, ssl: false, sweep: false, bos: false, score: 0
      }));
    }
    return scannerData;
  }, [scannerData]);

  return (
    <div style={{
      gridArea: 'bottom',
      background: 'var(--bg-surface)',
      borderTop: '1px solid var(--border)',
      overflowX: 'auto',
      overflowY: 'auto',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        padding: '8px 16px',
        borderBottom: '1px solid var(--border)',
        position: 'sticky', top: 0, background: 'var(--bg-surface)', zIndex: 10,
      }}>
        <div style={{
          width: '6px', height: '6px', borderRadius: '50%',
          background: 'var(--accent-gold)',
          animation: 'pulse-dot 2s infinite',
        }} />
        <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Pair Scanner
        </span>
        <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: '4px' }}>
          — {PAIRS.length} pairs monitored
        </span>
        <span style={{ marginLeft: 'auto', fontSize: '10px', color: 'var(--text-muted)' }}>
          Phase 1: Detection in Phase 2 ↗
        </span>
      </div>

      <table className="scanner-table">
        <thead>
          <tr>
            <th>Pair</th>
            <th>Session</th>
            <th>Trend</th>
            <th>Bias</th>
            <th>BSL</th>
            <th>SSL</th>
            <th>Sweep</th>
            <th>BOS</th>
            <th style={{ minWidth: '90px' }}>Score</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.pair}
              className={row.pair === activePair ? 'active' : ''}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelectPair(row.pair)}
            >
              <td>
                <span style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '13px' }}>
                  {row.pair}
                </span>
              </td>
              <td>
                <SessionBadge session={row.session} />
              </td>
              <td>
                <TrendBadge trend={row.trend} />
              </td>
              <td>
                <BiasBadge bias={row.bias} />
              </td>
              <BoolCell value={row.bsl} />
              <BoolCell value={row.ssl} />
              <BoolCell value={row.sweep} />
              <BoolCell value={row.bos} />
              <td>
              <ScoreCell score={row.score} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BoolCell({ value }: { value: boolean }) {
  return (
    <td style={{ color: value ? 'var(--accent-green)' : 'var(--text-muted)', fontWeight: value ? '700' : '400' }}>
      {value ? '✓' : '–'}
    </td>
  );
}

function ScoreCell({ score }: { score: number }) {
  const color = score >= 75 ? 'var(--accent-green)' : score >= 50 ? 'var(--accent-gold)' : 'var(--text-muted)';
  return (
    <td>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <div className="score-bar" style={{ width: '50px', flex: 'none' }}>
          <div className="score-fill" style={{ width: `${score}%`, background: color }} />
        </div>
        <span className="text-mono" style={{ fontSize: '11px', fontWeight: '700', color }}>
          {score > 0 ? score : '–'}
        </span>
      </div>
    </td>
  );
}

function SessionBadge({ session }: { session: string }) {
  const colors: Record<string, string> = {
    Asia: 'var(--session-asia)', London: 'var(--session-london)',
    'New York': 'var(--session-ny)', Off: 'var(--session-off)',
  };
  const color = colors[session] || 'var(--text-muted)';
  return (
    <span style={{
      fontSize: '10px', fontWeight: '600', color,
      background: `${color}18`, padding: '2px 6px', borderRadius: '4px',
    }}>
      {session}
    </span>
  );
}

function TrendBadge({ trend }: { trend: string }) {
  const color = trend === 'Bullish' ? 'var(--accent-green)'
    : trend === 'Bearish' ? 'var(--accent-red)' : 'var(--text-muted)';
  return (
    <span style={{
      fontSize: '10px', fontWeight: '600', color,
      background: `${color}18`, padding: '2px 6px', borderRadius: '4px',
    }}>
      {trend}
    </span>
  );
}

function BiasBadge({ bias }: { bias: string }) {
  const color = bias === 'Discount' ? 'var(--accent-green)'
    : bias === 'Premium' ? 'var(--accent-red)' : 'var(--text-muted)';
  return (
    <span style={{
      fontSize: '10px', fontWeight: '600', color,
      background: `${color}18`, padding: '2px 6px', borderRadius: '4px',
    }}>
      {bias}
    </span>
  );
}
