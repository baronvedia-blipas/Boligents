import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useBreadcrumbs } from "../context/BreadcrumbContext";
import { marketplaceApi, type MarketplaceTeam } from "../api/marketplace";
import { Link } from "../lib/router";
import { cn } from "../lib/utils";
import { Search, Users, ArrowRight, Tag } from "lucide-react";

export function Marketplace() {
  const { setBreadcrumbs } = useBreadcrumbs();
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([{ label: "Marketplace" }]);
  }, [setBreadcrumbs]);

  const { data: teams, isLoading } = useQuery({
    queryKey: ["marketplace", "teams"],
    queryFn: () => marketplaceApi.listTeams(),
  });

  const allTags = [...new Set((teams ?? []).flatMap((t) => t.tags))];

  const filtered = (teams ?? []).filter((t) => {
    const matchSearch = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase());
    const matchTag = !selectedTag || t.tags.includes(selectedTag);
    return matchSearch && matchTag;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-muted-foreground">Loading marketplace...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Marketplace</h1>
        <p className="text-muted-foreground mt-1">
          Pre-configured agent teams ready to install with one click.
        </p>
      </div>

      {/* Search + filter */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search teams..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSelectedTag(null)}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
              !selectedTag ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"
            )}
          >
            All
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                tag === selectedTag ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"
              )}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Team grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((team) => (
          <TeamCard key={team.slug} team={team} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          No teams match your search.
        </div>
      )}
    </div>
  );
}

function TeamCard({ team }: { team: MarketplaceTeam }) {
  return (
    <Link
      to={`/marketplace/${team.slug}`}
      className="group block rounded-lg border border-border bg-card p-5 hover:border-primary/50 hover:shadow-md transition-all"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{team.icon}</span>
          <div>
            <h3 className="font-semibold text-card-foreground group-hover:text-primary transition-colors">
              {team.name}
            </h3>
            <span className="text-xs text-muted-foreground">v{team.version}</span>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
      </div>

      <p className="mt-3 text-sm text-muted-foreground line-clamp-2">
        {team.description}
      </p>

      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="h-3.5 w-3.5" />
          <span>{team.agentCount} agents</span>
        </div>
        <div className="flex items-center gap-1">
          {team.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground text-xs"
            >
              <Tag className="h-2.5 w-2.5" />
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Agent avatars */}
      <div className="mt-3 flex items-center gap-1">
        {team.agents.slice(0, 6).map((agent) => (
          <span
            key={agent.slug}
            title={`${agent.name} - ${agent.title}`}
            className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-muted text-xs"
          >
            {agent.icon}
          </span>
        ))}
        {team.agents.length > 6 && (
          <span className="text-xs text-muted-foreground ml-1">
            +{team.agents.length - 6}
          </span>
        )}
      </div>
    </Link>
  );
}
