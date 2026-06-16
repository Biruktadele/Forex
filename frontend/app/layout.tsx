import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AZRA LIS — Liquidity Intelligence System',
  description:
    'Professional real-time forex liquidity detection platform. Identify EQH/EQL, BSL/SSL, BOS, CHoCH, Order Blocks, and FVGs automatically using Smart Money Concepts (SMC/ICT).',
  keywords: ['forex', 'liquidity', 'SMC', 'ICT', 'trading', 'order blocks', 'market structure'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
