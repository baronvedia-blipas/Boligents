import { api } from "./client";

export interface MarketplaceTeam {
  slug: string;
  name: string;
  description: string;
  icon: string;
  tags: string[];
  version: string;
  agentCount: number;
  agents: MarketplaceTeamAgent[];
}

export interface MarketplaceTeamAgent {
  slug: string;
  name: string;
  role: string;
  title: string;
  icon: string;
  capabilities: string;
  reportsTo: string | null;
  skills: string[];
}

export interface InstallTeamRequest {
  companyId: string;
  adapterType?: string;
  model?: string;
}

export interface InstallTeamResult {
  companyId: string;
  teamSlug: string;
  teamName: string;
  agentsCreated: Array<{ id: string; name: string; role: string }>;
}

export const marketplaceApi = {
  listTeams: () => api.get<MarketplaceTeam[]>("/marketplace/teams"),
  getTeam: (slug: string) => api.get<MarketplaceTeam & { localPath: string }>(`/marketplace/teams/${slug}`),
  installTeam: (slug: string, data: InstallTeamRequest) =>
    api.post<InstallTeamResult>(`/marketplace/teams/${slug}/install`, data),
};
