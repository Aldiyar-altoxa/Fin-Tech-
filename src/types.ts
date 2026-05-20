/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Currency = 'USD' | 'EUR' | 'GBP' | 'KZT' | 'JPY';

export type SeverityType = 'critical' | 'warning' | 'info';

export type AccountType = 'Nostro' | 'Clearing' | 'Settlement' | 'Reserve';

export interface TreasuryAccount {
  id: string;
  bankName: string;
  accountName: string;
  currency: Currency;
  balance: number;
  type: AccountType;
  location: string;
  status: 'active' | 'frozen';
  lastUpdated: string;
}

export interface RiskAlert {
  id: string;
  title: string;
  description: string;
  severity: SeverityType;
  probability: number; // 0 - 100
  affectedAccounts: string[];
  estimatedImpact: number; // USD value
  recommendedAction: string;
  timestamp: string;
  solved: boolean;
}

export interface RedistributionSuggestion {
  id: string;
  sourceAccountId: string;
  targetAccountId: string;
  amount: number;
  currency: Currency;
  FXRate: number;
  transferCost: number; // USD
  settlementTimeHours: number;
  riskScoreAfter: number; // Index improvement
  rationale: string;
  status: 'pending' | 'approved' | 'rejected';
  timestamp: string;
}

export interface SimulationScenario {
  id: string;
  name: string;
  description: string;
  affectedCorridors: string[];
  riskFactor: number; // Mutliplier
  status: 'inactive' | 'active';
}

export interface PaymentRailStatus {
  id: string;
  name: string;
  type: string;
  reliabilityScore: number; // 0 - 100
  avgDelayHours: number;
  riskTrend: 'stable' | 'improving' | 'worsening';
  status: 'operational' | 'congested' | 'degraded' | 'disrupted';
}

export interface ForecastDataPoint {
  timeLabel: string; // e.g., "09:00", "Day 1", "Day 5"
  inflow: number;
  outflow: number;
  projectedBalance: number;
  actualBalance?: number;
  lowerBand: number;
  upperBand: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface TreasuryState {
  accounts: TreasuryAccount[];
  alerts: RiskAlert[];
  suggestions: RedistributionSuggestion[];
  scenarios: SimulationScenario[];
  rails: PaymentRailStatus[];
  forecasts: {
    '24h': ForecastDataPoint[];
    '7d': ForecastDataPoint[];
    '30d': ForecastDataPoint[];
  };
  activeScenarioId: string | null;
  statistics: {
    totalLiquidityUSD: number;
    idleCapitalUSD: number;
    reserveRatio: number; // percentage
    averageRiskScore: number; // 0-100
    riskPercentage: number; // percentage
  };
}
