import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, useMemo } from "react";
import { useBreadcrumbs } from "../context/BreadcrumbContext";
import { useCompany } from "../context/CompanyContext";
import { analyticsApi } from "../api/analytics";
import type { AgentProductivity, AgentRunMetrics, AgentCostMetrics } from "../api/analytics";
import { cn } from "../lib/utils";
import { Clock, CheckCircle2, DollarSign, Zap, TrendingUp, Users, FileText } from "lucide-react";

type DatePreset = "7d" | "30d" | "90d" | "all";

function getDateRange(preset: DatePreset) {
  if (preset === "all") return {};
  const now = new Date();
  const days = preset === "7d" ? 7 : preset === "30d" ? 30 : 90;
  const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return { from: from.toISOString(), to: now.toISOString() };
}

export function Analytics() {
  const { selectedCompanyId } = useCompany();
  const { setBreadcrumbs } = useBreadcrumbs();
  const [preset, setPreset] = useState<DatePreset>("30d");

  useEffect(() => {
    setBreadcrumbs([{ label: "Analytics" }]);
  }, [setBreadcrumbs]);

  const range = useMemo(() => getDateRange(preset), [preset]);

  const { data: summary, isLoading } = useQuery({
    queryKey: ["analytics", "summary", selectedCompanyId, preset],
    queryFn: () => analyticsApi.summary(selectedCompanyId!, range.from, range.to),
    enabled: !!selectedCompanyId,
  });

  const { data: velocity } = useQuery({
    queryKey: ["analytics", "velocity", selectedCompanyId, preset],
    queryFn: () => analyticsApi.velocity(selectedCompanyId!, range.from, range.to, "day"),
    enabled: !!selectedCompanyId,
  });

  const { data: costTrend } = useQuery({
    queryKey: ["analytics", "cost-trend", selectedCompanyId, preset],
    queryFn: () => analyticsApi.costTrend(selectedCompanyId!, range.from, range.to, "day"),
    enabled: !!selectedCompanyId,
  });

  if (isLoading || !summary) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-muted-foreground">Loading analytics...</div>
      </div>
    );
  }

  const { productivity, runs, costEfficiency } = summary;

  // Find max velocity for chart scaling
  const maxVelocity = Math.max(...(velocity ?? []).map((v) => v.count), 1);
  const maxCost = Math.max(...(costTrend ?? []).map((c) => c.costDollars), 0.01);

  // Merge agent data from all sources
  const agentTable = mergeAgentData(productivity.byAgent, runs.byAgent, costEfficiency.byAgent);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-muted-foreground text-sm mt-1">Business metrics and agent productivity</p>
        </div>
        <div className="flex items-center gap-3">
        <a
          href={`/api/companies/${selectedCompanyId}/analytics/export?${range.from ? `from=${range.from}` : ""}${range.to ? `&to=${range.to}` : ""}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md border-2 border-border text-sm font-semibold hover:bg-muted"
        >
          <FileText className="h-4 w-4" />
          Export Report
        </a>
        {/* Date range selector */}
        <div className="flex items-center gap-1 bg-secondary rounded-lg p-1">
          {(["7d", "30d", "90d", "all"] as DatePreset[]).map((p) => (
            <button
              key={p}
              onClick={() => setPreset(p)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                p === preset ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {p === "all" ? "All Time" : `Last ${p}`}
            </button>
          ))}
        </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={Clock}
          label="Avg Resolution Time"
          value={`${productivity.avgResolutionTimeHours}h`}
          description={`${productivity.avgTimeToStartHours}h avg time to start`}
        />
        <KpiCard
          icon={CheckCircle2}
          label="Run Success Rate"
          value={`${runs.successRate}%`}
          description={`${runs.succeeded}/${runs.total} runs`}
          valueColor={runs.successRate >= 80 ? "text-green-500" : runs.successRate >= 50 ? "text-yellow-500" : "text-red-500"}
        />
        <KpiCard
          icon={DollarSign}
          label="Cost per Issue"
          value={`$${costEfficiency.costPerIssueDollars.toFixed(2)}`}
          description={`$${costEfficiency.totalCostDollars.toFixed(2)} total`}
        />
        <KpiCard
          icon={TrendingUp}
          label="Issues Completed"
          value={String(productivity.issuesCompleted)}
          description={`${runs.avgDurationMinutes}min avg run`}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Velocity Chart */}
        <div className="rounded-lg border border-border bg-card p-5">
          <h3 className="font-semibold mb-1">Issue Velocity</h3>
          <p className="text-xs text-muted-foreground mb-4">Issues completed per day</p>
          {velocity && velocity.length > 0 ? (
            <div className="flex items-end gap-1 h-32">
              {velocity.map((v) => (
                <div key={v.period} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-muted-foreground">{v.count}</span>
                  <div
                    className="w-full bg-primary rounded-sm min-h-[2px] transition-all"
                    style={{ height: `${(v.count / maxVelocity) * 100}%` }}
                  />
                  <span className="text-[9px] text-muted-foreground truncate w-full text-center">
                    {new Date(v.period).toLocaleDateString("es", { day: "numeric", month: "short" })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">No data</div>
          )}
        </div>

        {/* Cost Trend Chart */}
        <div className="rounded-lg border border-border bg-card p-5">
          <h3 className="font-semibold mb-1">Cost Trend</h3>
          <p className="text-xs text-muted-foreground mb-4">Daily spending ($)</p>
          {costTrend && costTrend.length > 0 ? (
            <div className="flex items-end gap-1 h-32">
              {costTrend.map((c) => (
                <div key={c.period} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-muted-foreground">${c.costDollars.toFixed(2)}</span>
                  <div
                    className="w-full bg-accent rounded-sm min-h-[2px] transition-all"
                    style={{ height: `${(c.costDollars / maxCost) * 100}%` }}
                  />
                  <span className="text-[9px] text-muted-foreground truncate w-full text-center">
                    {new Date(c.period).toLocaleDateString("es", { day: "numeric", month: "short" })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">No data</div>
          )}
        </div>
      </div>

      {/* Agent Productivity Table */}
      <div className="rounded-lg border border-border bg-card">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="font-semibold flex items-center gap-2">
            <Users className="h-4 w-4" />
            Agent Productivity
          </h3>
        </div>
        {agentTable.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="text-left px-5 py-3 font-medium">Agent</th>
                  <th className="text-right px-3 py-3 font-medium">Issues</th>
                  <th className="text-right px-3 py-3 font-medium">Avg Time</th>
                  <th className="text-right px-3 py-3 font-medium">Runs</th>
                  <th className="text-right px-3 py-3 font-medium">Success</th>
                  <th className="text-right px-3 py-3 font-medium">Cost</th>
                  <th className="text-right px-5 py-3 font-medium">ROI</th>
                </tr>
              </thead>
              <tbody>
                {agentTable.map((agent) => (
                  <tr key={agent.agentId} className="border-b border-border last:border-0 hover:bg-muted/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{agent.icon || "\u{1F916}"}</span>
                        <span className="font-medium">{agent.name || "Unknown"}</span>
                      </div>
                    </td>
                    <td className="text-right px-3 py-3">{agent.resolved}</td>
                    <td className="text-right px-3 py-3">{agent.avgResolutionHours.toFixed(1)}h</td>
                    <td className="text-right px-3 py-3">{agent.totalRuns}</td>
                    <td className="text-right px-3 py-3">
                      <span className={cn(
                        agent.successRate >= 80 ? "text-green-500" : agent.successRate >= 50 ? "text-yellow-500" : "text-red-500"
                      )}>
                        {agent.successRate}%
                      </span>
                    </td>
                    <td className="text-right px-3 py-3">${agent.costDollars.toFixed(2)}</td>
                    <td className="text-right px-5 py-3 font-medium">
                      {agent.roi.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-muted-foreground">No agent data available</div>
        )}
      </div>

      {/* Token Efficiency */}
      <div className="rounded-lg border border-border bg-card p-5">
        <h3 className="font-semibold mb-1 flex items-center gap-2">
          <Zap className="h-4 w-4" />
          Token Efficiency
        </h3>
        <p className="text-xs text-muted-foreground mb-4">Output/Input ratio per agent</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold">{formatTokens(costEfficiency.totalInputTokens)}</div>
            <div className="text-xs text-muted-foreground">Input Tokens</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{formatTokens(costEfficiency.totalOutputTokens)}</div>
            <div className="text-xs text-muted-foreground">Output Tokens</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{formatTokens(costEfficiency.totalCachedTokens)}</div>
            <div className="text-xs text-muted-foreground">Cached Tokens</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{costEfficiency.tokenEfficiency.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">Output/Input Ratio</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// KPI Card component
function KpiCard({ icon: Icon, label, value, description, valueColor }: {
  icon: any;
  label: string;
  value: string;
  description: string;
  valueColor?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-center gap-2 text-muted-foreground mb-2">
        <Icon className="h-4 w-4" />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <div className={cn("text-2xl font-bold", valueColor)}>{value}</div>
      <p className="text-xs text-muted-foreground mt-1">{description}</p>
    </div>
  );
}

interface MergedAgent {
  agentId: string;
  name: string | null;
  icon: string | null;
  resolved: number;
  avgResolutionHours: number;
  totalRuns: number;
  successRate: number;
  costDollars: number;
  roi: number;
}

// Merge agent data from productivity, runs, and cost sources
function mergeAgentData(
  productivity: AgentProductivity[],
  runs: AgentRunMetrics[],
  costs: AgentCostMetrics[],
): MergedAgent[] {
  const map = new Map<string, MergedAgent>();

  for (const p of productivity) {
    map.set(p.agentId, {
      agentId: p.agentId,
      name: p.agentName,
      icon: p.agentIcon,
      resolved: p.resolved,
      avgResolutionHours: p.avgResolutionHours,
      totalRuns: 0,
      successRate: 0,
      costDollars: 0,
      roi: 0,
    });
  }

  for (const r of runs) {
    const existing = map.get(r.agentId) || {
      agentId: r.agentId,
      name: r.agentName,
      icon: r.agentIcon,
      resolved: 0,
      avgResolutionHours: 0,
      costDollars: 0,
      roi: 0,
      totalRuns: 0,
      successRate: 0,
    };
    existing.totalRuns = r.total;
    existing.successRate = r.successRate;
    existing.name = existing.name || r.agentName;
    existing.icon = existing.icon || r.agentIcon;
    map.set(r.agentId, existing);
  }

  for (const c of costs) {
    const existing = map.get(c.agentId) || {
      agentId: c.agentId,
      name: c.agentName,
      icon: c.agentIcon,
      resolved: 0,
      avgResolutionHours: 0,
      totalRuns: 0,
      successRate: 0,
      roi: 0,
      costDollars: 0,
    };
    existing.costDollars = c.costDollars;
    existing.name = existing.name || c.agentName;
    existing.icon = existing.icon || c.agentIcon;
    map.set(c.agentId, existing);
  }

  // Calculate ROI: issues resolved per dollar spent
  for (const [, agent] of map) {
    agent.roi = agent.costDollars > 0 ? agent.resolved / agent.costDollars : 0;
  }

  return Array.from(map.values()).sort((a, b) => b.resolved - a.resolved);
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
