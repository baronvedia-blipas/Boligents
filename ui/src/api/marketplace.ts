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

export const marketplaceApi = {
  listTeams: () => api.get<MarketplaceTeam[]>("/marketplace/teams"),
  getTeam: (slug: string) => api.get<MarketplaceTeam & { localPath: string }>(`/marketplace/teams/${slug}`),
};
