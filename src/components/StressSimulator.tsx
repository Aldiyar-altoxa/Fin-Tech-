/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import { SimulationScenario } from '../types';
import { Flame, ShieldAlert, Zap, RotateCcw, HelpCircle } from 'lucide-react';

interface StressSimulatorProps {
  scenarios: SimulationScenario[];
  activeScenarioId: string | null;
  onTriggerScenario: (id: string | null) => Promise<void>;
}

export function StressSimulator({ scenarios, activeScenarioId, onTriggerScenario }: StressSimulatorProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeScenarioObj = scenarios.find(s => s.id === activeScenarioId);

  const handleToggle = async (id: string) => {
    setBusyId(id);
    try {
      if (activeScenarioId === id) {
        // Deactivate
        await onTriggerScenario(null);
      } else {
        // Activate
        await onTriggerScenario(id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleResetAll = async () => {
    setBusyId('reset');
    try {
      await onTriggerScenario(null);
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-lg border border-brand-border bg-brand-card p-4 relative overflow-hidden">
      {/* Background threat contour lines */}
      {activeScenarioId && (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(239,68,68,0.025),transparent)] pointer-events-none" />
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between relative z-1">
        <div>
          <h2 className="font-sans text-sm font-semibold tracking-wider text-rose-400 uppercase flex items-center gap-1.5">
            <Flame className={`h-4 w-4 ${activeScenarioId ? 'animate-bounce text-rose-500' : 'text-zinc-500'}`} />
            Systemic Stress Testing Simulator
          </h2>
          <p className="text-[11px] text-[#94A3B8] mt-1">
            Simulate extreme geopolitical, structural, or payment rail volatility scenarios to test reserve buffer resilience.
          </p>
        </div>
        
        {activeScenarioId && (
          <button
            disabled={busyId !== null}
            onClick={handleResetAll}
            className="flex items-center justify-center gap-1 rounded border border-rose-900 bg-rose-950/40 hover:bg-rose-900/60 transition-all font-mono text-[10px] text-rose-300 px-2.5 py-1 cursor-pointer disabled:opacity-50 font-bold uppercase"
          >
            {busyId === 'reset' ? (
              <span className="h-3 w-3 animate-spin rounded-full border border-rose-300 border-t-transparent" />
            ) : (
              <RotateCcw className="h-3.5 w-3.5 animate-spin-slow" />
            )}
            <span>TERMINATE ACTIVE SIMULATION</span>
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3 relative z-1">
        {scenarios.map((sc, index) => {
          const isActive = sc.id === activeScenarioId;
          const isBusy = busyId === sc.id;
          
          return (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              key={sc.id}
              onClick={() => !isBusy && handleToggle(sc.id)}
              className={`rounded-lg border p-3.5 cursor-pointer transition-all flex flex-col justify-between ${
                isActive
                  ? 'border-rose-900 bg-rose-500/[0.08] shadow-[0_0_15px_rgba(239,68,68,0.05)]'
                  : 'border-brand-border bg-brand-header/40 hover:border-brand-border-alt hover:bg-brand-header/70'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-1">
                  <span className={`font-sans text-xs font-bold ${isActive ? 'text-rose-400' : 'text-zinc-200'}`}>
                    {sc.name}
                  </span>
                  <div className={`rounded p-1 border ${isActive ? 'bg-rose-950/50 border-rose-800' : 'bg-brand-header border-brand-border'}`}>
                    <Zap className={`h-3.5 w-3.5 ${isActive ? 'text-rose-400 fill-rose-500/10' : 'text-zinc-500'}`} />
                  </div>
                </div>
                
                <p className="text-[10.5px] text-zinc-400 mt-2 leading-relaxed font-sans">
                  {sc.description}
                </p>
              </div>

              <div className="mt-3.5 pt-3.5 border-t border-dashed border-brand-border flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[8.5px] font-mono text-zinc-500 uppercase">RISK LEVEL MULTIPLIER</span>
                  <span className={`font-mono text-[11px] font-bold ${isActive ? 'text-rose-400' : 'text-zinc-400'}`}>
                    {sc.riskFactor}x Damage Index
                  </span>
                </div>

                <div className={`rounded px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider font-semibold ${
                  isActive 
                    ? 'bg-rose-950 text-rose-400 border border-rose-800/40 animate-pulse'
                    : 'bg-[#1C212B] text-zinc-400 border border-brand-border'
                }`}>
                  {isActive ? 'Active Deficit' : 'Initiate Stress'}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Dynamic propagation metrics summary */}
      {activeScenarioObj && (
        <div className="mt-4 rounded border border-rose-900/40 bg-rose-950/15 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 font-mono text-xs text-rose-300 relative z-1">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-4.5 w-4.5 mt-0.5 shrink-0 animate-pulse" />
            <div>
              <span className="font-bold text-zinc-200">System Liquidity Stress Propagation Analysis:</span>
              <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                Stalled channels: <b className="text-zinc-200">{activeScenarioObj.affectedCorridors.join(', ')}</b>.
                Predictive engines are actively modeling a capital decay loop. Outbound obligations exceed clearing inflows.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 underline text-[10px] hover:text-rose-100 cursor-pointer shrink-0">
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Review contagion models</span>
          </div>
        </div>
      )}
    </div>
  );
}
