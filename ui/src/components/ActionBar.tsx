import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useCompany } from "../context/CompanyContext";
import { nextStepsApi, type NextStep } from "../api/next-steps";
import { Link } from "../lib/router";
import { cn } from "../lib/utils";
import { X, ArrowRight } from "lucide-react";

export function ActionBar() {
  const { selectedCompanyId } = useCompany();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const { data: steps } = useQuery({
    queryKey: ["next-steps", selectedCompanyId],
    queryFn: () => nextStepsApi.get(selectedCompanyId!),
    enabled: !!selectedCompanyId,
    refetchInterval: 30000, // refresh every 30s
  });

  const visibleSteps = (steps ?? []).filter((s) => !dismissed.has(s.id));

  if (visibleSteps.length === 0) return null;

  const dismiss = (id: string) => {
    setDismissed((prev) => new Set([...prev, id]));
  };

  return (
    <div className="space-y-2">
      {visibleSteps.slice(0, 3).map((step) => (
        <ActionBarItem key={step.id} step={step} onDismiss={() => dismiss(step.id)} />
      ))}
    </div>
  );
}

function ActionBarItem({ step, onDismiss }: { step: NextStep; onDismiss: () => void }) {
  const bgColor = step.type === "warning"
    ? "border-destructive/30 bg-destructive/5"
    : step.type === "action"
    ? "border-primary/30 bg-primary/5"
    : "border-border bg-card";

  return (
    <div className={cn("flex items-center gap-4 px-5 py-3 border-2 rounded-md", bgColor)}>
      <span className="text-2xl shrink-0">{step.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm">{step.title}</div>
        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{step.description}</p>
      </div>
      {step.actionLabel && step.actionUrl && (
        <Link
          to={step.actionUrl}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-semibold shrink-0 hover:bg-primary/90"
        >
          {step.actionLabel}
          <ArrowRight className="h-3 w-3" />
        </Link>
      )}
      {step.dismissible && (
        <button
          onClick={onDismiss}
          className="p-1.5 rounded-md hover:bg-muted text-muted-foreground shrink-0"
          title="Dismiss"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
