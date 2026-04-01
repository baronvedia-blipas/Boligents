import { Plus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/lib/router";
import { Button } from "@/components/ui/button";
import { cn } from "../lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  /** Single-line message (legacy) or short title */
  message?: string;
  /** Bold title displayed above the description */
  title?: string;
  /** Longer explanation shown below the title */
  description?: string;
  /** Button label (used with onAction or actionUrl) */
  action?: string;
  actionLabel?: string;
  actionUrl?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  message,
  title,
  description,
  action,
  actionLabel,
  actionUrl,
  onAction,
  className,
}: EmptyStateProps) {
  const buttonLabel = actionLabel ?? action;

  return (
    <div className={cn("flex flex-col items-center justify-center py-16 px-6 text-center", className)}>
      <div className="flex items-center justify-center h-16 w-16 rounded-full bg-muted mb-4">
        <Icon className="h-7 w-7 text-muted-foreground" />
      </div>
      {title && <h3 className="text-lg font-bold mb-1">{title}</h3>}
      {(message || description) && (
        <p className="text-sm text-muted-foreground max-w-md mb-4">{description ?? message}</p>
      )}
      {buttonLabel && actionUrl && (
        <Link
          to={actionUrl}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary text-primary-foreground text-sm font-semibold"
        >
          {buttonLabel}
        </Link>
      )}
      {buttonLabel && onAction && !actionUrl && (
        <Button onClick={onAction}>
          <Plus className="h-4 w-4 mr-1.5" />
          {buttonLabel}
        </Button>
      )}
    </div>
  );
}
