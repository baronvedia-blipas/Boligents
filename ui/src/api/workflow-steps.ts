import { api } from "./client";

export interface WorkflowStep {
  id: string;
  routineId: string;
  stepOrder: number;
  stepType: string;
  label: string;
  description: string | null;
  config: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export const STEP_TYPES = [
  { type: "assign_task", label: "Assign Task", icon: "📋", description: "Create and assign a task to an agent", color: "bg-blue-500/20 text-blue-400" },
  { type: "run_agent", label: "Run Agent", icon: "🤖", description: "Trigger an agent heartbeat", color: "bg-green-500/20 text-green-400" },
  { type: "wait_approval", label: "Wait for Approval", icon: "✋", description: "Pause until board approves", color: "bg-yellow-500/20 text-yellow-400" },
  { type: "send_notification", label: "Send Notification", icon: "🔔", description: "Send a Slack/email notification", color: "bg-purple-500/20 text-purple-400" },
  { type: "condition", label: "Condition", icon: "🔀", description: "Branch based on a condition", color: "bg-orange-500/20 text-orange-400" },
  { type: "delay", label: "Delay", icon: "⏳", description: "Wait for a specified time", color: "bg-gray-500/20 text-gray-400" },
] as const;

export const workflowStepsApi = {
  list: (routineId: string) => api.get<WorkflowStep[]>(`/routines/${routineId}/steps`),
  create: (routineId: string, data: Partial<WorkflowStep>) => api.post<WorkflowStep>(`/routines/${routineId}/steps`, data),
  update: (id: string, data: Partial<WorkflowStep>) => api.patch<WorkflowStep>(`/workflow-steps/${id}`, data),
  delete: (id: string) => api.delete(`/workflow-steps/${id}`),
  reorder: (routineId: string, stepIds: string[]) => api.post<WorkflowStep[]>(`/routines/${routineId}/steps/reorder`, { stepIds }),
};
