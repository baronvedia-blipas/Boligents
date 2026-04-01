import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Db } from "@boligents/db";
import { agents } from "@boligents/db";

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

export function marketplaceService(db: Db) {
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

  async function installTeam(slug: string, companyId: string, adapterType: string = "claude_local", model: string = "claude-sonnet-4-6") {
    const team = await getTeam(slug);
    if (!team) throw new Error("Team template not found");

    // Read .paperclip.yaml for adapter configs
    const teamPath = path.join(teamsDir(), slug);
    let yamlConfig: Record<string, any> = {};
    try {
      const yamlContent = await fs.readFile(path.join(teamPath, ".paperclip.yaml"), "utf-8");
      yamlConfig = parseSimpleYaml(yamlContent);
    } catch { /* no yaml config */ }

    // Sort agents: CEO first, then those reporting to CEO, etc.
    const sorted = sortAgentsByHierarchy(team.agents);

    // Create agents in order, tracking slug -> id mapping
    const slugToId = new Map<string, string>();
    const created: Array<{ id: string; name: string; role: string }> = [];

    for (const agent of sorted) {
      const reportsToId = agent.reportsTo ? slugToId.get(agent.reportsTo) ?? null : null;

      // Get adapter config for this agent from yaml
      const agentYamlConfig = yamlConfig?.agents?.[agent.slug] ?? {};
      const budgetCents = agentYamlConfig.budgetMonthlyCents ?? 0;

      const row = await db
        .insert(agents)
        .values({
          companyId,
          name: agent.name,
          role: agent.role as any,
          title: agent.title,
          icon: agent.icon,
          capabilities: agent.capabilities,
          reportsTo: reportsToId,
          status: "idle",
          adapterType: agentYamlConfig.adapterType ?? adapterType,
          adapterConfig: {
            model: agentYamlConfig?.adapterConfig?.model ?? model,
            maxTurnsPerRun: agentYamlConfig?.adapterConfig?.maxTurnsPerRun ?? 200,
            dangerouslySkipPermissions: true,
          },
          budgetMonthlyCents: budgetCents,
        })
        .returning()
        .then((rows) => rows[0]);

      slugToId.set(agent.slug, row.id);
      created.push({ id: row.id, name: row.name, role: row.role });
    }

    return { companyId, teamSlug: slug, teamName: team.name, agentsCreated: created };
  }

  function sortAgentsByHierarchy(agentList: MarketplaceTeamAgent[]): MarketplaceTeamAgent[] {
    const result: MarketplaceTeamAgent[] = [];
    const remaining = [...agentList];
    const added = new Set<string>();

    // First pass: add agents with no reportsTo (CEO)
    for (const agent of remaining) {
      if (!agent.reportsTo) {
        result.push(agent);
        added.add(agent.slug);
      }
    }

    // Subsequent passes: add agents whose manager is already added
    let maxIterations = agentList.length;
    while (result.length < agentList.length && maxIterations-- > 0) {
      for (const agent of remaining) {
        if (!added.has(agent.slug) && agent.reportsTo && added.has(agent.reportsTo)) {
          result.push(agent);
          added.add(agent.slug);
        }
      }
    }

    // Add any remaining (orphans)
    for (const agent of remaining) {
      if (!added.has(agent.slug)) {
        result.push(agent);
      }
    }

    return result;
  }

  // Simple YAML parser for .paperclip.yaml (nested objects)
  function parseSimpleYaml(content: string): Record<string, any> {
    const result: Record<string, any> = {};
    const lines = content.split("\n");
    const stack: Array<{ indent: number; obj: any; key: string }> = [{ indent: -1, obj: result, key: "" }];

    for (const line of lines) {
      if (line.trim() === "" || line.trim().startsWith("#")) continue;

      const indent = line.search(/\S/);
      const trimmed = line.trim();

      // Pop stack to find parent at correct indent
      while (stack.length > 1 && stack[stack.length - 1]!.indent >= indent) {
        stack.pop();
      }

      const parent = stack[stack.length - 1]!.obj;
      const match = trimmed.match(/^([\w-]+)\s*:\s*(.*)$/);
      if (!match) continue;

      const [, key, rawValue] = match;
      const value = rawValue!.trim();

      if (value === "" || value === "|") {
        // Nested object
        parent[key!] = {};
        stack.push({ indent, obj: parent[key!], key: key! });
      } else if (value === "true") {
        parent[key!] = true;
      } else if (value === "false") {
        parent[key!] = false;
      } else if (/^\d+$/.test(value)) {
        parent[key!] = parseInt(value, 10);
      } else {
        parent[key!] = value;
      }
    }

    return result;
  }

  return {
    listTeams,
    getTeam,
    getTeamPath,
    installTeam,
  };
}
