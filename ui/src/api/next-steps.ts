import { api } from "./client";

export interface NextStep {
  id: string;
  priority: number;
  type: "action" | "info" | "warning";
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionUrl?: string;
  dismissible: boolean;
}

export const nextStepsApi = {
  get: (companyId: string) => api.get<NextStep[]>(`/companies/${companyId}/next-steps`),
};
