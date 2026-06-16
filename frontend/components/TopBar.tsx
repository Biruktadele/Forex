'use client';
import { Activity, ChevronDown, Clock, Wifi, WifiOff } from 'lucide-react';
import { PAIRS, TIMEFRAMES, Pair, Timeframe } from '@/types/liquidity';
import { useSession } from '@/hooks/useSession';
import { ConnectionStatus } from '@/hooks/useWebSocket';

interface TopBarProps {
  pair: Pair;
  timeframe: Timeframe;
  connectionStatus: ConnectionStatus;
  onPairChange: (p: Pair) => void;
  onTimeframeChange: (t: Timeframe) => void;
  lastPrice?: number | null;
  priceChange?: number;
}

export default function TopBar({
  pair,
  timeframe,
  connectionStatus,
  onPairChange,
  onTimeframeChange,
  lastPrice,
  priceChange = 0,
}: TopBarProps) {
  const { utcTime, session } = useSession();

  const utcStr = utcTime.toUTCString().split(' ').slice(1, 5).join(' ');
  const isUp = priceChange >= 0;

  return (
    <header
      style={{
        gridArea: 'topbar',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '0 16px',
        height: '52px',
        zIndex: 50,
      }}
    >
      {/* ── Logo ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '8px' }}>
        <div style={{
          width: '28px', height: '28px', borderRadius: '8px',
          background: 'linear-gradient(135deg, var(--accent-gold), #d97706)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '12px', fontWeight: '800', color: '#000',
        }}>A</div>
        <span style={{ fontWeight: '700', fontSize: '14px', letterSpacing: '-0.02em' }}>
          AZRA <span style={{ color: 'var(--accent-gold)' }}>LIS</span>
        </span>
      </div>

      <div style={{ width: '1px', height: '24px', background: 'var(--border)' }} />

      {/* ── Pair Selector ── */}
      <div style={{ position: 'relative' }}>
        <select
          id="pair-selector"
          className="select"
          value={pair}
          onChange={(e) => onPairChange(e.target.value as Pair)}
        >
          {PAIRS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <ChevronDown
          size={12}
          style={{
            position: 'absolute', right: '8px', top: '50%',
            transform: 'translateY(-50%)', color: 'var(--text-muted)',
            pointerEvents: 'none',
          }}
        />
      </div>

      {/* ── Live Price ── */}
      {lastPrice && (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
          <span className="text-mono" style={{ fontSize: '16px', fontWeight: '700' }}>
            {lastPrice.toFixed(pair === 'USDJPY' ? 3 : pair === 'XAUUSD' ? 2 : 5)}
          </span>
          <span
            className="text-mono"
            style={{ fontSize: '11px', color: isUp ? 'var(--accent-green)' : 'var(--accent-red)' }}
          >
            {isUp ? '+' : ''}{priceChange.toFixed(pair === 'USDJPY' ? 3 : 5)}
          </span>
        </div>
      )}

      {/* ── Timeframe Buttons ── */}
      <div style={{ display: 'flex', gap: '4px', marginLeft: '8px' }}>
        {TIMEFRAMES.map(({ label, value }) => (
          <button
            key={value}
            id={`tf-${value}`}
            className={`btn ${timeframe === value ? 'active' : ''}`}
            style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '6px' }}
            onClick={() => onTimeframeChange(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Spacer ── */}
      <div style={{ flex: 1 }} />

      {/* ── Session Badge ── */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '4px 12px', borderRadius: '99px',
          background: `${session.color}18`,
          border: `1px solid ${session.color}40`,
        }}
      >
        <span style={{ fontSize: '8px', color: session.color }}>●</span>
        <span style={{ fontSize: '12px', fontWeight: '600', color: session.color }}>
          {session.current === 'Off' ? 'Market Off' : `${session.current} Session`}
        </span>
      </div>

      {/* ── UTC Clock ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
        <Clock size={13} />
        <span className="text-mono" style={{ fontSize: '12px' }}>
          {utcTime.toISOString().slice(11, 19)} UTC
        </span>
      </div>

      {/* ── Connection Status ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        {connectionStatus === 'connected'
          ? <Wifi size={14} style={{ color: 'var(--accent-green)' }} />
          : <WifiOff size={14} style={{ color: 'var(--accent-red)' }} />
        }
        <div
          className={`conn-dot ${connectionStatus}`}
          title={`Status: ${connectionStatus}`}
        />
        <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
          {connectionStatus}
        </span>
      </div>

      {/* ── Market Activity ── */}
      <Activity size={14} style={{ color: 'var(--accent-gold)', opacity: 0.7 }} />
    </header>
  );
}
