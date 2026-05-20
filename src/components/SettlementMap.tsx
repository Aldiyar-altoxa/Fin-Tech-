/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { Landmark, Globe, Activity } from 'lucide-react';

interface SettlementMapProps {
  activeScenarioId: string | null;
}

interface MapNode {
  id: string;
  name: string;
  currency: string;
  cx: number;
  cy: number;
  bank: string;
}

const INTL_NODES: MapNode[] = [
  { id: 'node-ny', name: 'New York (USD)', currency: 'USD', cx: 180, cy: 110, bank: 'Chase / Citi' },
  { id: 'node-ldn', name: 'London (GBP)', currency: 'GBP', cx: 380, cy: 80, bank: 'Barclays / HSBC' },
  { id: 'node-fra', name: 'Frankfurt (EUR)', currency: 'EUR', cx: 410, cy: 95, bank: 'Deutsche Bank' },
  { id: 'node-ala', name: 'Almaty (KZT)', currency: 'KZT', cx: 580, cy: 115, bank: 'Halyk Bank' },
  { id: 'node-tky', name: 'Tokyo (JPY)', currency: 'JPY', cx: 720, cy: 125, bank: 'MUFG Bank' },
];

export function SettlementMap({ activeScenarioId }: SettlementMapProps) {
  // Check failure states of corridors based on active scenario
  const isSwiftFail = activeScenarioId === 'swift-down';
  const isMerchantSpike = activeScenarioId === 'merchant-withdrawal-spike';
  const isFxVolatility = activeScenarioId === 'fx-volatility-crisis';

  const getCorridorColor = (corridor: string) => {
    if (isSwiftFail && (corridor === 'swift' || corridor === 'jpy')) return 'stroke-rose-500 stroke-[1.5] animate-pulse';
    if (isMerchantSpike && corridor === 'card') return 'stroke-amber-400 stroke-[2]';
    if (isFxVolatility && corridor === 'fx') return 'stroke-indigo-400 stroke-[1.2]';
    return 'stroke-blue-500/35 stroke-[1]';
  };

  const getCorridorDash = (corridor: string) => {
    if (isSwiftFail && (corridor === 'swift' || corridor === 'jpy')) return '6, 6';
    if (isMerchantSpike && corridor === 'card') return '2, 3';
    return '4, 4';
  };

  return (
    <div className="rounded-lg border border-brand-border bg-brand-card p-4 relative overflow-hidden flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-sans text-sm font-semibold tracking-wider text-white uppercase flex items-center gap-1.5">
              <Globe className="h-4 w-4 text-blue-500 animate-pulse" />
              Real-Time Settlement Corridors Map
            </h2>
            <span className="rounded bg-[#0D1117] px-1.5 py-0.5 font-mono text-[9px] text-zinc-400 border border-brand-border font-semibold">
              Live Flow Map
            </span>
          </div>
        </div>
        <p className="text-[11px] text-[#94A3B8] mt-1">Multi-currency liquidity sweeps, international SEPA, and trade routers.</p>
      </div>

      {/* Stylized World coordinate graph */}
      <div className="relative mt-4 h-[240px] w-full rounded border border-brand-border bg-[#090B0F] overflow-hidden flex items-center justify-center">
        {/* Absolute mesh background lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1F242D_1px,transparent_1px),linear-gradient(to_bottom,#1F242D_1px,transparent_1px)] bg-[size:24px_24px]" />
        
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 800 240" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Corridor Connecting lines with flowing dashes */}
          
          {/* NYC - London (Card clearing / SWIFT) */}
          <path
            d="M 180 110 Q 280 70 380 80"
            className={getCorridorColor('swift')}
            strokeDasharray={getCorridorDash('swift')}
          />
          {/* London - Frankfurt (SEPA Corridor) */}
          <path
            d="M 380 80 Q 395 85 410 95"
            className={getCorridorColor('card')}
            strokeDasharray={getCorridorDash('card')}
          />
          {/* NYC - Tokyo (FX Swaps) */}
          <path
            d="M 180 110 Q 450 160 720 125"
            className={getCorridorColor('jpy')}
            strokeDasharray={getCorridorDash('jpy')}
          />
          {/* Frankfurt - Almaty (Merchant settlement corridor) */}
          <path
            d="M 410 95 Q 495 90 580 115"
            className={getCorridorColor('fx')}
            strokeDasharray={getCorridorDash('fx')}
          />
          {/* London - Almaty (Regional Clearing) */}
          <path
            d="M 380 80 Q 480 90 580 115"
            className={getCorridorColor('swift')}
            strokeDasharray={getCorridorDash('swift')}
          />
          
          {/* Flow visual vectors (animating path blobs) */}
          {!isSwiftFail && !isMerchantSpike && !isFxVolatility && (
            <>
              {/* Pulsing signal transfer to NYC */}
              <circle r="3" fill="#3b82f6" className="animate-pulse">
                <animateMotion dur="6s" repeatCount="indefinite" path="M 380 80 Q 280 70 180 110" />
              </circle>
              {/* Pulsing signal transfer to Almaty */}
              <circle r="2.5" fill="#34d399" className="animate-pulse">
                <animateMotion dur="4.5s" repeatCount="indefinite" path="M 410 95 Q 495 90 580 115" />
              </circle>
            </>
          )}

          {/* Render active crisis indicators if SWIFT Down */}
          {isSwiftFail && (
            <>
              <circle cx="280" cy="85" r="8" fill="#f43f5e" fillOpacity="0.2" className="animate-ping" />
              <g transform="translate(275, 80)">
                <line x1="0" y1="0" x2="10" y2="10" stroke="#f43f5e" strokeWidth="2" />
                <line x1="10" y1="0" x2="0" y2="10" stroke="#f43f5e" strokeWidth="2" />
              </g>

              <circle cx="450" cy="142" r="8" fill="#f43f5e" fillOpacity="0.2" className="animate-ping" />
              <g transform="translate(445, 137)">
                <line x1="0" y1="0" x2="10" y2="10" stroke="#f43f5e" strokeWidth="2" />
                <line x1="10" y1="0" x2="0" y2="10" stroke="#f43f5e" strokeWidth="2" />
              </g>
            </>
          )}

          {/* Render active crisis indicators if FX crash */}
          {isFxVolatility && (
            <circle cx="495" cy="90" r="14" fill="#a5b4fc" fillOpacity="0.1" className="animate-pulse" />
          )}

          {/* Nodes plotting */}
          {INTL_NODES.map((nod) => {
            const isFrozenNode = isSwiftFail && nod.id === 'node-tky';
            return (
              <g key={nod.id}>
                <circle
                  cx={nod.cx}
                  cy={nod.cy}
                  r="4"
                  className={`${isFrozenNode ? 'fill-rose-500' : 'fill-blue-400'}`}
                />
                <circle
                  cx={nod.cx}
                  cy={nod.cy}
                  r="8"
                  className={`stroke-2 ${isFrozenNode ? 'stroke-rose-500/50 animate-ping' : 'stroke-blue-400/25'}`}
                  fill="none"
                />
                {/* Node Label overlay */}
                <rect
                  x={nod.cx - 45}
                  y={nod.cy - 26}
                  width="90"
                  height="18"
                  rx="2"
                  fill="#0D1117"
                  stroke="#1F242D"
                  strokeWidth="1"
                  fillOpacity="0.9"
                />
                <text
                  x={nod.cx}
                  y={nod.cy - 14}
                  textAnchor="middle"
                  fill={isFrozenNode ? '#f43f5e' : '#e4e4e7'}
                  fontSize="8"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  {nod.currency} Node
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Dynamic feed legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between text-[10px] text-zinc-500 font-mono border-t border-brand-border pt-3 gap-2">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400 inline-block" />
            SWIFT ACTIVE CORRIDORS
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-3 border-t border-dashed border-blue-500/35 inline-block" />
            PENDING FX CLEARS
          </span>
        </div>

        {activeScenarioId ? (
          <span className="text-rose-400 flex items-center gap-1 animate-pulse font-semibold">
            <Activity className="h-3.5 w-3.5" />
            {activeScenarioId === 'swift-down' 
              ? 'SWIFT CHANNELS DEGRADED' 
              : activeScenarioId === 'merchant-withdrawal-spike'
              ? 'VISA RAIL HIGH-THROUGHPUT VOLUME'
              : 'FX ARBITRAGE BRIDGE SPREAD GAP WIDE'}
          </span>
        ) : (
          <span className="text-emerald-400 flex items-center gap-1 font-semibold">
            <Activity className="h-3.5 w-3.5" />
            ALL CORRIDOR PATHS SEAMLESS (0 DELAYS)
          </span>
        )}
      </div>
    </div>
  );
}
