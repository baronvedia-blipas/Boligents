import { eq, and } from "drizzle-orm";
import type { Db } from "@boligents/db";
import { integrations } from "@boligents/db";
import { notFound } from "../errors.js";

interface WhatsAppConfig {
  phoneNumberId?: string;
  accessToken?: string;
  verifyToken?: string;
  recipientNumber?: string;
}

export function whatsappService(db: Db) {
  async function getIntegration(companyId: string) {
    return db.select().from(integrations)
      .where(and(eq(integrations.companyId, companyId), eq(integrations.type, "whatsapp")))
      .then((rows) => rows[0] ?? null);
  }

  async function saveIntegration(companyId: string, data: {
    config: WhatsAppConfig;
    enabled?: boolean;
    events?: string[];
  }) {
    const existing = await getIntegration(companyId);
    if (existing) {
      return db.update(integrations)
        .set({ config: data.config, enabled: data.enabled ?? existing.enabled, events: data.events ?? existing.events, updatedAt: new Date() })
        .where(eq(integrations.id, existing.id))
        .returning().then((rows) => rows[0]);
    }
    return db.insert(integrations)
      .values({ companyId, type: "whatsapp", config: data.config, enabled: data.enabled ?? true, events: data.events ?? ["issue.created", "approval.created", "agent.run.failed"] })
      .returning().then((rows) => rows[0]);
  }

  async function deleteIntegration(companyId: string) {
    const existing = await getIntegration(companyId);
    if (!existing) throw notFound("WhatsApp integration not found");
    return db.delete(integrations).where(eq(integrations.id, existing.id));
  }

  async function sendMessage(companyId: string, message: string) {
    const integration = await getIntegration(companyId);
    if (!integration?.enabled) return;
    const config = integration.config as WhatsAppConfig;
    if (!config?.phoneNumberId || !config?.accessToken || !config?.recipientNumber) return;

    try {
      await fetch(`https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${config.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: config.recipientNumber,
          type: "text",
          text: { body: message },
        }),
      });
    } catch (err) {
      console.error(`[whatsapp] Failed to send message:`, err);
    }
  }

  async function sendTestMessage(companyId: string) {
    const integration = await getIntegration(companyId);
    if (!integration) throw notFound("WhatsApp integration not found");
    await sendMessage(companyId, "✅ Boligents connected to WhatsApp! Notifications will appear here.");
    return { success: true };
  }

  return { getIntegration, saveIntegration, deleteIntegration, sendMessage, sendTestMessage };
}
