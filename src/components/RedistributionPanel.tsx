/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RedistributionSuggestion, TreasuryAccount } from '../types';
import { ArrowLeftRight, Check, X, ShieldAlert, BadgeInfo, TrendingUp, Cpu, Sliders, ToggleLeft, ToggleRight, Play, Terminal } from 'lucide-react';

interface RedistributionPanelProps {
  suggestions: RedistributionSuggestion[];
  accounts: TreasuryAccount[];
  onApprove: (id: string) => Promise<void>;
  onReject: (id: string) => Promise<void>;
}

export function RedistributionPanel({ suggestions, accounts, onApprove, onReject }: RedistributionPanelProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Autonomous mode state machines
  const [autoConfig, setAutoConfig] = useState({
    enabled: false,
    minHealth: 85,
    maxCost: 2500,
    maxTime: 2.0
  });
  const [autonomousLogs, setAutonomousLogs] = useState<string[]>([]);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const pendingProposals = suggestions.filter(s => s.status === 'pending');
  const processedProposals = suggestions.filter(s => s.status !== 'pending');

  const getAccountLabel = (id: string) => {
    const acc = accounts.find(a => a.id === id);
    if (!acc) return 'Unknown custody';
    return `${acc.bankName} (${acc.currency} ${acc.type})`;
  };

  const handleApproveAction = async (id: string) => {
    setLoadingId(id);
    setErrorText(null);
    try {
      await onApprove(id);
    } catch (err: any) {
      setErrorText(err.message || 'Operation failed. Ledger transaction halted.');
    } finally {
      setLoadingId(null);
    }
  };

  const handleRejectAction = async (id: string) => {
    setLoadingId(id);
    setErrorText(null);
    try {
      await onReject(id);
    } catch (err: any) {
      setErrorText(err.message || 'Halt request failed.');
    } finally {
      setLoadingId(null);
    }
  };

  // Auto-execution loop handler
  useEffect(() => {
    if (!autoConfig.enabled) return;

    // Core log initiator
    const timeNow = new Date().toLocaleTimeString('en-US', { hour12: false });
    if (autonomousLogs.length === 0) {
      setAutonomousLogs([`[${timeNow}] AI CORE: Grid audit initialized. Scanning custody accounts...`]);
    }

    if (pendingProposals.length === 0) {
      return;
    }

    const s = pendingProposals[0];
    
    // Evaluate thresholds
    const passHealth = s.riskScoreAfter >= autoConfig.minHealth;
    const passCost = s.transferCost <= autoConfig.maxCost;
    const passTime = s.settlementTimeHours <= autoConfig.maxTime;

    const shortId = s.id.split('-')[1] || s.id;
    const logTag = `SWAP #${shortId}`;

    if (passHealth && passCost && passTime) {
      const executeAutoSwap = async () => {
        // Log diagnostic evaluation
        const evalLog = `[${timeNow}] EVAL: ${logTag} bounds qualified. Target Health (${s.riskScoreAfter}% >= ${autoConfig.minHealth}%), Transfer Cost ($${s.transferCost} <= $${autoConfig.maxCost}).`;
        const actionLog = `[${timeNow}] AI EXECUTING: Autonomously approved rebalancing ledger operation for ${s.amount.toLocaleString()} ${s.currency}.`;
        
        setAutonomousLogs(prev => [...prev, evalLog, actionLog]);
        
        try {
          await onApprove(s.id);
        } catch (err: any) {
          setAutonomousLogs(prev => [...prev, `[${timeNow}] ERROR: ${logTag} execution halted: ${err.message}`]);
        }
      };

      const delayTimer = setTimeout(executeAutoSwap, 1600);
      return () => clearTimeout(delayTimer);
    } else {
      // Log failure/bypass triggers
      const failReason = !passHealth 
        ? `Health ${s.riskScoreAfter}% below compliance minimum of ${autoConfig.minHealth}%` 
        : !passCost 
        ? `Cost $${s.transferCost} exceeds limit of $${autoConfig.maxCost}` 
        : `Clearing time ${s.settlementTimeHours}h exceeds maximum allowed of ${autoConfig.maxTime}h`;

      const bypassLog = `[${timeNow}] BYPASSED: ${logTag} was flagged. Cause: ${failReason}. Manually clear or adjust Autonomous threshold sliders.`;
      
      // Prevent rapid duplicate logs of the exact same error state
      const isAlreadyLogged = autonomousLogs.some(log => log.includes(bypassLog));
      if (!isAlreadyLogged) {
        setAutonomousLogs(prev => [...prev, bypassLog].slice(-15));
      }
    }
  }, [autoConfig.enabled, pendingProposals, autoConfig.minHealth, autoConfig.maxCost, autoConfig.maxTime]);

  // Keep logs scrolled to the bottom
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [autonomousLogs]);

  return (
    <div className="rounded-lg border border-brand-border bg-brand-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-sans text-sm font-semibold tracking-wider text-white uppercase flex items-center gap-1.5">
            <ArrowLeftRight className="h-4 w-4 text-blue-500" />
            AI Liquidity Redistribution
          </h2>
          <p className="text-[11px] text-[#94A3B8] mt-1">
            Machine-vetted optimal inter-account rebalancings to mitigate currency shortages.
          </p>
        </div>
        <span className="rounded bg-blue-500/10 px-20 py-0.5 text-[9px] font-mono text-blue-400 border border-blue-500/25 font-bold uppercase tracking-wider">
          PROACTIVE
        </span>
      </div>

      {/* Autonomous Core Controller widgets */}
      <div className="mt-3.5 p-3.5 rounded-lg border border-brand-border bg-[#0B0D13]/85">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className={`h-4 w-4 ${autoConfig.enabled ? 'text-blue-400 animate-pulse' : 'text-zinc-500'}`} />
            <div>
              <span className="font-sans text-xs font-bold text-white uppercase tracking-wider block">Autonomous Treasury Mode</span>
              <span className="text-[10px] text-[#94A3B8]">AI automatically executes rebalancings falling inside risk covenants</span>
            </div>
          </div>

          <button
            onClick={() => {
              const prev = autoConfig.enabled;
              setAutoConfig(c => ({ ...c, enabled: !prev }));
              const time = new Date().toLocaleTimeString('en-US', { hour12: false });
              setAutonomousLogs(logs => [...logs, `[${time}] SYSTEM: Autonomous Core turned ${!prev ? 'ONLINE' : 'OFFLINE'}`]);
            }}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${autoConfig.enabled ? 'bg-blue-600' : 'bg-slate-800'}`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${autoConfig.enabled ? 'translate-x-4' : 'translate-x-0'}`}
            />
          </button>
        </div>

        {autoConfig.enabled && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3.5 pt-3 border-t border-brand-border grid grid-cols-1 gap-4.5 sm:grid-cols-3"
          >
            <div className="flex flex-col gap-1.5 font-mono text-[9px]">
              <div className="flex items-center justify-between text-zinc-400 uppercase font-semibold">
                <span>Min Proj. Health:</span>
                <span className="text-blue-400 font-bold">{autoConfig.minHealth}%</span>
              </div>
              <input 
                type="range"
                min={75}
                max={95}
                value={autoConfig.minHealth}
                onChange={(e) => setAutoConfig(c => ({ ...c, minHealth: parseInt(e.target.value) }))}
                className="h-1 w-full bg-[#1C212B] rounded appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            <div className="flex flex-col gap-1.5 font-mono text-[9px]">
              <div className="flex items-center justify-between text-zinc-400 uppercase font-semibold">
                <span>Max Cost Bound:</span>
                <span className="text-blue-400 font-bold">${autoConfig.maxCost}</span>
              </div>
              <input 
                type="range"
                min={1000}
                max={5000}
                step={250}
                value={autoConfig.maxCost}
                onChange={(e) => setAutoConfig(c => ({ ...c, maxCost: parseInt(e.target.value) }))}
                className="h-1 w-full bg-[#1C212B] rounded appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            <div className="flex flex-col gap-1.5 font-mono text-[9px]">
              <div className="flex items-center justify-between text-zinc-400 uppercase font-semibold">
                <span>Max Clearing Delay:</span>
                <span className="text-blue-400 font-bold">{autoConfig.maxTime} Hrs</span>
              </div>
              <input 
                type="range"
                min={1.0}
                max={4.0}
                step={0.5}
                value={autoConfig.maxTime}
                onChange={(e) => setAutoConfig(c => ({ ...c, maxTime: parseFloat(e.target.value) }))}
                className="h-1 w-full bg-[#1C212B] rounded appearance-none cursor-pointer accent-blue-500"
              />
            </div>
          </motion.div>
        )}

        {/* Tactical trace logs panel */}
        {autoConfig.enabled && (
          <div className="mt-3.5 rounded border border-[#1C212B] bg-[#05070A] p-2.5 font-mono text-[9px] text-zinc-400">
            <div className="flex items-center gap-1.5 border-b border-[#1C212B] pb-1.5 mb-1.5">
              <Terminal className="h-3.5 w-3.5 text-blue-500 animate-pulse" />
              <span className="text-zinc-500 uppercase tracking-widest font-semibold flex-1">Trace Audit stream</span>
              <button 
                onClick={() => setAutonomousLogs([])}
                className="text-zinc-600 hover:text-zinc-200 transition-colors cursor-pointer text-[8px] uppercase font-bold"
              >
                Clear terminal
              </button>
            </div>
            <div className="max-h-[64px] overflow-y-auto space-y-1 select-text scrollbar-thin">
              {autonomousLogs.map((log, i) => (
                <div key={i} className={`leading-relaxed ${log.includes('EXCUTING') ? 'text-blue-400 font-bold' : log.includes('ERROR') ? 'text-rose-400' : log.includes('BYPASSED') ? 'text-[#94A3B8]/90' : 'text-zinc-300'}`}>
                  {log}
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
          </div>
        )}
      </div>

      {errorText && (
        <div className="mt-3 rounded border border-rose-900 bg-rose-950/20 px-3 py-2 flex items-start gap-2 text-[11px] text-rose-400">
          <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{errorText}</span>
        </div>
      )}

      <div className="mt-4 space-y-3">
        <AnimatePresence mode="popLayout">
          {pendingProposals.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center rounded border border-dashed border-brand-border-alt p-8 text-center bg-brand-header/20"
            >
              <Check className="h-6 w-6 text-emerald-400 mb-2 animate-bounce" />
              <p className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">ALL REDISTRIBUTION ALGORITHMS RESOLVED</p>
              <p className="text-[10px] text-zinc-500 mt-1">The system has optimized multi-bank liquidity spreads across active currencies.</p>
            </motion.div>
          ) : (
            pendingProposals.map((prop, idx) => (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.98, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: -10 }}
                transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                key={prop.id}
                className="rounded-lg border border-brand-border bg-brand-header/45 p-3.5 hover:border-brand-border-alt hover:bg-brand-header/70 transition-all"
              >
                {/* Header route maps */}
                <div className="flex flex-col gap-2.5 border-b border-brand-border pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-brand-header text-zinc-400 font-mono text-[9px] px-1.5 py-0.5 border border-brand-border">
                      SWAP #{prop.id.split('-')[1] || prop.id}
                    </span>
                    <span className="rounded bg-[#1C212B] text-white font-bold font-mono text-xs px-2 py-0.5 border border-brand-border-alt">
                      {prop.amount.toLocaleString()} {prop.currency}
                    </span>
                  </div>
                  
                  {/* Performance Indicators */}
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 font-mono text-[10px] text-emerald-400">
                      <TrendingUp className="h-3 w-3" />
                      <span>{prop.riskScoreAfter}% Health</span>
                    </div>
                  </div>
                </div>

                {/* Routing Details */}
                <div className="grid grid-cols-1 gap-3 py-3 font-mono text-xs sm:grid-cols-2">
                  <div className="rounded bg-brand-header/80 p-2 border border-brand-border">
                    <div className="text-[9px] text-zinc-500 uppercase font-semibold">SOURCE ACCOUNT</div>
                    <div className="text-zinc-200 mt-0.5 truncate">{getAccountLabel(prop.sourceAccountId)}</div>
                  </div>
                  <div className="rounded bg-brand-header/80 p-2 border border-brand-border">
                    <div className="text-[9px] text-zinc-500 uppercase font-semibold">DESTINATION ACCOUNT (TARGET)</div>
                    <div className="text-zinc-250 mt-0.5 truncate">{getAccountLabel(prop.targetAccountId)}</div>
                  </div>
                </div>

                {/* Explanation logic box */}
                <div className="rounded border border-brand-border bg-brand-header/30 px-3 py-2.5 flex gap-2 text-[11px] leading-relaxed text-zinc-350">
                  <BadgeInfo className="h-4 w-4 text-blue-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold text-white">AI Rationale:</span> {prop.rationale}
                  </div>
                </div>

                {/* FX Quote Indicators */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[10px] text-zinc-500 mt-3 pt-3 border-t border-brand-border">
                  <span>RATE: <b className="text-zinc-300">{prop.currency === 'USD' ? '1.0' : `1 ${prop.currency} = $${prop.FXRate}`}</b></span>
                  <span>TIME: <b className="text-zinc-300">~{prop.settlementTimeHours} hrs</b></span>
                  <span>COST: <b className="text-zinc-300">${prop.transferCost} USD</b></span>
                </div>

                {/* Interventions triggers */}
                <div className="mt-4 flex items-center justify-end gap-2">
                  <button
                    disabled={loadingId !== null}
                    onClick={() => handleRejectAction(prop.id)}
                    className="flex items-center justify-center gap-1 px-3 py-1.5 font-mono text-11px text-zinc-400 hover:text-rose-400 hover:bg-rose-950/20 hover:border-rose-950 rounded border border-brand-border-alt transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Dismiss</span>
                  </button>

                  <button
                    disabled={loadingId !== null}
                    onClick={() => handleApproveAction(prop.id)}
                    className="flex items-center justify-center gap-1.5 px-4.5 py-1.5 font-sans font-bold text-[10px] uppercase bg-emerald-600 hover:bg-emerald-700 text-white rounded transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {loadingId === prop.id ? (
                      <span className="flex h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    <span>Execute SWAP</span>
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>

        {/* Historic logs of action conversions */}
        {processedProposals.length > 0 && (
          <div className="border-t border-brand-border pt-3 mt-4">
            <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest block mb-2">PROCEEDING LEDGER OPERATIONS</span>
            <div className="space-y-1.5 max-h-[120px] overflow-y-auto">
              {processedProposals.map(prop => {
                const isAuto = autonomousLogs.some(log => log.includes(prop.id.split('-')[1] || prop.id) && log.includes('EXECUTING'));
                return (
                  <div key={prop.id} className="flex items-center justify-between rounded bg-brand-header/40 border border-brand-border px-3 py-1.5 text-[10px] font-mono">
                    <div className="flex items-center gap-2">
                      <span className={`h-1.5 w-1.5 rounded-full ${prop.status === 'approved' ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                      <span className="text-zinc-300 text-[11px] font-bold">{prop.amount.toLocaleString()} {prop.currency}</span>
                      <span className="text-zinc-600">→</span>
                      <span className="text-zinc-400 truncate max-w-[130px]">{getAccountLabel(prop.targetAccountId)}</span>
                      {prop.status === 'approved' && isAuto && (
                        <span className="rounded bg-blue-500/10 px-1.5 py-0.5 border border-blue-500/25 text-[8px] font-bold text-blue-400 uppercase tracking-wider">🤖 AUTO</span>
                      )}
                    </div>
                    <span className={`text-[9px] uppercase tracking-wider font-semibold ${prop.status === 'approved' ? 'text-emerald-400' : 'text-zinc-500'}`}>
                      {prop.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
