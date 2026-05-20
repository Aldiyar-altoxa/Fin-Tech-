/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { TreasuryState, ChatMessage } from './types';
import { MetricCard } from './components/MetricCard';
import { AccountList } from './components/AccountList';
import { AlertEngine } from './components/AlertEngine';
import { RedistributionPanel } from './components/RedistributionPanel';
import { StressSimulator } from './components/StressSimulator';
import { RailRiskScores } from './components/RailRiskScores';
import { ForecastChart } from './components/ForecastChart';
import { CopilotChat } from './components/CopilotChat';
import { TreasuryReportGenerator } from './components/TreasuryReportGenerator';
import { SettlementMap } from './components/SettlementMap';
import { Landmark, RefreshCw, Terminal, Activity, HelpCircle, HardDriveDownload } from 'lucide-react';

export default function App() {
  const [state, setState] = useState<TreasuryState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [utcTime, setUtcTime] = useState('2026-05-20 15:37:33Z');

  // Load UTC simulated clock in the header
  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      const utcStr = d.toISOString().replace('T', ' ').substring(0, 19) + 'Z';
      setUtcTime(utcStr);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const loadTreasuryData = useCallback(async (showIndicator = true) => {
    if (showIndicator) setIsRefreshing(true);
    try {
      const res = await fetch('/api/treasury');
      if (!res.ok) {
        throw new Error(`Treasury API responded with status ${res.status}`);
      }
      const data = await res.json();
      setState(data);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'System error loading currency records.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Fetch initial state on mount once
  useEffect(() => {
    loadTreasuryData(false);
  }, [loadTreasuryData]);

  const handleTriggerScenario = async (scenarioId: string | null) => {
    try {
      const res = await fetch('/api/treasury/trigger-scenario', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ scenarioId }),
      });
      if (!res.ok) {
        throw new Error(`Failed to activate scenario: status ${res.status}`);
      }
      const data = await res.json();
      setState(data);
    } catch (err: any) {
      alert(`Simulation Err: ${err.message}`);
    }
  };

  const handleApproveSuggestion = async (suggestionId: string) => {
    const res = await fetch('/api/treasury/approve-suggestion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ suggestionId }),
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error || 'Ledger transaction failed.');
    }
    const data = await res.json();
    setState(data);
  };

  const handleRejectSuggestion = async (suggestionId: string) => {
    const res = await fetch('/api/treasury/reject-suggestion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ suggestionId }),
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error || 'Command failed.');
    }
    const data = await res.json();
    setState(data);
  };

  const handleSendMessageToCopilot = async (message: string, history: ChatMessage[]): Promise<string> => {
    const res = await fetch('/api/copilot/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message, history }),
    });
    if (!res.ok) {
      throw new Error(`Copilot pipeline failed with status ${res.status}`);
    }
    const data = await res.json();
    return data.reply;
  };

  const handlePrintAuditReport = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#090B0F] font-sans text-zinc-400">
        <Activity className="h-10 w-10 text-blue-500 animate-spin mb-4" />
        <p className="text-xs uppercase tracking-widest text-blue-400 font-bold animate-pulse">Initializing LiquidityMind AI OS...</p>
        <span className="text-[10px] text-zinc-500 font-mono mt-1">Bootstrapping G10 TimeSeries forecasting weights...</span>
      </div>
    );
  }

  if (error || !state) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#090B0F] font-mono text-zinc-400 p-6">
        <Terminal className="h-8 w-8 text-rose-500 mb-4" />
        <h1 className="text-xs uppercase tracking-widest text-rose-400 font-bold">Ledger Synchronization Interrupted</h1>
        <p className="text-[11px] text-zinc-500 mt-2 max-w-md text-center">{error || 'Unable to instantiate system ledger database.'}</p>
        <button
          onClick={() => loadTreasuryData(true)}
          className="mt-4 flex items-center gap-1 rounded bg-brand-[#151921] px-3 py-1.5 border border-brand-border text-xs text-zinc-350 hover:text-blue-400 cursor-pointer transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry Sync Connection</span>
        </button>
      </div>
    );
  }

  const { totalLiquidityUSD, idleCapitalUSD, reserveRatio, averageRiskScore, riskPercentage } = state.statistics;

  return (
    <div className="min-h-screen bg-[#090B0F] text-[#E0E2E7] antialiased font-sans pb-12 selection:bg-blue-500/20 selection:text-blue-300">
      
      {/* Bloomberg Status Navigation Bar */}
      <header className="border-b border-brand-border bg-[#0D1117]/95 backdrop-blur-md sticky top-0 z-50 px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-7xl flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded bg-[#151921] border border-brand-border-alt p-1.5 shadow-[0_0_15px_rgba(37,99,235,0.15)]">
              <Landmark className="h-5 w-5 text-blue-500 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-sans text-base font-bold tracking-tight text-white animate-fade-in">LiquidityMind AI</h1>
                <span className="rounded bg-[#0D1117] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-zinc-400 border border-brand-border font-bold">
                  TREASURY TERMINAL v3.2
                </span>
              </div>
              <p className="hidden text-[10.5px] text-[#94A3B8] sm:block mt-0.5">Predictive Liquidity Risk & Automated Capital Redistribution Engine</p>
            </div>
          </div>

          {/* Time & Reload Systems */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
            <div className="hidden border-r border-[#1F242D] pr-4 py-1 flex-col items-end md:flex">
              <span className="text-[#94A3B8] text-[9px] uppercase tracking-wider font-semibold">SYSTEM COORDINATION TIMER (UTC)</span>
              <span className="text-zinc-200 text-[10.5px] font-bold">{utcTime}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrintAuditReport}
                className="flex items-center gap-1.5 rounded border border-[#2C3440] bg-[#151921] hover:bg-[#1F242D] hover:border-slate-600 text-zinc-400 hover:text-white transition-all px-2.5 py-1.5 cursor-pointer text-[11px] font-semibold font-sans"
              >
                <HardDriveDownload className="h-3.5 w-3.5" />
                <span>Export Audit</span>
              </button>

              <button
                disabled={isRefreshing}
                onClick={() => loadTreasuryData(true)}
                className="flex items-center gap-1.5 rounded border border-[#2C3440] bg-[#151921] hover:bg-[#1F242D] hover:border-slate-600 text-zinc-400 hover:text-blue-400 transition-all px-3 py-1.5 cursor-pointer text-[11px] font-semibold font-sans"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-blue-500' : 'text-blue-500/80'}`} />
                <span>{isRefreshing ? 'Syncing...' : 'REFETCH LEDGER'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Grid Deck */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 mt-6 space-y-6">
        
        {/* Row 1: Floating Metric Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <MetricCard
            title="PORTFOLIO LIQUIDITY"
            value={`$${(totalLiquidityUSD / 1000000).toFixed(2)}M`}
            subtext="Consolidated USD treasury state"
            type="money"
            change="1.2%"
            isPositive={true}
          />
          <MetricCard
            title="SYSTEMIC RISK RATE"
            value={`${riskPercentage.toFixed(1)}%`}
            subtext="Probable shortage threshold"
            type="risk"
            change={state.activeScenarioId ? "420%" : "2.4%"}
            isPositive={state.activeScenarioId ? false : true}
          />
          <MetricCard
            title="PORTFOLIO CAPACITY"
            value={`${averageRiskScore}/100`}
            subtext="Index liquidity security score"
            type="health"
            change="1%"
            isPositive={true}
          />
          <MetricCard
            title="RESERVE RATIO"
            value={`${reserveRatio.toFixed(1)}%`}
            subtext="Required compliance buffer"
            type="ratio"
          />
          <MetricCard
            title="IDLE EXCESS CAPITAL"
            value={`$${(idleCapitalUSD / 1000000).toFixed(2)}M`}
            subtext="Over-funded Nostro surplus"
            type="idle"
          />
        </div>

        {/* Row 2: Charts and Map Block */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main Visualizations Column */}
          <div className="lg:col-span-2 space-y-6">
            <ForecastChart forecasts={state.forecasts} activeScenarioId={state.activeScenarioId} />
            <SettlementMap activeScenarioId={state.activeScenarioId} />
          </div>

          {/* Chat Assistant Column */}
          <div className="lg:col-span-1 space-y-6">
            <CopilotChat onSendMessage={handleSendMessageToCopilot} activeScenarioId={state.activeScenarioId} />
            <TreasuryReportGenerator />
          </div>
        </div>

        {/* Row 3: Live Alerts Feed and Swaps Actions */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <AlertEngine alerts={state.alerts} />
          <RedistributionPanel
            suggestions={state.suggestions}
            accounts={state.accounts}
            onApprove={handleApproveSuggestion}
            onReject={handleRejectSuggestion}
          />
        </div>

        {/* Row 4: Account Ledger & Rail Risk Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <AccountList accounts={state.accounts} />
          </div>
          <div className="lg:col-span-2">
            <RailRiskScores rails={state.rails} />
          </div>
        </div>

        {/* Row 5: Central Stress Testing Simulator */}
        <StressSimulator
          scenarios={state.scenarios}
          activeScenarioId={state.activeScenarioId}
          onTriggerScenario={handleTriggerScenario}
        />

      </main>

      {/* Footer copyright */}
      <footer className="mx-auto max-w-7xl px-4 sm:px-6 mt-12 border-t border-brand-border pt-6 text-center text-zinc-500 text-[10px] font-mono flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <span>© 2026 LiquidityMind AI Inc. Distributed Custodial Bank Network protocols verified.</span>
        <div className="flex items-center justify-center gap-4 text-zinc-450">
          <a href="#rules" className="hover:underline hover:text-blue-400">Security Protocols</a>
          <span>•</span>
          <a href="#compliance" className="hover:underline hover:text-blue-400">FED Compliance SLA</a>
          <span>•</span>
          <a href="#support" className="hover:underline hover:text-blue-400">Enterprise Node Support</a>
        </div>
      </footer>
    </div>
  );
}
