/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ForecastDataPoint } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend, ReferenceArea } from 'recharts';
import { Calendar, HelpCircle, Shield, TrendingUp, Sparkles, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface ForecastChartProps {
  forecasts: {
    '24h': ForecastDataPoint[];
    '7d': ForecastDataPoint[];
    '30d': ForecastDataPoint[];
  };
  activeScenarioId: string | null;
}

export function ForecastChart({ forecasts, activeScenarioId }: ForecastChartProps) {
  const [windowRange, setWindowRange] = useState<'24h' | '7d' | '30d'>('24h');
  const [chartType, setChartType] = useState<'balance' | 'flows'>('balance');

  // Zooming & Panning State parameters
  const [zoomRange, setZoomRange] = useState<[number, number] | null>(null);
  const [refAreaLeft, setRefAreaLeft] = useState<string | null>(null);
  const [refAreaRight, setRefAreaRight] = useState<string | null>(null);

  const fullData = forecasts[windowRange] || [];

  // Whenever windowRange or scenarios shift, reset current zoom bounds
  useEffect(() => {
    setZoomRange(null);
    setRefAreaLeft(null);
    setRefAreaRight(null);
  }, [windowRange, activeScenarioId]);

  // Derived sliced data bounds
  const totalPoints = fullData.length;
  const startIdx = zoomRange ? Math.max(0, Math.min(zoomRange[0], totalPoints - 1)) : 0;
  const endIdx = zoomRange ? Math.max(startIdx, Math.min(zoomRange[1], totalPoints - 1)) : totalPoints - 1;

  // Sliced data to feed into Recharts
  const chartData = zoomRange ? fullData.slice(startIdx, endIdx + 1) : fullData;
  const isZoomed = zoomRange !== null;

  // Dynamic forecast parameters based on scenario
  let accuracyScore = 96.8;
  if (activeScenarioId === 'swift-down') {
    accuracyScore = 84.2; // degraded due to network chaos
  } else if (activeScenarioId === 'merchant-withdrawal-spike') {
    accuracyScore = 89.5;
  }

  const formatCurrency = (val: number) => {
    if (val === 0) return '$0';
    if (Math.abs(val) >= 1000000) {
      return `$${(val / 1000000).toFixed(1)}M`;
    }
    return `$${(val / 1000).toFixed(0)}K`;
  };

  // Drag-to-zoom mouse functions
  const handleMouseDown = (e: any) => {
    if (e && e.activeLabel) {
      setRefAreaLeft(e.activeLabel);
    }
  };

  const handleMouseMove = (e: any) => {
    if (e && e.activeLabel && refAreaLeft) {
      setRefAreaRight(e.activeLabel);
    }
  };

  const handleMouseUp = () => {
    if (refAreaLeft && refAreaRight) {
      let pLeft = fullData.findIndex(p => p.timeLabel === refAreaLeft);
      let pRight = fullData.findIndex(p => p.timeLabel === refAreaRight);
      
      if (pLeft !== -1 && pRight !== -1) {
        if (pLeft > pRight) {
          const temp = pLeft;
          pLeft = pRight;
          pRight = temp;
        }
        // Minimum zoom window size of 3 data points
        if (pRight - pLeft >= 2) {
          setZoomRange([pLeft, pRight]);
        }
      }
    }
    setRefAreaLeft(null);
    setRefAreaRight(null);
  };

  // Custom tooltips with rich calculations (variances, safety limits)
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload as ForecastDataPoint;
      const netFlow = dataPoint.inflow - dataPoint.outflow;
      const spreadWidth = dataPoint.upperBand - dataPoint.lowerBand;
      const bandSafety = dataPoint.projectedBalance - dataPoint.lowerBand;
      const reserveWarning = bandSafety < (dataPoint.projectedBalance * 0.08);

      return (
        <div className="rounded border border-brand-border bg-[#0D1117] p-3 shadow-xl font-sans text-[11px] leading-relaxed select-none min-w-[210px]">
          <p className="text-[#94A3B8] font-bold border-b border-brand-border pb-1.5 mb-2 uppercase tracking-wider flex justify-between">
            <span>TIMELINE: {label}</span>
            {reserveWarning && <span className="text-rose-400 font-bold font-mono animate-pulse">⚠️ RISK SPRAY</span>}
          </p>
          
          <div className="space-y-1">
            {payload.map((entry: any) => {
              const valStr = `$${Math.round(entry.value).toLocaleString()}`;
              return (
                <div key={entry.name} className="flex justify-between items-center gap-4 py-0.5">
                  <span className="text-zinc-400 capitalize flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: entry.color }} />
                    {entry.name === 'projectedBalance' ? 'Proj. Balance' : entry.name === 'actualBalance' ? 'Actual Balance' : entry.name === 'lowerBand' ? 'Lower Band (Core)' : entry.name === 'upperBand' ? 'Upper Band (Cap)' : entry.name === 'inflow' ? 'Incoming Receipts' : 'Outgoing Settled'}
                  </span>
                  <span className="font-bold text-white font-mono">{valStr}</span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-brand-border mt-2 pt-2 space-y-1.5 font-mono text-[9.5px]">
            <div className="flex justify-between text-zinc-400">
              <span>NET SWEEP FLOW:</span>
              <span className={`font-bold ${netFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {netFlow >= 0 ? '+' : ''}${netFlow.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>DEV METRIC BIAS:</span>
              <span className="font-bold text-zinc-300">${spreadWidth.toLocaleString()} (+/-)</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>CLEARING HEADROOM:</span>
              <span className={`font-bold ${reserveWarning ? 'text-rose-400' : 'text-blue-400'}`}>
                ${bandSafety.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="rounded-lg border border-brand-border bg-brand-card p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-sans text-sm font-semibold tracking-wider text-white uppercase flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-blue-500 animate-pulse" />
              Machine Learning Cash Flow Forecasters
            </h2>
            <div className="rounded bg-blue-500/10 border border-blue-500/25 px-1.5 py-0.5 font-mono text-[9px] text-blue-400 font-bold uppercase tracking-wider flex items-center gap-1">
              <span>LSTM Models</span>
              {isZoomed && <span className="text-amber-400 font-bold animate-pulse">• SUB-ZOOMED</span>}
            </div>
          </div>
          <p className="text-[11px] text-[#94A3B8] mt-1">
            Drag along the forecast canvas curves to zoom in; use the timeline navigation controls below to pan.
          </p>
        </div>

        {/* View and timeline selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded border border-brand-border bg-brand-header p-0.5 font-sans text-[10px]">
            <button
              onClick={() => setChartType('balance')}
              className={`rounded px-2.5 py-1 text-[10px] transition-all cursor-pointer font-semibold ${
                chartType === 'balance' ? 'bg-brand-border-alt text-blue-400 border border-blue-500/20' : 'text-zinc-400'
              }`}
            >
              Liquidity Variance
            </button>
            <button
              onClick={() => setChartType('flows')}
              className={`rounded px-2.5 py-1 text-[10px] transition-all cursor-pointer font-semibold ${
                chartType === 'flows' ? 'bg-brand-border-alt text-blue-400 border border-blue-500/20' : 'text-zinc-400'
              }`}
            >
              Inflow vs Outflow
            </button>
          </div>

          <div className="flex rounded border border-brand-border bg-brand-header p-0.5 font-sans text-[10px]">
            {[
              { id: '24h', label: '24 Hours' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
            ].map((term) => (
              <button
                key={term.id}
                onClick={() => {
                  setWindowRange(term.id as any);
                  setZoomRange(null);
                }}
                className={`rounded px-2.5 py-1 text-[10px] transition-all cursor-pointer font-semibold ${
                  windowRange === term.id ? 'bg-brand-border-alt text-blue-400 border border-blue-500/20' : 'text-zinc-400'
                }`}
              >
                {term.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main visual charting screen */}
      <div className="mt-5 h-[280px] w-full relative select-none">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'balance' ? (
            <AreaChart 
              data={chartData} 
              margin={{ top: 5, right: 5, left: -25, bottom: 5 }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              <defs>
                <linearGradient id="balanceGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="bandFiller" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#27272a" stopOpacity={0.18}/>
                  <stop offset="95%" stopColor="#27272a" stopOpacity={0.05}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F242D" />
              <XAxis dataKey="timeLabel" stroke="#94A3B8" fontSize={9} fontStyle="italic" />
              <YAxis tickFormatter={formatCurrency} stroke="#94A3B8" fontSize={9} />
              <Tooltip content={<CustomTooltip />} />
              
              {/* Confidence Band Overlay bounds */}
              <Area
                name="lowerBand"
                type="monotone"
                dataKey="lowerBand"
                stroke="transparent"
                fill="url(#bandFiller)"
              />
              <Area
                name="upperBand"
                type="monotone"
                dataKey="upperBand"
                stroke="transparent"
                fill="none"
              />

              {/* Main projected balance line */}
              <Area
                name="projectedBalance"
                type="monotone"
                dataKey="projectedBalance"
                stroke="#3b82f6"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#balanceGlow)"
              />

              {/* Actual historical line overlay */}
              <Line
                name="actualBalance"
                type="monotone"
                dataKey="actualBalance"
                stroke="#a1a1aa"
                strokeDasharray="4 4"
                strokeWidth={2.2}
                dot={{ r: 1 }}
                activeDot={{ r: 3 }}
              />

              {/* Visual click drag zoom visualizer block */}
              {refAreaLeft && refAreaRight && (
                <ReferenceArea x1={refAreaLeft} x2={refAreaRight} {...{ fill: "#3b82f6", fillOpacity: 0.15 } as any} />
              )}
            </AreaChart>
          ) : (
            <LineChart 
              data={chartData} 
              margin={{ top: 5, right: 5, left: -25, bottom: 5 }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1F242D" />
              <XAxis dataKey="timeLabel" stroke="#94A3B8" fontSize={9} fontStyle="italic" />
              <YAxis tickFormatter={formatCurrency} stroke="#94A3B8" fontSize={9} />
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="top" height={36} content={({ payload }) => (
                <div className="flex justify-center gap-6 font-mono text-[10px] text-zinc-400">
                  <span className="flex items-center gap-1.5">
                    <span className="h-1.5 w-6 rounded bg-emerald-400 inline-block" />
                    INFLOW LIQUIDITY RECEIPTS
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-1.5 w-6 rounded bg-rose-500 inline-block" />
                    OUTFLOW SETTLED EXPENDITURE
                  </span>
                </div>
              )} />
              
              <Line
                name="inflow"
                type="monotone"
                dataKey="inflow"
                stroke="#34d399"
                strokeWidth={1.8}
                dot={false}
              />
              <Line
                name="outflow"
                type="monotone"
                dataKey="outflow"
                stroke="#f43f5e"
                strokeWidth={1.8}
                dot={false}
              />

              {refAreaLeft && refAreaRight && (
                <ReferenceArea x1={refAreaLeft} x2={refAreaRight} {...{ fill: "#3b82f6", fillOpacity: 0.15 } as any} />
              )}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Timeline Zoom & Pan Slicer Controls Panel */}
      <div className="flex flex-wrap items-center justify-between mt-3 px-3 py-2 bg-brand-header/20 rounded border border-brand-border text-xs gap-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">VIEW RANGE:</span>
          <span className="text-[10px] text-white font-mono bg-[#0D1117] px-2 py-0.5 rounded border border-brand-border">
            {chartData[0]?.timeLabel || 'START'} — {chartData[chartData.length - 1]?.timeLabel || 'END'} ({chartData.length} nodes)
          </span>
        </div>

        <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
          {/* Timeline Scroll/Panning Slider */}
          {isZoomed && (
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-semibold font-mono">SCROLL HORIZON:</span>
              <input 
                type="range"
                min={0}
                max={totalPoints - chartData.length}
                value={startIdx}
                onChange={(e) => {
                  const start = parseInt(e.target.value);
                  const length = endIdx - startIdx;
                  setZoomRange([start, Math.min(totalPoints - 1, start + length)]);
                }}
                className="h-1 w-24 bg-[#1F242D] hover:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500 transition-all"
              />
            </div>
          )}

          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            {/* Direct button selectors to adjust windows */}
            <button
              onClick={() => {
                const currentLen = endIdx - startIdx + 1;
                if (currentLen > 4) {
                  const mid = Math.floor((startIdx + endIdx) / 2);
                  const span = Math.max(2, Math.floor(currentLen / 4));
                  setZoomRange([Math.max(0, mid - span), Math.min(totalPoints - 1, mid + span)]);
                }
              }}
              disabled={chartData.length <= 4}
              className="px-2 py-1 rounded bg-[#1C212B] hover:bg-[#1F242D] border border-brand-border text-zinc-300 hover:text-white cursor-pointer transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
              title="Zoom In"
            >
              <ZoomIn className="h-3 w-3" />
              <span>Zoom In</span>
            </button>

            <button
              onClick={() => {
                const currentLen = endIdx - startIdx + 1;
                const expand = Math.max(1, Math.floor(currentLen * 0.2));
                setZoomRange([Math.max(0, startIdx - expand), Math.min(totalPoints - 1, endIdx + expand)]);
              }}
              className="px-2 py-1 rounded bg-[#1C212B] hover:bg-[#1F242D] border border-brand-border text-zinc-300 hover:text-white cursor-pointer transition-all flex items-center gap-1"
              title="Zoom Out"
            >
              <ZoomOut className="h-3 w-3" />
              <span>Zoom Out</span>
            </button>

            {isZoomed && (
              <button
                onClick={() => setZoomRange(null)}
                className="px-2 py-1 rounded bg-blue-600/15 hover:bg-blue-600/35 border border-blue-500/20 text-blue-400 font-bold transition-all cursor-pointer flex items-center gap-1"
                title="Reset Slicers"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Zoom</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Accuracy KPI Footer panels */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-brand-border pt-3 sm:grid-cols-3 font-mono text-[10.5px]">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-blue-500" />
          <div className="flex flex-col">
            <span className="text-zinc-500 text-[8.5px] uppercase font-semibold">FORECAST ACCURACY INDEX</span>
            <span className="font-bold text-zinc-200">{accuracyScore.toFixed(1)}% R-Squared Margin</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-400" />
          <div className="flex flex-col">
            <span className="text-zinc-500 text-[8.5px] uppercase font-semibold">PROJECTED CLEARING DEFICITS</span>
            <span className={`font-bold ${activeScenarioId ? 'text-rose-400 font-semibold' : 'text-emerald-400 font-semibold'}`}>
              {activeScenarioId ? 'HIGH VULNERABILITY DETECTED' : '0 LIQUIDITY OVERDRAFTS'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <div className="flex flex-col">
            <span className="text-zinc-500 text-[8.5px] uppercase font-semibold">SENSITIVITY CLASSIFIER</span>
            <span className="font-bold text-zinc-200">
              {activeScenarioId ? 'SYSTEMIC ANOMALY MODE' : 'STANDARD REGIME'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
