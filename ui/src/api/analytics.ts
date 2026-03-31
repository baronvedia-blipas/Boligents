import { api } from "./client";

export interface AnalyticsSummary {
  productivity: ProductivityMetrics;
  runs: RunMetrics;
  costEfficiency: CostEfficiencyMetrics;
}

export interface ProductivityMetrics {
  avgResolutionTimeHours: number;
  issuesCompleted: number;
  avgTimeToStartHours: number;
  byAgent: AgentProductivity[];
}

export interface AgentProductivity {
  agentId: string;
  agentName: string | null;
  agentIcon: string | null;
  resolved: number;
  avgResolutionHours: number;
}

export interface RunMetrics {
  total: number;
  succeeded: number;
  failed: number;
  successRate: number;
  avgDurationMinutes: number;
  byAgent: AgentRunMetrics[];
}

export interface AgentRunMetrics {
  agentId: string;
  agentName: string | null;
  agentIcon: string | null;
  total: number;
  succeeded: number;
  successRate: number;
  avgDurationMinutes: number;
}

export interface CostEfficiencyMetrics {
  totalCostDollars: number;
  issuesCompleted: number;
  costPerIssueDollars: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCachedTokens: number;
  tokenEfficiency: number;
  byAgent: AgentCostMetrics[];
}

export interface AgentCostMetrics {
  agentId: string;
  agentName: string | null;
  agentIcon: string | null;
  costCents: number;
  costDollars: number;
  inputTokens: number;
  outputTokens: number;
}

export interface VelocityPoint {
  period: string;
  count: number;
}

export interface CostTrendPoint {
  period: string;
  costCents: number;
  costDollars: number;
  inputTokens: number;
  outputTokens: number;
}

export const analyticsApi = {
  summary: (companyId: string, from?: string, to?: string) => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return api.get<AnalyticsSummary>(`/companies/${companyId}/analytics/summary?${params}`);
  },
  velocity: (companyId: string, from?: string, to?: string, interval = "day") => {
    const params = new URLSearchParams({ interval });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return api.get<VelocityPoint[]>(`/companies/${companyId}/analytics/velocity?${params}`);
  },
  costTrend: (companyId: string, from?: string, to?: string, interval = "day") => {
    const params = new URLSearchParams({ interval });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return api.get<CostTrendPoint[]>(`/companies/${companyId}/analytics/cost-trend?${params}`);
  },
};
