'use client';
import { useEffect, useState } from 'react';
import { Session } from '@/types/liquidity';

interface SessionInfo {
  current: Session;
  color: string;
  nextSession: Session;
  timeToNext: string;
}

// All times in UTC
const SESSIONS: { name: Session; start: number; end: number }[] = [
  { name: 'Asia',     start: 0,  end: 8  },
  { name: 'London',   start: 7,  end: 16 },
  { name: 'New York', start: 12, end: 21 },
];

function getSessionInfo(utcHour: number): SessionInfo {
  // Check overlapping sessions (London + NY overlap = NY priority)
  const active = SESSIONS.filter(s => utcHour >= s.start && utcHour < s.end);
  const current: Session = active.length > 0
    ? (active[active.length - 1].name)  // last match = highest priority
    : 'Off';

  const colorMap: Record<Session, string> = {
    Asia:      '#a855f7',
    London:    '#3b82f6',
    'New York': '#22c55e',
    Off:       '#6b7280',
  };

  // Find next session
  const nextIdx = SESSIONS.findIndex(s => s.start > utcHour) ?? 0;
  const next = SESSIONS[nextIdx] || SESSIONS[0];
  const hoursToNext = next.start > utcHour
    ? next.start - utcHour
    : 24 - utcHour + next.start;

  return {
    current,
    color: colorMap[current],
    nextSession: next.name,
    timeToNext: `${hoursToNext}h`,
  };
}

export function useSession() {
  const [utcTime, setUtcTime] = useState(new Date());
  const [session, setSession] = useState<SessionInfo>(
    getSessionInfo(new Date().getUTCHours())
  );

  useEffect(() => {
    const tick = setInterval(() => {
      const now = new Date();
      setUtcTime(now);
      setSession(getSessionInfo(now.getUTCHours()));
    }, 1000);
    return () => clearInterval(tick);
  }, []);

  return { utcTime, session };
}
