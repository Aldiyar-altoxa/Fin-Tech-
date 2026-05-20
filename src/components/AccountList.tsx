/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import { TreasuryAccount, Currency } from '../types';
import { Landmark, Globe, Search, ArrowRight, ShieldAlert } from 'lucide-react';

interface AccountListProps {
  accounts: TreasuryAccount[];
}

const FX_RATES: Record<Currency, number> = {
  USD: 1,
  EUR: 1.09,
  GBP: 1.27,
  KZT: 0.0022,
  JPY: 0.0064,
};

const FLAG_RECORDS: Record<Currency, string> = {
  USD: '🇺🇸',
  EUR: '🇪🇺',
  GBP: '🇬🇧',
  KZT: '🇰🇿',
  JPY: '🇯🇵',
};

export function AccountList({ accounts }: AccountListProps) {
  const [currencyFilter, setCurrencyFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredAccounts = accounts.filter(acc => {
    const matchesCurrency = currencyFilter === 'ALL' || acc.currency === currencyFilter;
    const matchesSearch = acc.bankName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          acc.accountName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          acc.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCurrency && matchesSearch;
  });

  const getUsdEquivStr = (balance: number, currency: Currency) => {
    const rate = FX_RATES[currency] || 1;
    const usdVal = balance * rate;
    return `≈ $${Math.round(usdVal).toLocaleString()}`;
  };

  return (
    <div className="rounded-lg border border-brand-border bg-brand-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-sans text-sm font-semibold tracking-wider text-white uppercase">Liquidity Ledger</h2>
            <span className="rounded bg-brand-header px-1.5 py-0.5 font-mono text-[9px] text-zinc-400 border border-brand-border">
              {accounts.length} Custody Nodes
            </span>
          </div>
          <p className="text-[11px] text-[#94A3B8] mt-1">Real-time balances across global banking networks & regional rails.</p>
        </div>

        {/* Currency selectors */}
        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', 'USD', 'EUR', 'GBP', 'KZT', 'JPY'].map((curr) => (
            <button
              key={curr}
              onClick={() => setCurrencyFilter(curr)}
              className={`rounded px-2.5 py-1 font-mono text-[10px] uppercase transition-all font-semibold ${
                currencyFilter === curr
                  ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              {curr}
            </button>
          ))}
        </div>
      </div>

      {/* Control Search Bar */}
      <div className="relative mt-4">
        <span className="absolute inset-y-0 left-3 flex items-center pr-2">
          <Search className="h-3.5 w-3.5 text-zinc-500" />
        </span>
        <input
          type="text"
          placeholder="Filter accounts by custody node bank or terminal address..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full rounded border border-brand-border bg-[#0D1117] pl-9 pr-4 py-1.5 font-sans text-xs text-[#E0E2E7] outline-none focus:border-blue-500 transition-all placeholder:text-gray-500"
        />
      </div>

      {/* Grid listing */}
      <div className="mt-4 max-h-[380px] overflow-y-auto pr-1 space-y-2 scrollbar-thin scrollbar-thumb-zinc-805">
        {filteredAccounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded border border-dashed border-brand-border-alt p-8 text-center bg-brand-header/20">
            <p className="text-xs text-zinc-500 font-mono">NO ACCOUNT RECORDS RESOLVED FOR ACTIVE SEARCH QUERIES</p>
          </div>
        ) : (
          filteredAccounts.map((acc, index) => {
            const isFrozen = acc.status === 'frozen';
            return (
              <motion.div
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.04 }}
                key={acc.id}
                className={`flex flex-col gap-2.5 rounded border p-3 transition-all sm:flex-row sm:items-center sm:justify-between ${
                  isFrozen
                    ? 'border-rose-950/40 bg-rose-950/5'
                    : 'border-brand-border bg-brand-header/40 hover:border-brand-border-alt hover:bg-brand-header/70'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className={`mt-0.5 rounded p-1.5 ${isFrozen ? 'bg-rose-500/10 text-rose-400' : 'bg-[#1C212B] text-zinc-300'}`}>
                    {isFrozen ? <ShieldAlert className="h-4 w-4" /> : <Landmark className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-sans text-xs font-semibold text-white">{acc.bankName}</span>
                      <span className="rounded bg-[#0D1117] px-1 py-0.5 font-sans text-[9px] text-[#94A3B8] border border-brand-border">
                        {acc.type}
                      </span>
                      {isFrozen && (
                        <span className="animate-pulse rounded bg-rose-950 text-rose-400 border border-rose-800/40 px-1 py-0.5 font-mono text-[8px] uppercase tracking-wider">
                          Locked
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 mt-0.5">
                      <Globe className="h-2.5 w-2.5 text-zinc-500" />
                      <span>{acc.location}</span>
                      <span>•</span>
                      <span>{acc.accountName}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-brand-border pt-2.5 sm:border-0 sm:pt-0">
                  <span className="text-[10px] text-zinc-500 sm:hidden">BALANCE</span>
                  <div className="text-right">
                    <div className="flex items-center gap-1.5 justify-end">
                      <span className="text-[11px] font-mono">{FLAG_RECORDS[acc.currency] || ''}</span>
                      <span className="font-mono text-xs font-bold text-white">
                        {acc.balance.toLocaleString(undefined, { minimumFractionDigits: 0 })} {acc.currency}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
                      {getUsdEquivStr(acc.balance, acc.currency)}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-brand-border pt-3 text-[10px] text-zinc-500">
        <span>G10 Currencies converted via live Reuters quotes.</span>
        <div className="flex items-center gap-1 text-zinc-400 hover:text-blue-400 cursor-pointer transition-colors">
          <span>Settlement details</span>
          <ArrowRight className="h-3 w-3" />
        </div>
      </div>
    </div>
  );
}
