/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TreasuryState, TreasuryAccount, RiskAlert, RedistributionSuggestion, SimulationScenario, PaymentRailStatus, ForecastDataPoint } from '../types';

const FX_RATES = {
  USD: 1,
  EUR: 1.09,
  GBP: 1.27,
  KZT: 0.0022,
  JPY: 0.0064,
};

export const INITIAL_ACCOUNTS: TreasuryAccount[] = [
  {
    id: 'acc-usd-nostro-jpm',
    bankName: 'JPMorgan Chase',
    accountName: 'USD Nostro Core',
    currency: 'USD',
    balance: 18500000,
    type: 'Nostro',
    location: 'New York, USA',
    status: 'active',
    lastUpdated: 'Just now',
  },
  {
    id: 'acc-usd-settle-citi',
    bankName: 'Citi Bank',
    accountName: 'USD Card Clearing Settlement',
    currency: 'USD',
    balance: 4200000,
    type: 'Settlement',
    location: 'New York, USA',
    status: 'active',
    lastUpdated: 'Just now',
  },
  {
    id: 'acc-eur-nostro-db',
    bankName: 'Deutsche Bank',
    accountName: 'EUR Nostro Operational',
    currency: 'EUR',
    balance: 12000000, // $13.08M
    type: 'Nostro',
    location: 'Frankfurt, Germany',
    status: 'active',
    lastUpdated: 'Just now',
  },
  {
    id: 'acc-eur-sepa-commerz',
    bankName: 'Commerzbank',
    accountName: 'EUR SEPA Clearing Pool',
    currency: 'EUR',
    balance: 28000000, // $30.52M
    type: 'Clearing',
    location: 'Frankfurt, Germany',
    status: 'active',
    lastUpdated: 'Just now',
  },
  {
    id: 'acc-gbp-clear-barclays',
    bankName: 'Barclays Bank',
    accountName: 'GBP RTGS Settlement Account',
    currency: 'GBP',
    balance: 15000000, // $19.05M
    type: 'Clearing',
    location: 'London, UK',
    status: 'active',
    lastUpdated: 'Just now',
  },
  {
    id: 'acc-gbp-nostro-hsbc',
    bankName: 'HSBC Treasury',
    accountName: 'GBP Central Liquidity Reserve',
    currency: 'GBP',
    balance: 6400000, // $8.13M
    type: 'Nostro',
    location: 'London, UK',
    status: 'active',
    lastUpdated: 'Just now',
  },
  {
    id: 'acc-kzt-local-halyk',
    bankName: 'Halyk Bank',
    accountName: 'KZT Regional Merchant Settlement',
    currency: 'KZT',
    balance: 8500000000, // $18.7M
    type: 'Settlement',
    location: 'Almaty, Kazakhstan',
    status: 'active',
    lastUpdated: 'Just now',
  },
  {
    id: 'acc-jpy-nostro-mufg',
    bankName: 'MUFG Bank',
    accountName: 'JPY Nostro FX Clearing',
    currency: 'JPY',
    balance: 4800000000, // $30.72M
    type: 'Nostro',
    location: 'Tokyo, Japan',
    status: 'active',
    lastUpdated: 'Just now',
  },
];

export const SCENARIOS: SimulationScenario[] = [
  {
    id: 'swift-down',
    name: 'SWIFT Core Connectivity Failure',
    description: 'Simulates a major telecommunication disruption in the primary European-Asian corridor. Extends SEPA clearing delays to 18 hours, freezes Tokyo JPY nodes, and drops outbound SWIFT transfer reliability to 12%.',
    affectedCorridors: ['SEPA Corridor', 'JPY-USD Clearing', 'SWIFT Network'],
    riskFactor: 3.4,
    status: 'inactive',
  },
  {
    id: 'merchant-withdrawal-spike',
    name: 'Massive Merchant Liquidation Crisis',
    description: 'Simulates several multi-million-dollar merchant aggregators issuing simultaneous ad-hoc payouts because of weekend banking fears. Increases outbound settlements by 340%, threatening USD/EUR settlement accounts with immediate drafting fees.',
    affectedCorridors: ['Visa Merchant rails', 'Mastercard Cleared', 'EUR Clearing Pool'],
    riskFactor: 2.8,
    status: 'inactive',
  },
  {
    id: 'fx-volatility-crisis',
    name: 'Flash Crash Volatility Stress',
    description: 'Simulates extreme volatility in G10 currency markets with an overnight USD surge of 8%. Highly destabilizes KZT and JPY reserve conversions, inflating multi-currency bridge transfer charges by 450%.',
    affectedCorridors: ['FX Arbitrage Bridge', 'JPY-USD Clearing', 'KZT local Clearing'],
    riskFactor: 1.9,
    status: 'inactive',
  },
];

