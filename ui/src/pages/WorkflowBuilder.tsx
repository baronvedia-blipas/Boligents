import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useBreadcrumbs } from "../context/BreadcrumbContext";
import { workflowStepsApi, STEP_TYPES, type WorkflowStep } from "../api/workflow-steps";
import { Link } from "../lib/router";
import { cn } from "../lib/utils";
import { ArrowLeft, Plus, Trash2, GripVertical, ArrowDown, Edit2, X, Check } from "lucide-react";

export function WorkflowBuilder() {
  const { routineId } = useParams<{ routineId: string }>();
  const { setBreadcrumbs } = useBreadcrumbs();
  const queryClient = useQueryClient();
  const [addingAtIndex, setAddingAtIndex] = useState<number | null>(null);
  const [editingStep, setEditingStep] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editDescription, setEditDescription] = useState("");

  useEffect(() => {
    setBreadcrumbs([
      { label: "Routines", href: "/routines" },
      { label: "Workflow Builder" },
    ]);
  }, [setBreadcrumbs]);

  const { data: steps, isLoading } = useQuery({
    queryKey: ["workflow-steps", routineId],
    queryFn: () => workflowStepsApi.list(routineId!),
    enabled: !!routineId,
  });

  const createMutation = useMutation({
    mutationFn: (data: { stepType: string; label: string; description?: string; stepOrder: number }) =>
      workflowStepsApi.create(routineId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workflow-steps", routineId] });
      setAddingAtIndex(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<WorkflowStep> }) =>
      workflowStepsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workflow-steps", routineId] });
      setEditingStep(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => workflowStepsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workflow-steps", routineId] }),
  });

  const handleAddStep = (stepType: typeof STEP_TYPES[number], atIndex: number) => {
    createMutation.mutate({
      stepType: stepType.type,
      label: stepType.label,
      description: stepType.description,
      stepOrder: atIndex,
    });
  };

  const startEdit = (step: WorkflowStep) => {
    setEditingStep(step.id);
    setEditLabel(step.label);
    setEditDescription(step.description || "");
  };

  const saveEdit = (id: string) => {
    updateMutation.mutate({ id, data: { label: editLabel, description: editDescription || null } });
  };

  if (isLoading) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground">Loading workflow...</div>;
  }

  const sortedSteps = [...(steps ?? [])].sort((a, b) => a.stepOrder - b.stepOrder);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link to={`/routines/${routineId}`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-3">
          <ArrowLeft className="h-4 w-4" />
          Back to Routine
        </Link>
        <h1 className="text-2xl font-bold">Workflow Builder</h1>
        <p className="text-sm text-muted-foreground mt-1">Define the steps your routine executes in order.</p>
      </div>

      {/* Trigger indicator */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary/10 border-2 border-primary/30 text-sm font-semibold text-primary">
          ⚡ Trigger Fires
        </div>
      </div>

      {/* Connector */}
      <div className="flex justify-center">
        <div className="w-0.5 h-6 bg-border" />
      </div>

      {/* Add step at top */}
      <AddStepButton index={0} addingAtIndex={addingAtIndex} setAddingAtIndex={setAddingAtIndex} onAdd={handleAddStep} />

      {/* Steps */}
      {sortedSteps.map((step, i) => {
        const typeInfo = STEP_TYPES.find((t) => t.type === step.stepType);
        return (
          <div key={step.id}>
            {/* Connector line */}
            {i > 0 && (
              <div className="flex justify-center py-1">
                <div className="flex flex-col items-center">
                  <div className="w-0.5 h-4 bg-border" />
                  <ArrowDown className="h-3 w-3 text-muted-foreground" />
                </div>
              </div>
            )}

            {/* Step card */}
            <div className={cn(
              "border-2 rounded-md p-4 relative group",
              editingStep === step.id ? "border-primary" : "border-border hover:border-muted-foreground/50"
            )}>
              {editingStep === step.id ? (
                /* Edit mode */
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{typeInfo?.icon || "📦"}</span>
                    <input
                      value={editLabel}
                      onChange={(e) => setEditLabel(e.target.value)}
                      className="flex-1 px-2 py-1 border-2 border-border rounded-md bg-background text-sm font-semibold focus:border-primary outline-none"
                    />
                  </div>
                  <textarea
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Step description..."
                    rows={2}
                    className="w-full px-2 py-1 border-2 border-border rounded-md bg-background text-sm resize-none focus:border-primary outline-none"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => saveEdit(step.id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold">
                      <Check className="h-3 w-3" /> Save
                    </button>
                    <button onClick={() => setEditingStep(null)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border-2 border-border text-xs font-medium">
                      <X className="h-3 w-3" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                /* View mode */
                <div className="flex items-start gap-3">
                  <div className={cn("flex items-center justify-center h-10 w-10 rounded-md text-lg shrink-0", typeInfo?.color || "bg-muted")}>
                    {typeInfo?.icon || "📦"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm">{step.label}</div>
                    {step.description && <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>}
                    <span className={cn("inline-block mt-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm", typeInfo?.color || "bg-muted text-muted-foreground")}>
                      {typeInfo?.label || step.stepType}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                    <button onClick={() => startEdit(step)} className="p-1.5 rounded-md hover:bg-muted" title="Edit">
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => deleteMutation.mutate(step.id)} className="p-1.5 rounded-md hover:bg-destructive/20 text-destructive" title="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Add step after this one */}
            <div className="flex justify-center py-1">
              <div className="w-0.5 h-4 bg-border" />
            </div>
            <AddStepButton index={i + 1} addingAtIndex={addingAtIndex} setAddingAtIndex={setAddingAtIndex} onAdd={handleAddStep} />
          </div>
        );
      })}

      {sortedSteps.length === 0 && addingAtIndex === null && (
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm">No steps defined yet.</p>
          <p className="text-xs mt-1">Click the + button above to add your first step.</p>
        </div>
      )}

      {/* End indicator */}
      {sortedSteps.length > 0 && (
        <>
          <div className="flex justify-center">
            <div className="w-0.5 h-4 bg-border" />
          </div>
          <div className="flex justify-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-muted border-2 border-border text-sm font-semibold text-muted-foreground">
              ✅ Complete
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function AddStepButton({
  index,
  addingAtIndex,
  setAddingAtIndex,
  onAdd,
}: {
  index: number;
  addingAtIndex: number | null;
  setAddingAtIndex: (i: number | null) => void;
  onAdd: (type: typeof STEP_TYPES[number], index: number) => void;
}) {
  if (addingAtIndex === index) {
    return (
      <div className="border-2 border-dashed border-primary/50 rounded-md p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Choose Step Type</span>
          <button onClick={() => setAddingAtIndex(null)} className="p-1 rounded-md hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {STEP_TYPES.map((stepType) => (
            <button
              key={stepType.type}
              onClick={() => onAdd(stepType, index)}
              className="flex items-center gap-2 p-3 rounded-md border-2 border-border hover:border-primary/50 text-left"
            >
              <span className="text-xl">{stepType.icon}</span>
              <div>
                <div className="text-sm font-semibold">{stepType.label}</div>
                <div className="text-[10px] text-muted-foreground">{stepType.description}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center">
      <button
        onClick={() => setAddingAtIndex(index)}
        className="inline-flex items-center justify-center h-8 w-8 rounded-full border-2 border-dashed border-border hover:border-primary text-muted-foreground hover:text-primary"
        title="Add step"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
