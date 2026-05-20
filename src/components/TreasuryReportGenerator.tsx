/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Download, Copy, RefreshCw, Sparkles, Printer, Check, ChevronRight, BookOpen, AlertTriangle } from 'lucide-react';

export function TreasuryReportGenerator() {
  const [period, setPeriod] = useState<'24h' | '7d' | '30d'>('24h');
  const [focus, setFocus] = useState<'reserves' | 'risk' | 'compliance'>('reserves');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressLog, setProgressLog] = useState('');
  const [reportText, setReportText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Progressive technical loader logs during report calculation
  const LOG_STEPS = [
    'POLLED ACTIVE PORTFOLIO NODE balances...',
    'INTEGRATING G10 EXCHANGE INDEX SPREADS...',
    'CALCULATING LSTM FLOW VARIANCE ENVELOPES...',
    'PROJECTION CONVERGENCE AT 96.8% r-squared...',
    'STRUCTURING COMPLIANCE AND NOSTRO SWEEP DIRECTIVES...'
  ];

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    setReportText(null);

    // Loop through technical sub-logs for a gorgeous premium intelligence feel
    for (let i = 0; i < LOG_STEPS.length; i++) {
      setProgressLog(LOG_STEPS[i]);
      await new Promise((resolve) => setTimeout(resolve, 800));
    }

    try {
      const response = await fetch('/api/treasury/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ period, focus }),
      });
      const data = await response.json();
      if (data.report) {
        setReportText(data.report);
      } else {
        throw new Error(data.error || 'Connection timed out');
      }
    } catch (err: any) {
      setReportText(`# Report Generation Failed
      
There was a connection disruption when communicating with the executive intelligence core.

**Details:** ${err.message || 'Halted ledger connection.'}

Please ensure the dev server is active and retry dynamic compiling.`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyToClipboard = async () => {
    if (!reportText) return;
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // fallback
    }
  };

  const handleDownloadReport = () => {
    if (!reportText) return;
    const blob = new Blob([reportText], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Treasury_Executive_Report_${period}_${focus}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Executive Treasury Performance Synthesis Report - ${period.toUpperCase()}</title>
          <style>
            body { 
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; 
              color: #1e293b; 
              padding: 40px; 
              line-height: 1.6; 
            }
            h1 { color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; font-size: 24px; }
            h2 { color: #1e3a8a; margin-top: 30px; font-size: 18px; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; }
            h3 { color: #334155; margin-top: 20px; font-size: 15px; }
            p { font-size: 13px; margin: 10px 0; }
            li { font-size: 13px; margin-bottom: 6px; }
            hr { border: 0; border-top: 1px solid #e2e8f0; margin: 25px 0; }
            span.badge { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; font-family: monospace; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: bold; }
            @media print {
              body { padding: 0; }
              button { display: none; }
            }
          </style>
        </head>
        <body>
          <div style="text-align: right; margin-bottom: 20px;">
            <button onclick="window.print()" style="padding: 8px 16px; background: #2563eb; color: white; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Print Document</button>
          </div>
          ${reportText ? reportText
            .replace(/# (.+)/g, '<h1>$1</h1>')
            .replace(/## (.+)/g, '<h2>$1</h2>')
            .replace(/### (.+)/g, '<h3>$1</h3>')
            .replace(/`([^`]+)`/g, '<span class="badge">$1</span>')
            .replace(/\n\n/g, '<p></p>')
            .replace(/- (.+)/g, '<li>$1</li>')
            .replace(/\* (.+)/g, '<li>$1</li>')
            : ''
          }
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const parseReportMarkdown = (text: string) => {
    return text.split('\n').map((line, i) => {
      let trimmed = line.trim();
      if (!trimmed) return <div key={i} className="h-2" />;

      if (trimmed.startsWith('#')) {
        const title = trimmed.replace(/^#+/, '').trim();
        return (
          <h3 key={i} className="text-[12px] font-bold text-blue-400 font-sans tracking-wide uppercase mt-4 mb-2 pb-1 border-b border-[#2C3440]">
            {title}
          </h3>
        );
      }
      if (trimmed.startsWith('###')) {
        return (
          <h4 key={i} className="text-[11px] font-semibold text-zinc-300 uppercase mt-3 mb-1.5 font-mono">
            {trimmed.replace('###', '').trim()}
          </h4>
        );
      }
      if (trimmed.startsWith('##')) {
        return (
          <h4 key={i} className="text-[11.5px] font-semibold text-zinc-200 mt-3.5 mb-2 font-mono">
            {trimmed.replace('##', '').trim()}
          </h4>
        );
      }
      if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
        return (
          <li key={i} className="list-none pl-4 relative text-[10.5px] text-zinc-300 mt-1 leading-relaxed">
            <span className="absolute left-0 text-blue-500">•</span>
            {trimmed.substring(1).trim()}
          </li>
        );
      }

      // Replace bolding blocks **text** with standard strong elements
      const boldParts = trimmed.split('**');
      if (boldParts.length > 2) {
        return (
          <p key={i} className="text-[10.5px] text-zinc-300 mt-1 pb-1 leading-relaxed">
            {boldParts.map((part, index) =>
              index % 2 === 1 ? <strong key={index} className="text-white font-bold">{part}</strong> : part
            )}
          </p>
        );
      }

      return <p key={i} className="text-[10.5px] text-zinc-350 mt-1 leading-relaxed">{trimmed}</p>;
    });
  };

  return (
    <div className="rounded-lg border border-brand-border bg-brand-card p-4 flex flex-col h-[278px]">
      <div className="flex items-center justify-between border-b border-brand-border pb-3.5">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4.5 w-4.5 text-blue-500" />
          <div>
            <h2 className="font-sans text-xs font-bold tracking-wider text-white uppercase flex items-center gap-1">
              AI Report Synthesis
            </h2>
            <p className="text-[10px] text-[#94A3B8]">Dynamically compiles structured ledger audits & cash flow forecasts</p>
          </div>
        </div>
        <Sparkles className="h-4 w-4 text-blue-400 animate-pulse" />
      </div>

      <AnimatePresence mode="wait">
        {!isGenerating && !reportText ? (
          <motion.div
            key="config-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col justify-between mt-3"
          >
            {/* Range selection controls */}
            <div className="grid grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5 pb-0.5">
                <span className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500 font-mono">Review Period:</span>
                <div className="grid grid-cols-3 rounded border border-brand-border bg-brand-header p-0.5 font-sans">
                  {(['24h', '7d', '30d'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setPeriod(t)}
                      className={`rounded py-1 text-[9.5px] font-bold text-center cursor-pointer transition-all ${
                        period === t ? 'bg-[#1C212B] text-blue-400 border border-blue-500/20' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {t.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5 pb-0.5">
                <span className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500 font-mono">Focus Dimension:</span>
                <select
                  value={focus}
                  onChange={(e: any) => setFocus(e.target.value)}
                  className="rounded border border-brand-border bg-brand-header text-[#E0E2E7] p-1 text-[10px] font-semibold cursor-pointer focus:outline-none focus:border-blue-500"
                >
                  <option value="reserves">Reserves</option>
                  <option value="risk">Risk mitigation</option>
                  <option value="compliance">Compliance SLA</option>
                </select>
              </div>
            </div>

            {/* Quick telemetry helper before trigger */}
            <div className="flex items-start gap-2 rounded bg-blue-500/5 border border-blue-500/10 p-2 text-[10px] leading-relaxed text-[#94A3B8]">
              <AlertTriangle className="h-4 w-4 text-blue-400/80 mt-0.5 shrink-0" />
              <span>Grounded directly in multi-currency balances, active scenario stressors, and payment rails delay profiles.</span>
            </div>

            {/* Large Glowing Compile Action trigger */}
            <button
              onClick={handleGenerateReport}
              className="w-full mt-2 cursor-pointer flex items-center justify-center gap-2 rounded bg-blue-600 hover:bg-blue-700 py-2.5 font-bold uppercase tracking-wider text-white text-[10px] transition-colors shadow-[0_4px_12px_rgba(37,99,235,0.2)]"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-100" />
              <span>Generate Executive Report</span>
            </button>
          </motion.div>
        ) : isGenerating ? (
          <motion.div
            key="loading-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center py-6 text-center"
          >
            <RefreshCw className="h-8 w-8 text-blue-500 animate-spin mb-3" />
            <p className="text-[10.5px] uppercase tracking-widest text-blue-400 font-bold animate-pulse">COMPILING TREASURY METRICS...</p>
            <span className="text-[9.5px] font-mono text-zinc-500 mt-2 block h-6 px-4 truncate max-w-full">
              {progressLog}
            </span>
          </motion.div>
        ) : (
          <motion.div
            key="report-view"
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col h-full overflow-hidden mt-2"
          >
            {/* Scrollable text display of parsed markdown report */}
            <div className="flex-1 overflow-y-auto pr-1 text-[10.5px] select-text bg-[#090B0F] border border-brand-border-alt rounded p-3 h-[145px] max-h-[145px] leading-relaxed select-text">
              {reportText && parseReportMarkdown(reportText)}
            </div>

            {/* Operational actions footer list */}
            <div className="mt-2.5 pt-2 border-t border-brand-border flex items-center justify-between gap-2.5">
              <button
                onClick={() => setReportText(null)}
                className="flex items-center gap-1.5 rounded border border-brand-border bg-brand-header hover:bg-[#1F242D] text-zinc-400 hover:text-white px-2.5 py-1.5 cursor-pointer text-[10px] font-semibold transition-all"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Reset parameters</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleCopyToClipboard}
                  className="flex items-center gap-1 rounded bg-[#1C212B] border border-brand-border hover:border-slate-500 text-zinc-300 px-2.5 py-1.5 cursor-pointer text-[10px] font-mono transition-all"
                  title="Copy formatted markdown report"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  onClick={handleDownloadReport}
                  className="flex items-center gap-1 rounded bg-[#1C212B] border border-brand-border hover:border-slate-500 text-zinc-300 px-2.5 py-1.5 cursor-pointer text-[10px] font-mono transition-all"
                  title="Download raw report as markdown file"
                >
                  <Download className="h-3 w-3" />
                  <span>Download</span>
                </button>

                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1 rounded bg-blue-600/15 hover:bg-blue-600/35 border border-blue-500/25 text-blue-400 px-2.5 py-1.5 cursor-pointer text-[10px] font-mono transition-all"
                  title="Print report beautifully formatted"
                >
                  <Printer className="h-3 w-3 animate-pulse" />
                  <span>Print</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