export const INITIAL_RAILS: PaymentRailStatus[] = [
  {
    id: 'rail-swift',
    name: 'SWIFT Network',
    type: 'International MT/MX',
    reliabilityScore: 99.8,
    avgDelayHours: 2.5,
    riskTrend: 'stable',
    status: 'operational',
  },
  {
    id: 'rail-sepa',
    name: 'SEPA Instant',
    type: 'European Settlement',
    reliabilityScore: 99.9,
    avgDelayHours: 0.1,
    riskTrend: 'stable',
    status: 'operational',
  },
  {
    id: 'rail-fedwire',
    name: 'FedWire Core',
    type: 'US RTGS',
    reliabilityScore: 99.9,
    avgDelayHours: 0.05,
    riskTrend: 'stable',
    status: 'operational',
  },
  {
    id: 'rail-visa',
    name: 'Visa Card Net',
    type: 'Card Settlement',
    reliabilityScore: 99.9,
    avgDelayHours: 4.0,
    riskTrend: 'stable',
    status: 'operational',
  },
  {
    id: 'rail-kzt-rtgs',
    name: 'Halyk KZT-Clearing',
    type: 'Local RTGS',
    reliabilityScore: 98.6,
    avgDelayHours: 1.2,
    riskTrend: 'stable',
    status: 'operational',
  },
];

export function calculateStats(accounts: TreasuryAccount[], activeScenarioId: string | null): TreasuryState['statistics'] {
  let totalUSD = 0;
  accounts.forEach((acc) => {
    const rate = FX_RATES[acc.currency] || 1;
    totalUSD += acc.balance * rate;
  });

  // Calculate idle capital: reserve accounts and positive nostro excesses beyond 10M
  let idleCap = 0;
  accounts.forEach((acc) => {
    const rate = FX_RATES[acc.currency] || 1;
    const usdVal = acc.balance * rate;
    if (acc.type === 'Reserve') {
      idleCap += usdVal;
    } else if (acc.type === 'Nostro' && usdVal > 15000000) {
      idleCap += (usdVal - 15000000); // Excess idle balance
    }
  });

  // Basic formulas
  const reserveRatio = 14.5; // compliance benchmark
  let baseRisk = 8.5;

  if (activeScenarioId === 'swift-down') {
    baseRisk = 82.5;
  } else if (activeScenarioId === 'merchant-withdrawal-spike') {
    baseRisk = 71.0;
  } else if (activeScenarioId === 'fx-volatility-crisis') {
    baseRisk = 48.0;
  }

  return {
    totalLiquidityUSD: Math.round(totalUSD),
    idleCapitalUSD: Math.round(idleCap),
    reserveRatio,
    averageRiskScore: Math.round(92 - baseRisk * 0.4),
    riskPercentage: baseRisk,
  };
}

