import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useBreadcrumbs } from "../context/BreadcrumbContext";
import { useCompany } from "../context/CompanyContext";
import { integrationsApi, type SlackIntegration } from "../api/integrations";
import { cn } from "../lib/utils";
import { Plug, MessageSquare, Mail, Phone, Check, X, Send, Trash2, ExternalLink } from "lucide-react";

const AVAILABLE_EVENTS = [
  { key: "issue.created", label: "Issues created", description: "When a new issue/task is created" },
  { key: "issue.status_changed", label: "Issues completed", description: "When an issue changes status (done, blocked, etc.)" },
  { key: "approval.created", label: "Approvals pending", description: "When an approval needs board review" },
  { key: "approval.decided", label: "Approvals decided", description: "When an approval is approved or rejected" },
  { key: "agent.run.failed", label: "Runs failed", description: "When an agent run fails" },
  { key: "agent.run.finished", label: "Runs completed", description: "When an agent run completes successfully" },
  { key: "agent.status_changed", label: "Agent status changes", description: "When an agent is paused, resumed, or errors" },
];

export function IntegrationsSettings() {
  const { selectedCompanyId } = useCompany();
  const { setBreadcrumbs } = useBreadcrumbs();
  const queryClient = useQueryClient();

  const [webhookUrl, setWebhookUrl] = useState("");
  const [channelId, setChannelId] = useState("");
  const [signingSecret, setSigningSecret] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    "issue.created", "issue.status_changed", "approval.created", "approval.decided", "agent.run.failed",
  ]);
  const [testStatus, setTestStatus] = useState<"idle" | "sending" | "success" | "error">("idle");

  useEffect(() => {
    setBreadcrumbs([{ label: "Integrations" }]);
  }, [setBreadcrumbs]);

  const { data: slack, isLoading } = useQuery({
    queryKey: ["integrations", "slack", selectedCompanyId],
    queryFn: () => integrationsApi.getSlack(selectedCompanyId!),
    enabled: !!selectedCompanyId,
  });

  // Populate form when data loads
  useEffect(() => {
    if (slack) {
      setWebhookUrl(slack.config?.webhookUrl || "");
      setChannelId(slack.config?.channelId || "");
      setSigningSecret(slack.config?.signingSecret || "");
      setEnabled(slack.enabled);
      if (slack.events?.length) setSelectedEvents(slack.events);
    }
  }, [slack]);

  const saveMutation = useMutation({
    mutationFn: () =>
      integrationsApi.saveSlack(selectedCompanyId!, {
        config: { webhookUrl, channelId, signingSecret },
        enabled,
        events: selectedEvents,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations", "slack"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => integrationsApi.deleteSlack(selectedCompanyId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations", "slack"] });
      setWebhookUrl("");
      setChannelId("");
      setSigningSecret("");
    },
  });

  const handleTest = async () => {
    setTestStatus("sending");
    try {
      await integrationsApi.testSlack(selectedCompanyId!);
      setTestStatus("success");
      setTimeout(() => setTestStatus("idle"), 3000);
    } catch {
      setTestStatus("error");
      setTimeout(() => setTestStatus("idle"), 3000);
    }
  };

  const toggleEvent = (key: string) => {
    setSelectedEvents((prev) =>
      prev.includes(key) ? prev.filter((e) => e !== key) : [...prev, key]
    );
  };

  const isConnected = slack?.id && slack?.enabled && webhookUrl;
  const webhookEndpoint = `${window.location.origin}/api/webhooks/slack`;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Plug className="h-6 w-6" />
          Integrations
        </h1>
        <p className="text-muted-foreground mt-1">
          Connect external services to receive notifications and interact with your agents.
        </p>
      </div>

      {/* Slack Integration */}
      <div className="rounded-lg border border-border bg-card">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MessageSquare className="h-5 w-5" />
            <div>
              <h2 className="font-semibold">Slack</h2>
              <p className="text-xs text-muted-foreground">Send notifications and receive commands via Slack</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={cn(
              "text-xs px-2 py-0.5 rounded-full",
              isConnected ? "bg-green-500/20 text-green-500" : "bg-muted text-muted-foreground"
            )}>
              {isConnected ? "Connected" : "Not Connected"}
            </span>
            <label className="relative inline-flex cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-muted rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
            </label>
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Webhook URL */}
          <div>
            <label className="text-sm font-medium">Webhook URL</label>
            <p className="text-xs text-muted-foreground mb-1.5">
              Create an Incoming Webhook in your Slack workspace settings
            </p>
            <input
              type="url"
              placeholder="https://hooks.slack.com/services/..."
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Channel */}
          <div>
            <label className="text-sm font-medium">Channel (optional)</label>
            <input
              type="text"
              placeholder="#general"
              value={channelId}
              onChange={(e) => setChannelId(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Signing Secret (for inbound) */}
          <div>
            <label className="text-sm font-medium">Signing Secret (for interactive actions)</label>
            <p className="text-xs text-muted-foreground mb-1.5">
              Found in your Slack App settings &rarr; Basic Information
            </p>
            <input
              type="password"
              placeholder="Enter signing secret..."
              value={signingSecret}
              onChange={(e) => setSigningSecret(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Inbound Webhook URL */}
          <div>
            <label className="text-sm font-medium">Inbound Webhook URL</label>
            <p className="text-xs text-muted-foreground mb-1.5">
              Set this as your Slack App's Interactivity Request URL
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={webhookEndpoint}
                className="flex-1 px-3 py-2 rounded-md border border-border bg-muted text-sm text-muted-foreground"
              />
              <button
                onClick={() => navigator.clipboard.writeText(webhookEndpoint)}
                className="px-3 py-2 rounded-md border border-border bg-secondary text-xs hover:bg-accent transition-colors"
              >
                Copy
              </button>
            </div>
          </div>

          {/* Events */}
          <div>
            <label className="text-sm font-medium mb-2 block">Notification Events</label>
            <div className="space-y-2">
              {AVAILABLE_EVENTS.map((event) => (
                <label key={event.key} className="flex items-start gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={selectedEvents.includes(event.key)}
                    onChange={() => toggleEvent(event.key)}
                    className="mt-0.5 rounded border-border"
                  />
                  <div>
                    <span className="text-sm font-medium group-hover:text-primary transition-colors">{event.label}</span>
                    <p className="text-xs text-muted-foreground">{event.description}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2 border-t border-border">
            <button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !webhookUrl}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              <Check className="h-4 w-4" />
              {saveMutation.isPending ? "Saving..." : "Save"}
            </button>

            <button
              onClick={handleTest}
              disabled={testStatus === "sending" || !webhookUrl || !slack?.id}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-border text-sm hover:bg-accent disabled:opacity-50 transition-colors"
            >
              <Send className="h-4 w-4" />
              {testStatus === "sending" ? "Sending..." : testStatus === "success" ? "Sent!" : testStatus === "error" ? "Failed" : "Test"}
            </button>

            {slack?.id && (
              <button
                onClick={() => { if (confirm("Remove Slack integration?")) deleteMutation.mutate(); }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm text-destructive hover:bg-destructive/10 transition-colors ml-auto"
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      {/* WhatsApp - Coming Soon */}
      <div className="rounded-lg border border-border bg-card opacity-60">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Phone className="h-5 w-5" />
            <div>
              <h2 className="font-semibold">WhatsApp</h2>
              <p className="text-xs text-muted-foreground">WhatsApp Business API integration</p>
            </div>
          </div>
          <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">Coming Soon</span>
        </div>
      </div>

      {/* Email - Coming Soon */}
      <div className="rounded-lg border border-border bg-card opacity-60">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5" />
            <div>
              <h2 className="font-semibold">Email</h2>
              <p className="text-xs text-muted-foreground">Email notifications via Resend or SendGrid</p>
            </div>
          </div>
          <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">Coming Soon</span>
        </div>
      </div>
    </div>
  );
}
