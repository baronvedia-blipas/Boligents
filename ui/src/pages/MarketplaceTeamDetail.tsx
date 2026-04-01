import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useBreadcrumbs } from "../context/BreadcrumbContext";
import { useCompany } from "../context/CompanyContext";
import { marketplaceApi } from "../api/marketplace";
import { Link, useNavigate } from "../lib/router";
import { cn } from "../lib/utils";
import { ArrowLeft, Users, Boxes, ChevronRight, Download, CheckCircle2 } from "lucide-react";

export function MarketplaceTeamDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { setBreadcrumbs } = useBreadcrumbs();
  const { selectedCompanyId } = useCompany();
  const navigate = useNavigate();

  const [showInstall, setShowInstall] = useState(false);
  const [adapterType, setAdapterType] = useState("claude_local");
  const [model, setModel] = useState("claude-sonnet-4-6");

  const { data: team, isLoading } = useQuery({
    queryKey: ["marketplace", "teams", slug],
    queryFn: () => marketplaceApi.getTeam(slug!),
    enabled: !!slug,
  });

  const installMutation = useMutation({
    mutationFn: () => marketplaceApi.installTeam(slug!, {
      companyId: selectedCompanyId!,
      adapterType,
      model,
    }),
    onSuccess: () => {
      setTimeout(() => navigate("/agents"), 1500);
    },
  });

  useEffect(() => {
    if (team) {
      setBreadcrumbs([
        { label: "Marketplace", href: "/marketplace" },
        { label: team.name },
      ]);
    }
  }, [team, setBreadcrumbs]);

  if (isLoading || !team) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  // Build org tree
  const ceo = team.agents.find((a) => !a.reportsTo || a.role === "ceo");
  const getReports = (slug: string) => team.agents.filter((a) => a.reportsTo === slug);

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div>
        <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4" />
          Back to Marketplace
        </Link>

        <div className="flex items-start gap-4">
          <span className="text-5xl">{team.icon}</span>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{team.name}</h1>
            <p className="text-muted-foreground mt-1">{team.description}</p>
            <div className="flex items-center gap-4 mt-3">
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                {team.agentCount} agents
              </div>
              <span className="text-xs text-muted-foreground">v{team.version}</span>
              <div className="flex gap-1.5">
                {team.tags.map((tag) => (
                  <span key={tag} className="px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground text-xs">{tag}</span>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowInstall(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90"
          >
            <Download className="h-4 w-4" />
            Install Team
          </button>
        </div>
      </div>

      {/* Org Chart */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="font-semibold mb-4">Organization Structure</h2>
        {ceo && (
          <div className="space-y-2">
            <OrgNode agent={ceo} getReports={getReports} level={0} />
          </div>
        )}
      </div>

      {/* Agents Table */}
      <div className="rounded-lg border border-border bg-card">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-semibold">Agents ({team.agentCount})</h2>
        </div>
        <div className="divide-y divide-border">
          {team.agents.map((agent) => (
            <div key={agent.slug} className="px-6 py-4 flex items-start gap-4">
              <span className="text-2xl">{agent.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{agent.name}</span>
                  <span className="text-xs text-muted-foreground px-2 py-0.5 rounded-full bg-secondary">{agent.role}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">{agent.title}</p>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{agent.capabilities}</p>
                {agent.skills.length > 0 && (
                  <div className="flex items-center gap-1 mt-2 flex-wrap">
                    <Boxes className="h-3 w-3 text-muted-foreground" />
                    {agent.skills.map((skill) => (
                      <span key={skill} className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{skill}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showInstall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card border-2 border-border rounded-md p-6 w-full max-w-md space-y-4">
            {installMutation.isSuccess ? (
              <>
                <div className="text-center space-y-2">
                  <CheckCircle2 className="h-12 w-12 text-primary mx-auto" />
                  <h3 className="text-lg font-bold">Team Installed!</h3>
                  <p className="text-sm text-muted-foreground">
                    {installMutation.data?.agentsCreated.length} agents created. Redirecting...
                  </p>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-lg font-bold">Install {team.name}</h3>
                <p className="text-sm text-muted-foreground">
                  This will create {team.agentCount} agents in your company.
                </p>

                <div>
                  <label className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Adapter</label>
                  <select
                    value={adapterType}
                    onChange={(e) => setAdapterType(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-md border-2 border-border bg-background text-sm font-medium"
                  >
                    <option value="claude_local">Claude Code</option>
                    <option value="codex_local">Codex</option>
                    <option value="gemini_local">Gemini CLI</option>
                    <option value="hermes_local">Hermes Agent</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Model</label>
                  <select
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-md border-2 border-border bg-background text-sm font-medium"
                  >
                    <option value="claude-sonnet-4-6">Claude Sonnet 4.6</option>
                    <option value="claude-opus-4-6">Claude Opus 4.6</option>
                    <option value="claude-haiku-4-5">Claude Haiku 4.5</option>
                  </select>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => installMutation.mutate()}
                    disabled={installMutation.isPending}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-50"
                  >
                    {installMutation.isPending ? "Installing..." : `Install ${team.agentCount} Agents`}
                  </button>
                  <button
                    onClick={() => setShowInstall(false)}
                    disabled={installMutation.isPending}
                    className="px-4 py-2.5 rounded-md border-2 border-border text-sm font-medium disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>

                {installMutation.isError && (
                  <p className="text-sm text-destructive">
                    Failed to install team. Please try again.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function OrgNode({
  agent,
  getReports,
  level,
}: {
  agent: { slug: string; name: string; icon: string; title: string };
  getReports: (slug: string) => typeof agent[];
  level: number;
}) {
  const reports = getReports(agent.slug);
  return (
    <div style={{ marginLeft: level * 32 }}>
      <div className="flex items-center gap-2 py-1.5">
        {level > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
        <span className="text-lg">{agent.icon}</span>
        <span className="font-medium text-sm">{agent.name}</span>
        <span className="text-xs text-muted-foreground">- {agent.title}</span>
      </div>
      {reports.map((r) => (
        <OrgNode key={r.slug} agent={r} getReports={getReports} level={level + 1} />
      ))}
    </div>
  );
}