export function generateForecasts(
  window: '24h' | '7d' | '30d',
  scenarioId: string | null
): ForecastDataPoint[] {
  const pointsCount = window === '24h' ? 24 : window === '7d' ? 7 : 30;
  const list: ForecastDataPoint[] = [];

  let startBalance = 18500000; // Track USD core nostro
  let baselineInflow = 1450000; // Hourly/Daily baseline
  let baselineOutflow = 1380000;

  if (window === '7d') {
    baselineInflow = 32000000;
    baselineOutflow = 30000000;
    startBalance = 142000000; // Show aggregate liquidity forecast for 7d/30d
  } else if (window === '30d') {
    baselineInflow = 120000000;
    baselineOutflow = 114000000;
    startBalance = 142000000;
  }

  let scenarioFlowImpact = 1.0;
  let scenarioOutflowMultiplier = 1.0;
  let scenarioVolatility = 0.05; // Confidence bands ratio

  if (scenarioId === 'swift-down') {
    scenarioFlowImpact = 0.15; // Inflows frozen
    scenarioOutflowMultiplier = 1.1; // Outflows continue
    scenarioVolatility = 0.15;
  } else if (scenarioId === 'merchant-withdrawal-spike') {
    scenarioFlowImpact = 0.95;
    scenarioOutflowMultiplier = 2.4; // Massive merchant cash drain!
    scenarioVolatility = 0.22;
  } else if (scenarioId === 'fx-volatility-crisis') {
    scenarioFlowImpact = 0.8;
    scenarioOutflowMultiplier = 1.25;
    scenarioVolatility = 0.18;
  }

  let runningBalance = startBalance;

  for (let i = 0; i < pointsCount; i++) {
    let label = '';
    if (window === '24h') {
      const hr = (15 + i) % 24; // start from current hours (15:00 timestamp)
      label = `${hr.toString().padStart(2, '0')}:00`;
    } else {
      label = `Day ${i + 1}`;
    }

    // Dynamic wave logic for periodic banking closures (weekends/night drop)
    let timeWave = 1.0;
    if (window === '24h') {
      const hrNum = (15 + i) % 24;
      if (hrNum >= 0 && hrNum <= 6) timeWave = 0.25; // Dead hours
      else if (hrNum >= 9 && hrNum <= 17) timeWave = 1.6; // High commercial activity
    } else {
      const dayCycle = i % 7;
      if (dayCycle === 5 || dayCycle === 6) timeWave = 0.35; // Weekend lockups
    }

    // Generate random fluctuations
    const variance = (Math.sin(i * 0.8) * 0.15) + (Math.cos(i * 0.4) * 0.08);

    const periodInflow = Math.round(baselineInflow * timeWave * (1 + variance) * scenarioFlowImpact);
    const periodOutflow = Math.round(baselineOutflow * timeWave * (1 - variance) * scenarioOutflowMultiplier);

    runningBalance += (periodInflow - periodOutflow);

    // Apply baseline actuals for the first few segments
    const isActual = i < (pointsCount * 0.35);
    const actualBalance = isActual ? Math.round(runningBalance * (1 + (Math.random() * 0.01 - 0.005))) : undefined;

    // Confidence bands widen further out
    const uncertaintyFactor = (i / pointsCount) * scenarioVolatility + 0.05;
    const lowerBand = Math.round(runningBalance * (1 - uncertaintyFactor));
    const upperBand = Math.round(runningBalance * (1 + uncertaintyFactor));

    list.push({
      timeLabel: label,
      inflow: periodInflow,
      outflow: periodOutflow,
      projectedBalance: Math.round(runningBalance),
      actualBalance,
      lowerBand,
      upperBand,
    });
  }

  return list;
}

export function generateInitialAlerts(): RiskAlert[] {
  return [
    {
      id: 'alert-usd-shortage',
      title: 'USD Nostro Deficit Likelihood',
      description: 'AI core Engine forecasts an 82% probability of USD liquidity dipping below immediate settlement requirements in the next 9 hours due to clearing network backlogs.',
      severity: 'warning',
      probability: 82,
      affectedAccounts: ['acc-usd-nostro-jpm'],
      estimatedImpact: 3500000,
      recommendedAction: 'Approve $2.1M EUR exchange and pool routing instantly.',
      timestamp: '15 mins ago',
      solved: false,
    },
    {
      id: 'alert-swift-swiftcorridor',
      title: 'Corridor SWIFT Delays Detected',
      description: 'System detects sudden congestion on JPY clearing corridors with transactional transit delay creeping from 2.5 hours to 7.8 hours.',
      severity: 'info',
      probability: 65,
      affectedAccounts: ['acc-jpy-nostro-mufg'],
      estimatedImpact: 1200000,
      recommendedAction: 'Trigger FX routing through London clearing partner to circumvent MUFG congestion.',
      timestamp: '1 hour ago',
      solved: false,
    },
  ];
}

export function generateInitialSuggestions(): RedistributionSuggestion[] {
  return [
    {
      id: 'suggestion-swap-eur-usd',
      sourceAccountId: 'acc-eur-sepa-commerz',
      targetAccountId: 'acc-usd-nostro-jpm',
      amount: 4000000, // EUR €4M
      currency: 'EUR',
      FXRate: 1.09,
      transferCost: 1850,
      settlementTimeHours: 1.5,
      riskScoreAfter: 92,
      rationale: 'Liquidates idle EUR SEPA excess capital. Resolves impending USD draft settlement failure in Citibank settlement clearing queue with immediate execution routing. Slashes overdraft forecast fee risks.',
      status: 'pending',
      timestamp: 'Just now',
    },
    {
      id: 'suggestion-gbp-usd-bridge',
      sourceAccountId: 'acc-gbp-clear-barclays',
      targetAccountId: 'acc-usd-settle-citi',
      amount: 2500000, // £2.5M
      currency: 'GBP',
      FXRate: 1.27,
      transferCost: 1250,
      settlementTimeHours: 0.8,
      riskScoreAfter: 88,
      rationale: 'Routes GBP capital through Barclays RTGS directly. Ideal backup routing to shore up MasterCard settlement limits. Low routing fees and immediate currency bridge clearance.',
      status: 'pending',
      timestamp: '5 mins ago',
    },
  ];
}

