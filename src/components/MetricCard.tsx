/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { ShieldCheck, Percent, HelpCircle, Flame, Server } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string;
  subtext: string;
  type: 'money' | 'risk' | 'health' | 'ratio' | 'idle';
  change?: string;
  isPositive?: boolean;
}

export function MetricCard({ title, value, subtext, type, change, isPositive }: MetricCardProps) {
  const getIcon = () => {
    switch (type) {
      case 'money':
        return <Server className="h-4 w-4 text-emerald-400" />;
      case 'risk':
        return <Flame className="h-4 w-4 text-rose-400 animate-pulse" />;
      case 'health':
        return <ShieldCheck className="h-4 w-4 text-cyan-400" />;
      case 'ratio':
        return <Percent className="h-4 w-4 text-amber-400" />;
      case 'idle':
        return <HelpCircle className="h-4 w-4 text-zinc-400" />;
    }
  };

  const getBorderColor = () => {
    switch (type) {
      case 'risk':
        return 'border-rose-900/50 hover:border-rose-700/80 focus-within:border-rose-700/80';
      case 'health':
        return 'border-cyan-900/50 hover:border-cyan-700/80 focus-within:border-cyan-700/80';
      case 'money':
        return 'border-emerald-900/50 hover:border-emerald-700/80 focus-within:border-emerald-700/80';
      default:
        return 'border-brand-border-alt hover:border-zinc-650';
    }
  };

  const getGlow = () => {
    return 'bg-brand-card';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`relative overflow-hidden rounded-lg border ${getBorderColor()} ${getGlow()} p-4 transition-all duration-350`}
    >
      {/* Background grids */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.012),transparent)]" />
      
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-mono tracking-widest text-[#94A3B8] uppercase">{title}</span>
        <div className="rounded bg-brand-header p-1 border border-brand-border">
          {getIcon()}
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-mono text-2xl font-bold tracking-tight text-zinc-100">
          {value}
        </span>
        {change && (
          <span className={`font-mono text-xs ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
            {isPositive ? '▲' : '▼'} {change}
          </span>
        )}
      </div>

      <div className="mt-1.5 flex items-center justify-between">
        <span className="text-[10px] text-zinc-500">{subtext}</span>
        {type === 'risk' && (
          <span className="flex h-1.5 w-1.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
        )}
        {type === 'health' && (
          <span className="flex h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
        )}
        {type === 'money' && (
          <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
        )}
      </div>
    </motion.div>
  );
}
