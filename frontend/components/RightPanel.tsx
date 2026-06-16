'use client';
import { TrendingUp, TrendingDown, Minus, Target, Zap, BarChart2 } from 'lucide-react';
import { Candle, Pair } from '@/types/liquidity';
import { useSession } from '@/hooks/useSession';

interface RightPanelProps {
  pair: Pair;
  candles: Candle[];
  lastCandle?: Candle | null;
}

function getTrend(candles: Candle[]): 'Bullish' | 'Bearish' | 'Range' {
  if (candles.length < 20) return 'Range';
  const recent = candles.slice(-20);
  const first = recent[0].close;
  const last = recent[recent.length - 1].close;
  const change = ((last - first) / first) * 100;
  if (change > 0.05) return 'Bullish';
  if (change < -0.05) return 'Bearish';
  return 'Range';
}

function getBias(candles: Candle[]): 'Premium' | 'Discount' | 'Neutral' {
  if (candles.length < 50) return 'Neutral';
  const slice = candles.slice(-50);
  const high = Math.max(...slice.map(c => c.high));
  const low = Math.min(...slice.map(c => c.low));
  const mid = (high + low) / 2;
  const current = slice[slice.length - 1].close;
  if (current > mid * 1.001) return 'Premium';
  if (current < mid * 0.999) return 'Discount';
  return 'Neutral';
}

function getVolatility(candles: Candle[]): number {
  if (candles.length < 10) return 0;
  const recent = candles.slice(-10);
  const ranges = recent.map(c => c.high - c.low);
  const avg = ranges.reduce((a, b) => a + b, 0) / ranges.length;
  return avg;
}

function getProbabilityScore(candles: Candle[], trend: string): number {
  // Placeholder score for Phase 1 — Phase 3 adds full scoring
  if (candles.length < 20) return 0;
  const base = trend === 'Bullish' ? 65 : trend === 'Bearish' ? 60 : 40;
  return Math.min(99, base + Math.floor(Math.random() * 10));
}

function scoreColor(score: number): string {
  if (score >= 75) return 'var(--accent-green)';
  if (score >= 50) return 'var(--accent-gold)';
  return 'var(--accent-red)';
}

export default function RightPanel({ pair, candles, lastCandle }: RightPanelProps) {
  const trend = getTrend(candles);
  const bias = getBias(candles);
  const { session } = useSession();
  const score = getProbabilityScore(candles, trend);
  const volatility = getVolatility(candles);

  const trendColor = trend === 'Bullish' ? 'var(--accent-green)'
    : trend === 'Bearish' ? 'var(--accent-red)' : 'var(--text-muted)';

  const biasColor = bias === 'Discount' ? 'var(--accent-green)'
    : bias === 'Premium' ? 'var(--accent-red)' : 'var(--text-muted)';

  return (
    <aside style={{
      gridArea: 'right',
      background: 'var(--bg-surface)',
      borderLeft: '1px solid var(--border)',
      overflowY: 'auto',
      padding: '14px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
    }}>
      {/* ── Market Structure ── */}
      <div className="card animate-fade-in">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <BarChart2 size={13} style={{ color: 'var(--accent-gold)' }} />
          <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Market Structure
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Row label="Trend" value={trend} color={trendColor}
            icon={trend === 'Bullish' ? <TrendingUp size={12} /> : trend === 'Bearish' ? <TrendingDown size={12} /> : <Minus size={12} />}
          />
          <Row label="Bias" value={bias} color={biasColor} />
          <Row
            label="Session"
            value={session.current}
            color={session.color}
          />
        </div>
      </div>

      {/* ── Probability Score ── */}
      <div className="card animate-fade-in">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Zap size={13} style={{ color: 'var(--accent-gold)' }} />
          <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Setup Score
          </span>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '10px' }}>
          <span style={{
            fontSize: '40px',
            fontWeight: '800',
            fontFamily: 'JetBrains Mono, monospace',
            color: scoreColor(score),
            lineHeight: 1,
          }}>
            {candles.length > 10 ? score : '--'}
          </span>
          <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>/100</span>
        </div>

        <div className="score-bar">
          <div
            className="score-fill"
            style={{
              width: `${candles.length > 10 ? score : 0}%`,
              background: `linear-gradient(90deg, ${scoreColor(score)}, ${scoreColor(score)}aa)`,
            }}
          />
        </div>

        <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '8px', textAlign: 'center' }}>
          Phase 1 — Full scoring in Phase 3
        </p>
      </div>

      {/* ── Liquidity Magnet ── */}
      <div className="card animate-fade-in">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Target size={13} style={{ color: 'var(--accent-gold)' }} />
          <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Liquidity Magnet
          </span>
        </div>

        {lastCandle && candles.length > 10 ? (
          <>
            <MagnetRow
              label="BSL Target"
              value={Math.max(...candles.slice(-30).map(c => c.high))}
              pair={pair}
              color="var(--accent-red)"
              direction="▲"
            />
            <div style={{ height: '8px' }} />
            <MagnetRow
              label="SSL Target"
              value={Math.min(...candles.slice(-30).map(c => c.low))}
              pair={pair}
              color="var(--accent-blue)"
              direction="▼"
            />
          </>
        ) : (
          <div className="skeleton" style={{ height: '40px' }} />
        )}
      </div>

      {/* ── OHLC ── */}
      {lastCandle && (
        <div className="card animate-slide-up">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Last Candle
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            {[
              { label: 'O', value: lastCandle.open, color: 'var(--text-secondary)' },
              { label: 'H', value: lastCandle.high, color: 'var(--accent-green)' },
              { label: 'L', value: lastCandle.low, color: 'var(--accent-red)' },
              { label: 'C', value: lastCandle.close, color: lastCandle.close >= lastCandle.open ? 'var(--accent-green)' : 'var(--accent-red)' },
            ].map(({ label, value, color }) => (
              <div key={label} style={{
                background: 'var(--bg-card-2)',
                borderRadius: '6px',
                padding: '6px 8px',
              }}>
                <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginBottom: '2px' }}>{label}</div>
                <div className="text-mono" style={{ fontSize: '11px', fontWeight: '600', color }}>
                  {value.toFixed(pair === 'USDJPY' ? 3 : pair === 'XAUUSD' ? 2 : 5)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Volatility ── */}
      {candles.length > 10 && (
        <div className="card animate-fade-in">
          <div style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
            Volatility (ATR)
          </div>
          <div className="text-mono" style={{ fontSize: '18px', fontWeight: '700', color: 'var(--accent-cyan)' }}>
            {volatility.toFixed(pair === 'XAUUSD' ? 1 : pair === 'USDJPY' ? 3 : 5)}
          </div>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
            10-candle average range
          </div>
        </div>
      )}
    </aside>
  );
}

function Row({ label, value, color, icon }: {
  label: string; value: string; color: string; icon?: React.ReactNode;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color }}>
        {icon}
        <span style={{ fontSize: '12px', fontWeight: '600' }}>{value}</span>
      </div>
    </div>
  );
}

function MagnetRow({ label, value, pair, color, direction }: {
  label: string; value: number; pair: Pair; color: string; direction: string;
}) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '6px 8px', borderRadius: '6px',
      background: `${color}10`, border: `1px solid ${color}25`,
    }}>
      <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
        <span style={{ color, marginRight: '4px' }}>{direction}</span>{label}
      </div>
      <span className="text-mono" style={{ fontSize: '12px', fontWeight: '700', color }}>
        {value.toFixed(pair === 'USDJPY' ? 3 : pair === 'XAUUSD' ? 2 : 5)}
      </span>
    </div>
  );
}