export function generateStateForScenario(scenarioId: string | null): TreasuryState {
  // Deep clone initial accounts
  const accounts = JSON.parse(JSON.stringify(INITIAL_ACCOUNTS));
  const rails = JSON.parse(JSON.stringify(INITIAL_RAILS));
  let alerts = generateInitialAlerts();
  let suggestions = generateInitialSuggestions();

  if (scenarioId === 'swift-down') {
    // 1. Degrade SWIFT rail
    const swiftIdx = rails.findIndex((r: any) => r.id === 'rail-swift');
    if (swiftIdx !== -1) {
      rails[swiftIdx].status = 'disrupted';
      rails[swiftIdx].reliabilityScore = 12.0;
      rails[swiftIdx].avgDelayHours = 18.0;
      rails[swiftIdx].riskTrend = 'worsening';
    }

    // Commerzbank is also troubled by European routing failures
    const sepaIdx = rails.findIndex((r: any) => r.id === 'rail-sepa');
    if (sepaIdx !== -1) {
      rails[sepaIdx].status = 'congested';
      rails[sepaIdx].reliabilityScore = 78.5;
      rails[sepaIdx].avgDelayHours = 8.5;
      rails[sepaIdx].riskTrend = 'worsening';
    }

    // Freeze MUFG balance (mark accounts or freeze)
    const mufgAcc = accounts.find((a: any) => a.id === 'acc-jpy-nostro-mufg');
    if (mufgAcc) {
      mufgAcc.status = 'frozen';
    }

    // Adjust balances slightly for dramatic effect (withdrawal drains)
    const jpmAcc = accounts.find((a: any) => a.id === 'acc-usd-nostro-jpm');
    if (jpmAcc) {
      jpmAcc.balance = 5200000; // Drastic drops as inflows cease!
    }

    // Create extreme alerts
    alerts = [
      {
        id: 'scenario-alert-swift',
        title: 'CRITICAL: Global SWIFT Core Node Outage',
        description: 'Primary routing gateway for MX wire transfers is disrupted. 0% of inter-bank settlements can clear. USD obligations threatened.',
        severity: 'critical',
        probability: 98,
        affectedAccounts: ['acc-usd-nostro-jpm', 'acc-jpy-nostro-mufg'],
        estimatedImpact: 14200000,
        recommendedAction: 'Trigger alternative SEPA-GBP liquidity bridges. Bypass Federal corridors via Barclays RTGS routing.',
        timestamp: 'Just now',
        solved: false,
      },
      {
        id: 'scenario-alert-jpy',
        title: 'CRITICAL: JPY Operational Freeze',
        description: 'MUFG JPY gateway connection state degraded. JPY Nostro funds are inaccessible for currency conversion operations.',
        severity: 'critical',
        probability: 94,
        affectedAccounts: ['acc-jpy-nostro-mufg'],
        estimatedImpact: 8500000,
        recommendedAction: 'Halt all yen conversion swaps. Default currency bridge obligations to GBP reserves.',
        timestamp: 'Just now',
        solved: false,
      },
    ];

    // Extreme recommendations
    suggestions = [
      {
        id: 'suggestion-swift-rescue-gbp',
        sourceAccountId: 'acc-gbp-clear-barclays',
        targetAccountId: 'acc-usd-nostro-jpm',
        amount: 1200000,
        currency: 'GBP',
        FXRate: 1.27,
        transferCost: 4500,
        settlementTimeHours: 0.5,
        riskScoreAfter: 76,
        rationale: 'Urgent emergency currency sweep. Utilizes Barclays RTGS local clearing channel. Bypasses collapsed US SWIFT corridor entirely using London alternative gateway.',
        status: 'pending',
        timestamp: 'Just now',
      },
    ];
  } else if (scenarioId === 'merchant-withdrawal-spike') {
    // Degrade clearing rails
    const visaIdx = rails.findIndex((r: any) => r.id === 'rail-visa');
    if (visaIdx !== -1) {
      visaIdx !== -1 && (rails[visaIdx].status = 'degraded');
      rails[visaIdx].reliabilityScore = 84.0;
      rails[visaIdx].avgDelayHours = 12.0;

      rails[visaIdx].riskTrend = 'worsening';
    }

    // Accounts depleted
    const citiAcc = accounts.find((a: any) => a.id === 'acc-usd-settle-citi');
    if (citiAcc) {
      citiAcc.balance = -1200000; // Drained to negative as merchants clear!
    }
    const commerzAcc = accounts.find((a: any) => a.id === 'acc-eur-sepa-commerz');
    if (commerzAcc) {
      commerzAcc.balance = 4500000; // Slashed down
    }

    alerts = [
      {
        id: 'scenario-alert-merchant-drain',
        title: 'CRITICAL: High Merchant Cash Drain Spike',
        description: 'Simultaneous ad-hoc aggregation payouts. Card clearing settlement pools are experiencing liquidity depletion. Citibank settlement pool entered -$1.2M overdraft.',
        severity: 'critical',
        probability: 99,
        affectedAccounts: ['acc-usd-settle-citi'],
        estimatedImpact: 7800000,
        recommendedAction: 'Liquidate low-priority local accounts and divert reserves immediately to restore card settlement balances.',
        timestamp: 'Just now',
        solved: false,
      },
    ];

    suggestions = [
      {
        id: 'suggestion-merchant-rescue',
        sourceAccountId: 'acc-usd-nostro-jpm',
        targetAccountId: 'acc-usd-settle-citi',
        amount: 6000000,
        currency: 'USD',
        FXRate: 1.0,
        transferCost: 50,
        settlementTimeHours: 0.1,
        riskScoreAfter: 94,
        rationale: 'Performs instant internal US FedWire clearing transfer from Chase Core Nostro surplus to Citi Settlement. Restores positive settlement buffer status in 6 minutes.',
        status: 'pending',
        timestamp: 'Just now',
      },
    ];
  } else if (scenarioId === 'fx-volatility-crisis') {
    // Worsen local rails
    const halykIdx = rails.findIndex((r: any) => r.id === 'rail-kzt-rtgs');
    if (halykIdx !== -1) {
      rails[halykIdx].status = 'degraded';
      rails[halykIdx].reliabilityScore = 80.0;
      rails[halykIdx].avgDelayHours = 5.6;
      rails[halykIdx].riskTrend = 'worsening';
    }

    // JPY fluctuating
    const mufgIdx = rails.findIndex((r: any) => r.id === 'rail-swift');
    if (mufgIdx !== -1) {
      rails[mufgIdx].status = 'congested';
      rails[mufgIdx].avgDelayHours = 5.2;
    }

    alerts = [
      {
        id: 'scenario-alert-fx-volatility',
        title: 'WARNING: G10 Flash Volatility Triggered',
        description: 'US Dollar surges overnight. High transfer volatility inflates JPY/KZT bridge conversion fees by 450%. Hold local SWAPs pending spread calming.',
        severity: 'warning',
        probability: 76,
        affectedAccounts: ['acc-kzt-local-halyk', 'acc-jpy-nostro-mufg'],
        estimatedImpact: 1900000,
        recommendedAction: 'Consolidate excess EUR and GBP balances into high-yielding core Nostro vaults until FX indices settle.',
        timestamp: 'Just now',
        solved: false,
      },
    ];

    suggestions = [
      {
        id: 'suggestion-fx-stabilize',
        sourceAccountId: 'acc-eur-nostro-db',
        targetAccountId: 'acc-usd-nostro-jpm',
        amount: 8000000,
        currency: 'EUR',
        FXRate: 1.09,
        transferCost: 3500,
        settlementTimeHours: 1.2,
        riskScoreAfter: 89,
        rationale: 'Hedges exchange rate decay risk by routing operational EUR into USD reserves, leveraging current spread margins before foreign indices cool down.',
        status: 'pending',
        timestamp: 'Just now',
      },
    ];
  }

  const activeScenarios = SCENARIOS.map(sc => ({
    ...sc,
    status: (sc.id === scenarioId ? 'active' : 'inactive') as 'active' | 'inactive',
  }));

  const statistics = calculateStats(accounts, scenarioId);

  return {
    accounts,
    alerts,
    suggestions,
    scenarios: activeScenarios,
    rails,
    forecasts: {
      '24h': generateForecasts('24h', scenarioId),
      '7d': generateForecasts('7d', scenarioId),
      '30d': generateForecasts('30d', scenarioId),
    },
    activeScenarioId: scenarioId,
    statistics,
  };
}
