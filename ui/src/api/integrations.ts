import { api } from "./client";

export interface SlackIntegration {
  id?: string;
  companyId?: string;
  type: string;
  config: {
    webhookUrl?: string;
    channelId?: string;
    botToken?: string;
    signingSecret?: string;
  };
  enabled: boolean;
  events: string[];
  createdAt?: string;
  updatedAt?: string;
}

export const integrationsApi = {
  getSlack: (companyId: string) =>
    api.get<SlackIntegration>(`/companies/${companyId}/integrations/slack`),
  saveSlack: (companyId: string, data: Partial<SlackIntegration>) =>
    api.post<SlackIntegration>(`/companies/${companyId}/integrations/slack`, data),
  deleteSlack: (companyId: string) =>
    api.delete(`/companies/${companyId}/integrations/slack`),
  testSlack: (companyId: string) =>
    api.post<{ success: boolean }>(`/companies/${companyId}/integrations/slack/test`, {}),
  getWhatsapp: (companyId: string) =>
    api.get<any>(`/companies/${companyId}/integrations/whatsapp`),
  saveWhatsapp: (companyId: string, data: any) =>
    api.post<any>(`/companies/${companyId}/integrations/whatsapp`, data),
  deleteWhatsapp: (companyId: string) =>
    api.delete(`/companies/${companyId}/integrations/whatsapp`),
  testWhatsapp: (companyId: string) =>
    api.post<any>(`/companies/${companyId}/integrations/whatsapp/test`, {}),
  getEmail: (companyId: string) =>
    api.get<any>(`/companies/${companyId}/integrations/email`),
  saveEmail: (companyId: string, data: any) =>
    api.post<any>(`/companies/${companyId}/integrations/email`, data),
  deleteEmail: (companyId: string) =>
    api.delete(`/companies/${companyId}/integrations/email`),
  testEmail: (companyId: string) =>
    api.post<any>(`/companies/${companyId}/integrations/email/test`, {}),
};
