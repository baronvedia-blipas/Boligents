import { eq, and } from "drizzle-orm";
import type { Db } from "@boligents/db";
import { integrations } from "@boligents/db";
import { subscribeCompanyLiveEvents } from "./live-events.js";
import { notFound } from "../errors.js";

interface SlackConfig {
  webhookUrl?: string;
  channelId?: string;
  botToken?: string;
  signingSecret?: string;
}

interface SlackNotification {
  companyId: string;
  event: string;
  title: string;
  message: string;
  color?: string;
  actions?: SlackAction[];
  fields?: Array<{ title: string; value: string; short?: boolean }>;
}

interface SlackAction {
  text: string;
  value: string;
  style?: "primary" | "danger";
}

// Store active subscriptions for cleanup
const activeSubscriptions = new Map<string, () => void>();

export function slackService(db: Db) {

  async function getIntegration(companyId: string) {
    return db
      .select()
      .from(integrations)
      .where(and(eq(integrations.companyId, companyId), eq(integrations.type, "slack")))
      .then((rows) => rows[0] ?? null);
  }

  async function saveIntegration(companyId: string, data: {
    config: SlackConfig;
    enabled?: boolean;
    events?: string[];
  }) {
    const existing = await getIntegration(companyId);
    if (existing) {
      return db
        .update(integrations)
        .set({
          config: data.config,
          enabled: data.enabled ?? existing.enabled,
          events: data.events ?? existing.events,
          updatedAt: new Date(),
        })
        .where(eq(integrations.id, existing.id))
        .returning()
        .then((rows) => rows[0]);
    }
    return db
      .insert(integrations)
      .values({
        companyId,
        type: "slack",
        config: data.config,
        enabled: data.enabled ?? true,
        events: data.events ?? [
          "issue.created",
          "issue.status_changed",
          "approval.created",
          "approval.decided",
          "agent.run.failed",
        ],
      })
      .returning()
      .then((rows) => rows[0]);
  }

  async function deleteIntegration(companyId: string) {
    const existing = await getIntegration(companyId);
    if (!existing) throw notFound("Slack integration not found");
    // Unsubscribe from events
    const unsub = activeSubscriptions.get(companyId);
    if (unsub) {
      unsub();
      activeSubscriptions.delete(companyId);
    }
    return db.delete(integrations).where(eq(integrations.id, existing.id));
  }

  async function sendNotification(notification: SlackNotification) {
    const integration = await getIntegration(notification.companyId);
    if (!integration || !integration.enabled) return;

    const config = integration.config as SlackConfig;
    if (!config?.webhookUrl) return;

    // Check if this event type is enabled
    if (!integration.events?.includes(notification.event)) return;

    const blocks: unknown[] = [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*${notification.title}*\n${notification.message}`,
        },
      },
    ];

    // Add fields if provided
    if (notification.fields && notification.fields.length > 0) {
      blocks.push({
        type: "section",
        fields: notification.fields.map((f) => ({
          type: "mrkdwn",
          text: `*${f.title}*\n${f.value}`,
        })),
      });
    }

    // Add action buttons if provided
    if (notification.actions && notification.actions.length > 0) {
      blocks.push({
        type: "actions",
        elements: notification.actions.map((action) => ({
          type: "button",
          text: { type: "plain_text", text: action.text },
          value: action.value,
          ...(action.style ? { style: action.style } : {}),
        })),
      });
    }

    try {
      await fetch(config.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: notification.title,
          blocks,
        }),
      });
    } catch (err) {
      console.error(`[slack] Failed to send notification to ${notification.companyId}:`, err);
    }
  }

  async function sendTestMessage(companyId: string) {
    const integration = await getIntegration(companyId);
    if (!integration) throw notFound("Slack integration not found");

    const config = integration.config as SlackConfig;
    if (!config?.webhookUrl) throw notFound("Webhook URL not configured");

    await fetch(config.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "Boligents Test Message",
        blocks: [
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: "*Boligents Connected!* :white_check_mark:\nSlack integration is working correctly.",
            },
          },
          {
            type: "context",
            elements: [
              {
                type: "mrkdwn",
                text: `Company: ${companyId} | Events: ${integration.events?.join(", ") || "all"}`,
              },
            ],
          },
        ],
      }),
    });

    return { success: true };
  }

  function formatActivityEvent(event: {
    type: string;
    payload?: Record<string, unknown>;
  }): SlackNotification | null {
    const payload = event.payload ?? {};
    const companyId = payload.companyId as string;
    if (!companyId) return null;

    const action = payload.action as string;
    const details = payload.details as Record<string, unknown> | undefined;
    const agentName = (details?.agentName as string) || (payload.agentId as string) || "Unknown";
    const entityId = payload.entityId as string;

    switch (action) {
      case "issue.created":
        return {
          companyId,
          event: "issue.created",
          title: "New Issue Created",
          message: `*${details?.title || entityId}*\nAssigned to: ${details?.assigneeName || "Unassigned"}`,
          color: "#2196F3",
          fields: [
            { title: "Priority", value: (details?.priority as string) || "medium", short: true },
            { title: "Status", value: "todo", short: true },
          ],
        };

      case "issue.status_changed": {
        const newStatus = details?.newStatus as string;
        const emoji = newStatus === "done" ? ":white_check_mark:" : newStatus === "in_progress" ? ":hammer:" : ":hourglass:";
        return {
          companyId,
          event: "issue.status_changed",
          title: `${emoji} Issue Updated`,
          message: `*${details?.title || entityId}* → *${newStatus}*\nBy: ${agentName}`,
          color: newStatus === "done" ? "#4CAF50" : "#FF9800",
        };
      }

      case "approval.created":
        return {
          companyId,
          event: "approval.created",
          title: ":raised_hand: Approval Required",
          message: `*${details?.type || "Approval"}*\n${details?.description || "Pending board review"}`,
          color: "#FF9800",
          actions: [
            { text: "Approve", value: `approve:${entityId}`, style: "primary" },
            { text: "Reject", value: `reject:${entityId}`, style: "danger" },
          ],
        };

      case "approval.approved":
      case "approval.rejected": {
        const approved = action === "approval.approved";
        return {
          companyId,
          event: "approval.decided",
          title: approved ? ":white_check_mark: Approved" : ":x: Rejected",
          message: `*${details?.type || "Approval"}* was ${approved ? "approved" : "rejected"}`,
          color: approved ? "#4CAF50" : "#F44336",
        };
      }

      case "heartbeat.run.failed":
      case "heartbeat.failed":
        return {
          companyId,
          event: "agent.run.failed",
          title: ":x: Agent Run Failed",
          message: `*${agentName}* run failed\n${details?.error || "Unknown error"}`,
          color: "#F44336",
          actions: [
            { text: "Retry", value: `retry:${details?.agentId || payload.agentId}`, style: "primary" },
          ],
        };

      case "heartbeat.run.finished":
      case "heartbeat.succeeded":
        return {
          companyId,
          event: "agent.run.finished",
          title: ":white_check_mark: Agent Run Complete",
          message: `*${agentName}* completed successfully`,
          color: "#4CAF50",
        };

      case "agent.status_changed":
        return {
          companyId,
          event: "agent.status_changed",
          title: ":robot_face: Agent Status Changed",
          message: `*${agentName}* → *${details?.newStatus || "unknown"}*`,
          color: "#9E9E9E",
        };

      default:
        return null;
    }
  }

  // Start event bridge: subscribe to live events and forward to Slack
  async function startEventBridge() {
    const allIntegrations = await db
      .select()
      .from(integrations)
      .where(and(eq(integrations.type, "slack"), eq(integrations.enabled, true)));

    for (const integration of allIntegrations) {
      subscribeForCompany(integration.companyId);
    }

    console.log(`[slack] Event bridge started for ${allIntegrations.length} companies`);
  }

  function subscribeForCompany(companyId: string) {
    // Unsubscribe existing
    const existing = activeSubscriptions.get(companyId);
    if (existing) existing();

    const unsubscribe = subscribeCompanyLiveEvents(companyId, (event) => {
      if (event.type !== "activity.logged") return;

      const notification = formatActivityEvent(event);
      if (notification) {
        sendNotification(notification).catch((err) =>
          console.error(`[slack] Notification error for ${companyId}:`, err),
        );
      }
    });

    activeSubscriptions.set(companyId, unsubscribe);
  }

  function refreshSubscription(companyId: string, enabled: boolean) {
    if (enabled) {
      subscribeForCompany(companyId);
    } else {
      const unsub = activeSubscriptions.get(companyId);
      if (unsub) {
        unsub();
        activeSubscriptions.delete(companyId);
      }
    }
  }

  return {
    getIntegration,
    saveIntegration,
    deleteIntegration,
    sendNotification,
    sendTestMessage,
    startEventBridge,
    refreshSubscription,
    formatActivityEvent,
  };
}
