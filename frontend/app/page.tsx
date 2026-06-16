'use client';

import { useState, useEffect } from 'react';
import { Pair, Timeframe, Candle } from '@/types/liquidity';
import TopBar from '@/components/TopBar';
import ChartComponent from '@/components/Chart';
import RightPanel from '@/components/RightPanel';
import BottomPanel from '@/components/BottomPanel';
import { useWebSocket } from '@/hooks/useWebSocket';

export default function Dashboard() {
  const [activePair, setActivePair] = useState<Pair>('EURUSD');
  const [activeTimeframe, setActiveTimeframe] = useState<Timeframe>('1min');
  
  const { candles, status, subscribe, lastCandle, scannerData } = useWebSocket(activePair, activeTimeframe);

  const handlePairChange = (newPair: Pair) => {
    if (newPair === activePair) return;
    setActivePair(newPair);
    subscribe(newPair, activeTimeframe);
  };

  const handleTimeframeChange = (newTf: Timeframe) => {
    if (newTf === activeTimeframe) return;
    setActiveTimeframe(newTf);
    subscribe(activePair, newTf);
  };

  const lastPrice = lastCandle?.close;
  const previousClose = candles.length > 1 ? candles[candles.length - 2].close : lastPrice;
  const priceChange = lastPrice && previousClose ? lastPrice - previousClose : 0;

  return (
    <div className="dashboard-layout">
      <TopBar
        pair={activePair}
        timeframe={activeTimeframe}
        connectionStatus={status}
        onPairChange={handlePairChange}
        onTimeframeChange={handleTimeframeChange}
        lastPrice={lastPrice}
        priceChange={priceChange}
      />
      
      <ChartComponent
        pair={activePair}
        timeframe={activeTimeframe}
        candles={candles}
        isLoading={status === 'connecting' && candles.length === 0}
      />

      <RightPanel
        pair={activePair}
        candles={candles}
        lastCandle={lastCandle}
      />

      <BottomPanel
        activePair={activePair}
        onSelectPair={handlePairChange}
        scannerData={scannerData}
      />
    </div>
  );
}
