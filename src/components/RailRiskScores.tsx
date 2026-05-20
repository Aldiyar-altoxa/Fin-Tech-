/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { PaymentRailStatus } from '../types';
import { ShieldCheck, AlertCircle, TrendingDown, TrendingUp, Minus } from 'lucide-react';

interface RailRiskScoresProps {
  rails: PaymentRailStatus[];
}

export function RailRiskScores({ rails }: RailRiskScoresProps) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'operational':
        return 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60';
      case 'congested':
        return 'bg-amber-950/40 text-amber-400 border-amber-900/60';
      case 'degraded':
        return 'bg-amber-950/80 text-amber-500 border-amber-800';
      case 'disrupted':
        return 'bg-rose-950/80 text-rose-400 border-rose-900 animate-pulse';
      default:
        return 'bg-zinc-900 text-zinc-400 border-zinc-800';
    }
  };

  const getReliabilityTextColor = (score: number) => {
    if (score >= 95) return 'text-emerald-400';
    if (score >= 80) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving':
        return <TrendingUp className="h-3 w-3 text-emerald-400" />;
      case 'worsening':
        return <TrendingDown className="h-3 w-3 text-rose-400" />;
      default:
        return <Minus className="h-3 w-3 text-zinc-500" />;
    }
  };

  return (
    <div className="rounded-lg border border-brand-border bg-brand-card p-4">
      <div>
        <h2 className="font-sans text-sm font-semibold tracking-wider text-white uppercase flex items-center gap-1.5">
          Rail Performance & Security Scores
        </h2>
        <p className="text-[11px] text-[#94A3B8] mt-1">
          Settlement corridor latency, packet loss, and transfer clearing transit health.
        </p>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead>
            <tr className="border-b border-brand-border text-[10px] text-zinc-500 uppercase tracking-wider pb-2">
              <th className="font-semibold pb-2 font-sans text-[#E0E2E7]">Payment Rail / Gateway</th>
              <th className="font-semibold pb-2 text-right text-[#E0E2E7]">Throughput Health</th>
              <th className="font-semibold pb-2 text-right text-[#E0E2E7]">Avg Delay</th>
              <th className="font-semibold pb-2 text-right text-[#E0E2E7]">System Trend</th>
              <th className="font-semibold pb-2 text-right text-[#E0E2E7]">Network Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border/60">
            {rails.map((rl, index) => (
              <motion.tr
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                key={rl.id}
                className="hover:bg-brand-header/25 transition-all"
              >
                <td className="py-2.5">
                  <div className="font-bold text-white font-sans">{rl.name}</div>
                  <div className="text-[9px] text-[#94A3B8] mt-0.5">{rl.type}</div>
                </td>
                
                <td className="py-2.5 text-right font-semibold">
                  <div className="flex items-center justify-end gap-1.5">
                    <span className={getReliabilityTextColor(rl.reliabilityScore)}>{rl.reliabilityScore.toFixed(1)}%</span>
                    
                    {/* Visual bar slider */}
                    <div className="hidden h-1.5 w-12 rounded bg-[#0D1117] overflow-hidden sm:block border border-brand-border">
                      <div
                        className={`h-full rounded ${
                          rl.reliabilityScore >= 95 
                            ? 'bg-emerald-500' 
                            : rl.reliabilityScore >= 80 
                            ? 'bg-amber-500' 
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.max(10, rl.reliabilityScore)}%` }}
                      />
                    </div>
                  </div>
                </td>

                <td className="py-2.5 text-right font-medium text-zinc-300">
                  {rl.avgDelayHours < 1 ? `${Math.round(rl.avgDelayHours * 60)} mins` : `${rl.avgDelayHours.toFixed(1)} hrs`}
                </td>

                <td className="py-2.5 text-right">
                  <div className="flex items-center justify-end gap-1 text-[10.5px]">
                    {getTrendIcon(rl.riskTrend)}
                    <span className="capitalize text-zinc-400 text-[10px]">{rl.riskTrend}</span>
                  </div>
                </td>

                <td className="py-2.5 text-right">
                  <div className="flex justify-end">
                    <span className={`rounded border px-1.5 py-0.5 text-[9px] uppercase tracking-wider font-semibold ${getStatusBadge(rl.status)}`}>
                      {rl.status}
                    </span>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 rounded bg-brand-header/40 border border-brand-border p-2.5 flex items-start gap-2 text-[10px] text-zinc-400">
        <ShieldCheck className="h-3.5 w-3.5 text-blue-400 mt-0.5 shrink-0" />
        <span>
          Risk models utilize transaction timing delays and gateway outages to flag routing deviations in real-time.
        </span>
      </div>
    </div>
  );
}
