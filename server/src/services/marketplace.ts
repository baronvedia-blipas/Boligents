import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface MarketplaceTeam {
  slug: string;
  name: string;
  description: string;
  icon: string;
  tags: string[];
  version: string;
  agentCount: number;
  agents: MarketplaceTeamAgent[];
}

interface MarketplaceTeamAgent {
  slug: string;
  name: string;
  role: string;
  title: string;
  icon: string;
  capabilities: string;
  reportsTo: string | null;
  skills: string[];
}

export function marketplaceService() {
  // Resolve teams directory (go up from server/src to project root)
  function teamsDir(): string {
    return path.resolve(__dirname, "..", "..", "..", "teams");
  }

  function parseFrontmatter(content: string): Record<string, unknown> {
    const match = content.match(/^---\n([\s\S]*?)\n---/);
    if (!match) return {};
    const yaml = match[1];
    const result: Record<string, unknown> = {};
    // Simple YAML parser for flat + array values
    let currentKey = "";
    for (const line of yaml.split("\n")) {
      const kvMatch = line.match(/^(\w[\w-]*)\s*:\s*(.*)$/);
      if (kvMatch) {
        const [, key, rawValue] = kvMatch;
        const value = rawValue.trim();
        if (value === "" || value === "|" || value === ">") {
          currentKey = key;
          result[key] = "";
        } else if (value.startsWith("[") || value.startsWith("{")) {
          try { result[key] = JSON.parse(value); } catch { result[key] = value; }
        } else if (value.startsWith('"') && value.endsWith('"')) {
          result[key] = value.slice(1, -1);
        } else {
          result[key] = value;
        }
        currentKey = key;
      } else if (line.match(/^\s+-\s+(.+)$/)) {
        const itemMatch = line.match(/^\s+-\s+(.+)$/);
        if (itemMatch && currentKey) {
          if (!Array.isArray(result[currentKey])) result[currentKey] = [];
          (result[currentKey] as string[]).push(itemMatch[1].trim());
        }
      }
    }
    return result;
  }

  async function listTeams(): Promise<MarketplaceTeam[]> {
    const dir = teamsDir();
    let entries: string[];
    try {
      entries = await fs.readdir(dir);
    } catch {
      return [];
    }

    const teams: MarketplaceTeam[] = [];
    for (const entry of entries) {
      const teamPath = path.join(dir, entry);
      const stat = await fs.stat(teamPath);
      if (!stat.isDirectory()) continue;

      const companyMdPath = path.join(teamPath, "COMPANY.md");
      try {
        const content = await fs.readFile(companyMdPath, "utf-8");
        const meta = parseFrontmatter(content);
        const agents = await listTeamAgents(teamPath);

        teams.push({
          slug: entry,
          name: (meta.name as string) || entry,
          description: (meta.description as string) || "",
          icon: (meta.icon as string) || "📦",
          tags: (meta.tags as string[]) || [],
          version: (meta.version as string) || "1.0.0",
          agentCount: agents.length,
          agents,
        });
      } catch {
        // Skip directories without COMPANY.md
      }
    }
    return teams;
  }

  async function listTeamAgents(teamPath: string): Promise<MarketplaceTeamAgent[]> {
    const agentsDir = path.join(teamPath, "agents");
    let entries: string[];
    try {
      entries = await fs.readdir(agentsDir);
    } catch {
      return [];
    }

    const agents: MarketplaceTeamAgent[] = [];
    for (const entry of entries) {
      const agentPath = path.join(agentsDir, entry);
      const stat = await fs.stat(agentPath);
      if (!stat.isDirectory()) continue;

      const agentMdPath = path.join(agentPath, "AGENT.md");
      try {
        const content = await fs.readFile(agentMdPath, "utf-8");
        const meta = parseFrontmatter(content);
        agents.push({
          slug: (meta.slug as string) || entry,
          name: (meta.name as string) || entry,
          role: (meta.role as string) || "agent",
          title: (meta.title as string) || "",
          icon: (meta.icon as string) || "🤖",
          capabilities: (meta.capabilities as string) || "",
          reportsTo: (meta.reportsTo as string) || null,
          skills: (meta.skills as string[]) || [],
        });
      } catch {
        // Skip agents without AGENT.md
      }
    }
    return agents;
  }

  async function getTeam(slug: string): Promise<MarketplaceTeam | null> {
    const teams = await listTeams();
    return teams.find((t) => t.slug === slug) ?? null;
  }

  async function getTeamPath(slug: string): Promise<string | null> {
    const teamPath = path.join(teamsDir(), slug);
    try {
      await fs.stat(path.join(teamPath, "COMPANY.md"));
      return teamPath;
    } catch {
      return null;
    }
  }

  return {
    listTeams,
    getTeam,
    getTeamPath,
  };
}
