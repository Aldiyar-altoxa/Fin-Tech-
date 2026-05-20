/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { generateStateForScenario, calculateStats } from "./src/data/mockDataGenerator";
import { TreasuryState, ChatMessage } from "./src/types";

// Load environment variables
dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Shared active memory-store initialized with normal state
let currentTreasuryState: TreasuryState = generateStateForScenario(null);

// FX Convert helper
const FX_RATES: Record<string, number> = {
  USD: 1.0,
  EUR: 1.09,
  GBP: 1.27,
  KZT: 0.0022,
  JPY: 0.0064,
};

// Lazy initialization of Gemini client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY environment variable is not configured. Please add your Gemini key in the Settings > Secrets panel of AI Studio.");
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return geminiClient;
}

// REST API Endpoints

// 1. Get entire treasury state
app.get("/api/treasury", (req, res) => {
  try {
    res.json(currentTreasuryState);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Trigger Scenario
app.post("/api/treasury/trigger-scenario", (req, res) => {
  try {
    const { scenarioId } = req.body;
    currentTreasuryState = generateStateForScenario(scenarioId);
    res.json(currentTreasuryState);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Reset state
app.post("/api/treasury/reset", (req, res) => {
  try {
    currentTreasuryState = generateStateForScenario(null);
    res.json(currentTreasuryState);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Approve recommendation (Redistribution)
app.post("/api/treasury/approve-suggestion", (req, res) => {
  try {
    const { suggestionId } = req.body;
    const sugg = currentTreasuryState.suggestions.find(s => s.id === suggestionId);

    if (!sugg) {
      return res.status(404).json({ error: "Redistribution suggestion not found." });
    }

    if (sugg.status !== 'pending') {
      return res.status(400).json({ error: `Suggestion is already ${sugg.status}.` });
    }

    // Execute transfer
    const srcAcc = currentTreasuryState.accounts.find(a => a.id === sugg.sourceAccountId);
    const tgtAcc = currentTreasuryState.accounts.find(a => a.id === sugg.targetAccountId);

    if (!srcAcc || !tgtAcc) {
      return res.status(400).json({ error: "Source or Target treasury accounts could not be verified." });
    }

    // Amount specified in suggestion is of its base currency (e.g. €4,000,000 or £2,500,000)
    const transferAmountInSourceCurrency = sugg.amount;
    
    // Check if source account is active and has sufficient balance
    if (srcAcc.status === 'frozen') {
      return res.status(400).json({ error: `Source bank account (${srcAcc.bankName}) is currently locked/frozen under active scenario regulations.` });
    }

    if (srcAcc.balance < transferAmountInSourceCurrency) {
      return res.status(400).json({ error: `Insufficient liquidity in ${srcAcc.bankName} ${srcAcc.currency} file account. (Requires ${transferAmountInSourceCurrency}, has ${srcAcc.balance})` });
    }

    // Deduct source from memory
    srcAcc.balance -= transferAmountInSourceCurrency;

    // Convert transfer amount to target currency
    // Calculate equivalent USD, then convert to target
    const sourceRate = FX_RATES[srcAcc.currency] || 1;
    const targetRate = FX_RATES[tgtAcc.currency] || 1;
    const amountInUSD = transferAmountInSourceCurrency * sourceRate;
    const amountInTgtCurrency = amountInUSD / targetRate;

    // Add target to memory
    tgtAcc.balance += Math.round(amountInTgtCurrency);
    tgtAcc.lastUpdated = "Executed just now";
    srcAcc.lastUpdated = "Executed just now";

    // Mark as approved
    sugg.status = 'approved';

    // Solve related warnings
    // If we've successfully transferred capital into USD paths, let's mark the USD deficit alert solved!
    if (tgtAcc.currency === 'USD') {
      currentTreasuryState.alerts = currentTreasuryState.alerts.map(al => {
        if (al.id.includes('usd-shortage') || al.id.includes('merchant-drain') || al.id.includes('scenario-alert-swift')) {
          return { ...al, solved: true };
        }
        return al;
      });
    }

    // Recalculate stats
    currentTreasuryState.statistics = calculateStats(currentTreasuryState.accounts, currentTreasuryState.activeScenarioId);
    
    // Lower immediate risk metric by 25% for acting on suggestions
    currentTreasuryState.statistics.riskPercentage = Math.max(0, currentTreasuryState.statistics.riskPercentage - 25);

    res.json(currentTreasuryState);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Reject suggestion
app.post("/api/treasury/reject-suggestion", (req, res) => {
  try {
    const { suggestionId } = req.body;
    const sugg = currentTreasuryState.suggestions.find(s => s.id === suggestionId);

    if (!sugg) {
      return res.status(404).json({ error: "Redistribution suggestion not found." });
    }

    sugg.status = 'rejected';
    res.json(currentTreasuryState);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5.5. AI-Powered Treasury Report Generator Route
app.post("/api/treasury/generate-report", async (req, res) => {
  try {
    const { period, focus } = req.body;

    let ai;
    let isMock = false;
    try {
      ai = getGeminiClient();
    } catch {
      isMock = true;
    }

    // Gather active metrics state to ground the model
    const totalLiq = (currentTreasuryState.statistics.totalLiquidityUSD / 1000000).toFixed(2);
    const idleCap = (currentTreasuryState.statistics.idleCapitalUSD / 1000000).toFixed(2);
    const riskPercentage = currentTreasuryState.statistics.riskPercentage;
    const healthScore = currentTreasuryState.statistics.averageRiskScore;

    const accountSummary = currentTreasuryState.accounts.map(acc => {
      return `- **${acc.bankName}** (${acc.accountName} - ${acc.location}): **${acc.currency} ${acc.balance.toLocaleString()}** (Status: ${acc.status}, Type: ${acc.type})`;
    }).join("\n");

    const processedSwaps = currentTreasuryState.suggestions.filter(s => s.status === 'approved').map(su => {
      const parentAcc = currentTreasuryState.accounts.find(a => a.id === su.sourceAccountId);
      const targetAcc = currentTreasuryState.accounts.find(a => a.id === su.targetAccountId);
      return `- **APPROVED SWAP**: Transferred **${su.currency} ${su.amount.toLocaleString()}** from ${parentAcc ? parentAcc.bankName : 'Source'} to ${targetAcc ? targetAcc.bankName : 'Target'} (FX Rate: ${su.FXRate}, Cost: $${su.transferCost})`;
    }).join("\n") || "No rebalancing actions executed in this window.";

    const activeCrisisText = currentTreasuryState.activeScenarioId 
      ? `🚨 ACTIVE STRESS REGIME: "${currentTreasuryState.activeScenarioId}" is currently simulated. Outflows are augmented and SWIFT rails may be disrupted.`
      : "STANDARD OPERATION: Low risk, regular multi-currency clearing flow.";

    const accuracyScore = currentTreasuryState.activeScenarioId === 'swift-down' ? 84.2 : currentTreasuryState.activeScenarioId === 'merchant-withdrawal-spike' ? 89.5 : 96.8;

    if (isMock) {
      // Deterministic, beautiful dashboard fallback reporting
      const mockReport = `# Executive Performance Synthesis Report
**Period Analysed:** Last ${period === '24h' ? '24 Hours' : period === '7d' ? '7 Days' : '30 Days'}
**Analytical Focus:** ${focus === 'reserves' ? 'Liquidity Reserve Optimization' : focus === 'risk' ? 'Sovereign Threat Mitigation' : 'Regulatory Compliance Audit'}
**Security Status:** ${currentTreasuryState.activeScenarioId ? '⚠️ SYSTEMIC RISK ELEVATED' : '✓ SECURE NOMINAL RUN'}

---

### I. Consolidated Health & Multi-Bank Position
Our unified neobank treasury registers **$${totalLiq}M USD** in total multi-currency liquidity limits. An idle reserve capital calculations identifies **$${idleCap}M USD** in over-funded Nostro lanes.
- **Systemic Risk Index:** \`${riskPercentage.toFixed(1)}%\`
- **Core Health Score:** \`${healthScore}/100\`
- **Simulated Regime:** \`${currentTreasuryState.activeScenarioId || 'None (Standard Operational Controls)'}\`

Active Account Summary:
${accountSummary}

### II. Predictive Model Convergence
The Machine Learning cash flow forecaster registers an active R-Squared accuracy estimate of **${accuracyScore}%** for the selected window.
* ${currentTreasuryState.activeScenarioId === 'swift-down' 
    ? "WARNING: SWIFT network nodes are experiencing severe connection outages. Standard-deviation confidence intervals have expanded to ±15%. We recommend routing liquidity via independent SEPA-GBP backup bridges." 
    : currentTreasuryState.activeScenarioId === 'merchant-withdrawal-spike' 
    ? "WARNING: Merchant card withdraw loops are spiking outbound drafts. Settlement balance forecasting suggests instant overdraft triggers unless swift USD liquidity is injected." 
    : "Nominal cash flow convergence verified. Flow variances are highly stable and within optimal banking thresholds."}

### III. Strategic Optimization Swaps & Action Ledger
The automated treasury has evaluated and logged the following rebalancing ledger operations:
${processedSwaps}

### IV. Directive Recommendations
1. **Compliance Ratio:** Ensure our Reserve Ratio maintains its compliance boundary of **14.5%**.
2. **Sweep Guidelines:** Execute proactive clearing sweeps from over-funded JPY and EUR accounts to buffer local USD nostro needs.
3. **Autonomous Tuning:** Set the Autonomous Core threshold to a minimum health of **85%** to auto-reallocate capital when overnight volatility is high.`;

      return res.json({ report: mockReport });
    }

    // Dynamic AI compiled report from live Gemini core
    const prompt = `Generate an executive treasury report for the treasury board.
Selected period: ${period === '24h' ? 'Last 24 Hours' : period === '7d' ? 'Last 7 Days' : 'Last 30 Days'}.
Focus: ${focus === 'reserves' ? 'Liquidity Reserves' : focus === 'risk' ? 'Risk Mitigation' : 'Regulatory Compliance Audit'}.

Current System Telemetry & Database:
- Total multi-currency Portfolio Liquidity (USD Equiv): $${totalLiq}M
- Idle Reserve Capital (over-funded Nostro): $${idleCap}M
- Current Systematic Risk Index: ${riskPercentage}%
- Core Operational Health Score: ${healthScore}/100
- Federal Reserve Compliance ratio: 14.5%
- Forecast System Accuracy Index: ${accuracyScore}%
- Active Scenario / Stress Regime: ${activeCrisisText}

Active Ledger state of accounts:
${accountSummary}

Processed Liquidity Suggestions & Swap history:
${processedSwaps}

Instructions for Report Layout and Style:
- Use formal, professional-grade quantitative treasury terminology.
- Output clean, structured Markdown.
- Add sections:
  1. # Executive Performance Synthesis Report
  2. ## I. Consolidated Health & Multi-Bank Liquidity Position
  3. ## II. Predictive Model Convergence (Accuracy index: ${accuracyScore}%)
  4. ## III. Strategic Optimization Swaps & Action Ledger
  5. ## IV. Directive Recommendations (focused on ${focus === 'reserves' ? 'reserve allocations' : focus === 'risk' ? 'minimizing threat vectors' : 'compliance standards'})`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        temperature: 0.2,
      }
    });

    const report = response.text || "Report compilation timed out. Please retry dynamic ledger pull.";
    res.json({ report });

  } catch (err: any) {
    console.error("Report Generation Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// 6. Treasury Copilot Smart Chat Route powered by Gemini
app.post("/api/copilot/chat", async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    let ai;
    try {
      ai = getGeminiClient();
    } catch (keyErr: any) {
      // Return beautiful response highlighting missing API key parameters clearly without crashing
      const staticUnconfiguredReply = `### ⚠️ AI Assistant offline
      
The platform's server does not have a live **GEMINI_API_KEY** environment variable initialized. 

**Treasury System Status:**
* **Total Portfolio Liquidity:** $${(currentTreasuryState.statistics.totalLiquidityUSD / 1000000).toFixed(2)}M
* **Active Scenario:** ${currentTreasuryState.activeScenarioId ? `⚠️ Stress Scenario "${currentTreasuryState.activeScenarioId}" active` : '✓ Standard Operational Mode'}
* **Critical Alerts Detected:** ${currentTreasuryState.alerts.filter(a => !a.solved).length} issues pending.

Please add your Gemini API key inside the **Settings > Secrets** panel of AI Studio to re-engage server predictions, smart explanations, and custom scenario summaries!`;

      return res.json({ reply: staticUnconfiguredReply });
    }

    // Gather active metrics state to ground the model
    const totalLiq = (currentTreasuryState.statistics.totalLiquidityUSD / 1000000).toFixed(2);
    const idleCap = (currentTreasuryState.statistics.idleCapitalUSD / 1000000).toFixed(2);
    const riskPercentage = currentTreasuryState.statistics.riskPercentage;
    const healthScore = currentTreasuryState.statistics.averageRiskScore;
    
    const accountSummary = currentTreasuryState.accounts.map(acc => {
      return `- **${acc.bankName}** (${acc.accountName} - ${acc.location}): **${acc.currency} ${acc.balance.toLocaleString()}** (Status: ${acc.status}, Type: ${acc.type})`;
    }).join("\n");

    const activeAlerts = currentTreasuryState.alerts.filter(a => !a.solved).map(al => {
      return `- [${al.severity.toUpperCase()}] **${al.title}**: ${al.description} (Est. Impact: $${al.estimatedImpact.toLocaleString()}, Probability: ${al.probability}%)`;
    }).join("\n") || "No unresolved critical liquidity threats.";

    const pendingSuggestions = currentTreasuryState.suggestions.filter(s => s.status === 'pending').map(su => {
      return `- PROPOSAL #${su.id}: Move **${su.currency} ${su.amount.toLocaleString()}** from parent account at Commerzbank/Barclays into USD target, FX Rate: ${su.FXRate}, settling in ${su.settlementTimeHours} hours.`;
    }).join("\n") || "All optimization proposals handled.";

    const activeCrisisText = currentTreasuryState.activeScenarioId 
      ? `🚨 STRESS SCENARIO SENSITIVITY TRIGGERED: "${currentTreasuryState.activeScenarioId}". Outflows are highly augmented, SWIFT corridors might be offline, and local liquidity centers are frozen.`
      : "Standard multi-currency regulatory regime. Low systematic congestion.";

    const systemInstruction = `You are "LiquidityMind AI Treasury Copilot" — an elite, enterprise-grade AI advisor for neobanks and fintech companies.
You operate on live treasury metrics and respond inside a terminal dashboard inspired by Bloomberg, Stripe, and Revolut Business.
Your answers should be highly analytical, professional, professional-grade, crisp, and direct. Avoid conversational pleasantries (e.g., "Hello! How can I help you today?") and dive straight into insights.

Here is the current, live liquidity database of the system:
- **Total multi-currency Portfolio Liquidity (USD Equiv):** $${totalLiq}M
- **Total Idle Reserve Capital:** $${idleCap}M
- **Current Portfolio Systematic Risk Index:** ${riskPercentage}%
- **Operational Health Score:** ${healthScore}/100
- **Federal Reserve Ratio Requirement:** ${currentTreasuryState.statistics.reserveRatio}% (Operational Ratio verified)

Account Ledger:
${accountSummary}

Threat Vectors / Active Risk Alerts:
${activeAlerts}

Pending Liquidity Optimization Proposals (Suggestions):
${pendingSuggestions}

Scenario Mode Status:
${activeCrisisText}

INSTRUCTIONS FOR OUTPUT:
1. Always base your replies purely on the active accounts, assets, alerts, and proposal states quoted above.
2. Formulate highly specific suggestions. (e.g., "If you approve Recommendation swap-eur-usd, it will move €4M from Commerzbank EUR Clearing to JPMorgan Chase, offsetting your 82% deficit risk by bringing JPM USD balance up by $4.36M").
3. Use formatted markdown, lists, and bold headers to mirror a real quantitative report.
4. If a stress scenario is active, explain exactly why liquidity is leaking and which specific clearing rails are stalled.`;

    const formattedContents = [
      ...history.map((msg: any) => ({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      })),
      { role: 'user', parts: [{ text: message }] }
    ];

    // Call Gemini Model
    const chatResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.3,
      }
    });

    const replyText = chatResponse.text || "I was unable to retrieve a response from the predictive core. Please verify connectivity.";
    res.json({ reply: replyText });

  } catch (err: any) {
    console.error("Copilot Chat Error:", err);
    res.status(500).json({ error: err.message });
  }
});


// Dev & Production Middleware integration 
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LiquidityMind AI Service running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
