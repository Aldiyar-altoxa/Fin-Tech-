/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence } from 'motion/react';
import { RiskAlert } from '../types';
import { ShieldCheck, AlertTriangle, Info, Clock, CheckCircle } from 'lucide-react';

interface AlertEngineProps {
  alerts: RiskAlert[];
}

export function AlertEngine({ alerts }: AlertEngineProps) {
  const activeAlerts = alerts.filter(a => !a.solved);
  const solvedAlerts = alerts.filter(a => a.solved);

  const getSeverityColors = (severity: string) => {
    switch (severity) {
      case 'critical':
        return {
          bg: 'bg-rose-500/5',
          border: 'border-rose-900/60 hover:border-rose-700/80',
          text: 'text-rose-400',
          badge: 'bg-rose-950 text-rose-400 border-rose-800/40',
          indicator: 'bg-rose-500',
        };
      case 'warning':
        return {
          bg: 'bg-amber-500/5',
          border: 'border-amber-900/60 hover:border-amber-700/80',
          text: 'text-amber-400',
          badge: 'bg-amber-950 text-amber-400 border-amber-800/40',
          indicator: 'bg-amber-500',
        };
      case 'info':
        return {
          bg: 'bg-cyan-500/5',
          border: 'border-cyan-900/60 hover:border-cyan-700/80',
          text: 'text-cyan-400',
          badge: 'bg-cyan-950 text-cyan-400 border-cyan-800/40',
          indicator: 'bg-cyan-500',
        };
      default:
        return {
          bg: 'bg-zinc-800/10',
          border: 'border-zinc-800 hover:border-zinc-700',
          text: 'text-zinc-400',
          badge: 'bg-zinc-900 text-zinc-400 border-zinc-800',
          indicator: 'bg-zinc-500',
        };
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <AlertTriangle className="h-4 w-4 animate-bounce text-rose-400" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-amber-400" />;
      default:
        return <Info className="h-4 w-4 text-cyan-400" />;
    }
  };

  return (
    <div className="rounded-lg border border-brand-border bg-brand-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-sans text-sm font-semibold tracking-wider text-white uppercase">
            AI Operational Risk Feed
          </h2>
          <p className="text-[11px] text-[#94A3B8] mt-1">Autonomous threat modeling and liquidity deficit monitoring.</p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-brand-header px-2.5 py-0.5 border border-brand-border">
          <span className="relative flex h-2 w-2">
            <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${activeAlerts.length > 0 ? 'animate-ping bg-rose-400' : 'bg-emerald-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${activeAlerts.length > 0 ? 'bg-rose-500' : 'bg-emerald-500'}`}></span>
          </span>
          <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-400 font-semibold">
            {activeAlerts.length} Threats Active
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {/* Active Alerts */}
        <AnimatePresence mode="popLayout">
          {activeAlerts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center rounded border border-dashed border-emerald-950/40 bg-emerald-950/5 p-6 text-center"
            >
              <ShieldCheck className="h-6 w-6 text-emerald-400 animate-pulse mb-2" />
              <p className="text-[11px] font-mono text-emerald-300 uppercase tracking-wider">ALL BANKING CORRIDORS STABLE</p>
              <p className="text-[10px] text-zinc-500 mt-1">AI predictive model reports 0% deficit propagation risks.</p>
            </motion.div>
          ) : (
            activeAlerts.map((al) => {
              const styles = getSeverityColors(al.severity);
              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -15 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                  key={al.id}
                  className={`relative rounded-lg border ${styles.border} ${styles.bg} p-3.5 transition-all shadow-sm`}
                >
                  {/* Subtle top left glowing line */}
                  <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-lg ${styles.indicator}`} />

                  <div className="flex items-start justify-between gap-3 pl-1.5">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 rounded bg-brand-header p-1 border border-brand-border">
                        {getSeverityIcon(al.severity)}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-sans text-xs font-bold text-white mb-0.5">{al.title}</span>
                          <span className={`rounded border px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider ${styles.badge}`}>
                            {al.severity}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-300 mt-1 leading-relaxed">{al.description}</p>
                      </div>
                    </div>
                  </div>

                  {/* Operational indicators bar */}
                  <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-brand-border pt-3 pl-1.5 sm:grid-cols-4">
                    <div className="flex flex-col">
                      <span className="text-[9px] font-mono text-zinc-500 uppercase">PROBABILITY</span>
                      <span className={`font-mono text-xs font-semibold ${styles.text}`}>{al.probability}%</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[9px] font-mono text-zinc-500 uppercase">EST. RISK VALUE</span>
                      <span className="font-mono text-xs font-semibold text-zinc-200">${al.estimatedImpact.toLocaleString()}</span>
                    </div>
                    <div className="flex flex-col col-span-2">
                      <span className="text-[9px] font-mono text-zinc-500 uppercase">RECOMMENDED INTERVENTION</span>
                      <span className="text-[10px] text-zinc-350 font-medium truncate mt-0.5">{al.recommendedAction}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>

        {/* Historic Resolved Alerts (Brief summary of resolved issues) */}
        {solvedAlerts.length > 0 && (
          <div className="border-t border-brand-border pt-3 mt-4">
            <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest block mb-2">RESOLVED MITIGATIONS (CURRENT SESSION)</span>
            <div className="space-y-1.5 max-h-[110px] overflow-y-auto">
              {solvedAlerts.map(al => (
                <div key={al.id} className="flex items-center justify-between rounded bg-brand-header/40 border border-brand-border px-2.5 py-1 text-[10px]">
                  <div className="flex items-center gap-2 text-zinc-400">
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="font-sans font-medium truncate max-w-[200px]">{al.title}</span>
                  </div>
                  <span className="font-mono text-emerald-400/80 bg-emerald-950/20 px-1 py-0.5 rounded text-[8px] uppercase border border-emerald-950/30">
                    Defused
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2 text-[10px] text-zinc-500 border-t border-brand-border pt-3 font-mono">
        <Clock className="h-3 w-3 text-zinc-500" />
        <span>Next ML threat matrix sweep scheduled in 45 seconds.</span>
      </div>
    </div>
  );
}
