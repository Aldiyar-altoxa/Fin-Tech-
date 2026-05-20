/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatMessage } from '../types';
import { MessageSquare, Send, Sparkles, User, Terminal, HelpCircle, RefreshCw } from 'lucide-react';

interface CopilotChatProps {
  onSendMessage: (message: string, history: ChatMessage[]) => Promise<string>;
  activeScenarioId: string | null;
}

const DEFAULT_PROMPTS = [
  "Why is local USD liquidity under stress?",
  "How can we minimize international transfer costs?",
  "Analyze structural deficits and bank exposure.",
  "What is the impact of active stress testing?"
];

export function CopilotChat({ onSendMessage, activeScenarioId }: CopilotChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-init',
      sender: 'assistant',
      text: `### 🤖 Live Treasury Copilot Active
      
Operational ledger and payment rails synchronized. I have direct access to:
- Real-time balances by bank custody node
- Predictive 24h/7d/30d cash flow forecasting parameters
- Critical risk triggers and intersubmittals

How can I assist your treasury optimization algorithms today? (Choose a prompt below or enter an investigation query).`,
      timestamp: new Date().toLocaleTimeString(),
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isGenerating) return;

    const userMsg: ChatMessage = {
      id: `msg-user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsGenerating(true);

    try {
      const reply = await onSendMessage(textToSend, messages);
      const assistantMsg: ChatMessage = {
        id: `msg-asst-${Date.now()}`,
        sender: 'assistant',
        text: reply,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      const errMsg: ChatMessage = {
        id: `msg-asst-err-${Date.now()}`,
        sender: 'assistant',
        text: `Error invoking AI Engine: ${err.message || 'Fatal transit disruption'}. Please verify your API key configurations.`,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setIsGenerating(false);
    }
  };

  const parseMarkdown = (text: string) => {
    // Simple custom markdown parser for bullet lists, standard emojis, and basic paragraph layout
    return text.split('\n').map((line, i) => {
      let trimmed = line.trim();
      
      if (trimmed.startsWith('###')) {
        return <h3 key={i} className="text-[12px] font-bold text-cyan-400 font-sans tracking-wide uppercase mt-3.5 mb-2 pb-1 border-b border-zinc-900">{trimmed.replace('###', '').trim()}</h3>;
      }
      if (trimmed.startsWith('##')) {
        return <h4 key={i} className="text-[13px] font-bold text-zinc-200 mt-4 mb-2 pb-1">{trimmed.replace('##', '').trim()}</h4>;
      }
      if (trimmed.startsWith('-')) {
        return (
          <li key={i} className="list-none pl-4 relative text-[11px] text-zinc-300 mt-1 leading-relaxed">
            <span className="absolute left-0 text-cyan-500">•</span>
            {trimmed.substring(1).trim()}
          </li>
        );
      }
      if (trimmed.startsWith('*')) {
        return (
          <li key={i} className="list-none pl-4 relative text-[11px] text-zinc-300 mt-1 leading-relaxed">
            <span className="absolute left-0 text-rose-400">•</span>
            {trimmed.substring(1).trim()}
          </li>
        );
      }

      // Inline bold replacing **text** with elements
      const boldParts = trimmed.split('**');
      if (boldParts.length > 2) {
        return (
          <p key={i} className="text-[11px] text-zinc-300 mt-1.5 leading-relaxed">
            {boldParts.map((part, index) => 
              index % 2 === 1 ? <strong key={index} className="text-zinc-100 font-bold">{part}</strong> : part
            )}
          </p>
        );
      }

      return <p key={i} className="text-[11px] text-zinc-300 mt-1.5 leading-relaxed">{trimmed}</p>;
    });
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: 'msg-init',
        sender: 'assistant',
        text: `### 🤖 Live Treasury Copilot Re-initialized
        
Memory state refreshed. All treasury accounts, liquidity levels, and predictive scenarios remains fully accessible. Ask me a question about our cash balances!`,
        timestamp: new Date().toLocaleTimeString(),
      }
    ]);
  };

  return (
    <div className="rounded-lg border border-brand-border bg-brand-card flex flex-col h-[580px] overflow-hidden">
      {/* Bloomberg Copilot Header block */}
      <div className="border-b border-brand-border bg-[#0D1117] p-4 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="rounded-lg bg-blue-500/10 p-2 border border-blue-500/25">
              <Sparkles className="h-4 w-4 text-blue-400 animate-pulse" />
            </div>
            <span className="absolute -bottom-1 -right-0.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-sans text-sm font-semibold tracking-wider text-white uppercase">Liquidity Copilot</h2>
              <span className="rounded bg-brand-border px-1.5 py-0.5 font-mono text-[9px] text-zinc-400 border border-brand-border-alt">
                Active Core
              </span>
            </div>
            <p className="text-[11px] text-[#94A3B8]">Grounded in live G10 banking ledger databases.</p>
          </div>
        </div>

        <button
          onClick={handleClearChat}
          className="rounded p-1.5 border border-brand-border bg-brand-header hover:bg-[#1C212B] text-zinc-400 hover:text-white transition-all cursor-pointer"
          title="Clear Chat Logs"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-zinc-800 bg-[#090B0F]/30">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={msg.id}
              className={`flex flex-col gap-1.5 ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              {/* Message Header Icon row */}
              <div className="flex items-center gap-1.5">
                {msg.sender === 'user' ? (
                  <>
                    <span className="font-mono text-[9px] text-zinc-500">{msg.timestamp}</span>
                    <span className="font-sans text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1">
                      USER ADVISOR
                      <User className="h-3.5 w-3.5 text-zinc-500" />
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-sans text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-1">
                      <Terminal className="h-3.5 w-3.5 text-blue-500" />
                      SYSTEM PILOT
                    </span>
                    <span className="font-mono text-[9px] text-zinc-500">{msg.timestamp}</span>
                  </>
                )}
              </div>

              {/* Message Bubble frame */}
              <div
                className={`max-w-[90%] rounded-lg border p-3.5 text-xs shadow-sm font-sans leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#1C212B] border-brand-border-alt text-[#E0E2E7]'
                    : 'bg-[#0D1117]/80 border-brand-border text-zinc-350'
                }`}
              >
                {msg.sender === 'user' ? (
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                ) : (
                  <div className="space-y-1">{parseMarkdown(msg.text)}</div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isGenerating && (
          <div className="flex flex-col items-start gap-1.5">
            <span className="font-sans text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-1">
              <Terminal className="h-3.5 w-3.5 text-blue-500 animate-spin" />
              SYSTEM PILOT (COMPUTING)
            </span>
            <div className="max-w-[90%] rounded-lg border border-blue-950/40 bg-blue-950/5 p-3.5 flex items-center gap-2 font-mono text-xs text-blue-400">
              <span className="flex h-1.5 w-1.5 animate-ping rounded-full bg-blue-400 opacity-75"></span>
              <span>Predictive forecasting models running state-variance convolutions...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Suggestion pills */}
      <div className="px-4 py-2 bg-[#0D1117] border-t border-brand-border flex flex-wrap gap-1.5 shrink-0">
        {DEFAULT_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            disabled={isGenerating}
            onClick={() => handleSend(prompt)}
            className="rounded border border-brand-border-alt bg-brand-card px-2.5 py-1 text-[10.5px] text-zinc-400 hover:text-blue-400 hover:border-blue-500/40 font-sans tracking-wide transition-all cursor-pointer truncate max-w-[260px] disabled:opacity-50"
            title={prompt}
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input box form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(inputText);
        }}
        className="border-t border-brand-border bg-[#0D1117] p-3 shrink-0 flex items-center gap-2"
      >
        <input
          type="text"
          disabled={isGenerating}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={isGenerating ? "Processing computational variance..." : "Ask Copilot: 'How to optimize SEPA balance limits?'"}
          className="flex-1 rounded border border-[#2C3440] bg-[#090B0F] px-4 py-2 font-sans text-xs text-[#E0E2E7] outline-none focus:border-blue-500 hover:border-slate-700 transition-all disabled:opacity-50 placeholder:text-gray-500"
        />

        <button
          type="submit"
          disabled={isGenerating || !inputText.trim()}
          className="rounded-lg bg-blue-600 hover:bg-blue-500 text-white p-2.5 disabled:opacity-30 transition-all cursor-pointer"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
