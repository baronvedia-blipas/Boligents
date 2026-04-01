import { useQuery } from "@tanstack/react-query";
import { useCompany } from "../context/CompanyContext";
import { agentsApi } from "../api/agents";
import { queryKeys } from "../lib/queryKeys";
import { cn } from "../lib/utils";
import { AlertTriangle } from "lucide-react";

interface AgentWithBudget {
  id: string;
  name: string;
  budgetMonthlyCents?: number;
  spentMonthlyCents?: number;
}

export function BudgetWarnings() {
  const { selectedCompanyId } = useCompany();

  const { data: agents } = useQuery({
    queryKey: queryKeys.agents.list(selectedCompanyId!),
    queryFn: () => agentsApi.list(selectedCompanyId!),
    enabled: !!selectedCompanyId,
  });

  if (!agents) return null;

  const warnings = (agents as AgentWithBudget[]).filter((a) => {
    if (!a.budgetMonthlyCents || a.budgetMonthlyCents === 0) return false;
    if (!a.spentMonthlyCents) return false;
    const usage = a.spentMonthlyCents / a.budgetMonthlyCents;
    return usage >= 0.8; // 80% or more
  });

  if (warnings.length === 0) return null;

  return (
    <div className="space-y-2">
      {warnings.map((agent) => {
        const percent = Math.round(((agent.spentMonthlyCents ?? 0) / (agent.budgetMonthlyCents ?? 1)) * 100);
        const isOver = percent >= 100;
        return (
          <div
            key={agent.id}
            className={cn(
              "flex items-center gap-3 px-4 py-2.5 rounded-md border-2",
              isOver ? "border-destructive/40 bg-destructive/5" : "border-yellow-500/30 bg-yellow-500/5"
            )}
          >
            <AlertTriangle className={cn("h-4 w-4 shrink-0", isOver ? "text-destructive" : "text-yellow-500")} />
            <div className="flex-1 min-w-0">
              <span className="text-sm font-semibold">{agent.name}</span>
              <span className="text-xs text-muted-foreground ml-2">
                {isOver ? `Over budget (${percent}%)` : `${percent}% of budget used`}
              </span>
            </div>
            <div className="text-xs font-medium text-muted-foreground">
              ${((agent.spentMonthlyCents ?? 0) / 100).toFixed(2)} / ${((agent.budgetMonthlyCents ?? 0) / 100).toFixed(2)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
