import { eq, and } from "drizzle-orm";
import type { Db } from "@boligents/db";
import { integrations } from "@boligents/db";
import { notFound } from "../errors.js";

interface EmailConfig {
  apiKey?: string;
  fromEmail?: string;
  toEmail?: string;
  provider?: string;
}

export function emailService(db: Db) {
  async function getIntegration(companyId: string) {
    return db.select().from(integrations)
      .where(and(eq(integrations.companyId, companyId), eq(integrations.type, "email")))
      .then((rows) => rows[0] ?? null);
  }

  async function saveIntegration(companyId: string, data: {
    config: EmailConfig;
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
      .values({ companyId, type: "email", config: data.config, enabled: data.enabled ?? true, events: data.events ?? ["approval.created", "agent.run.failed"] })
      .returning().then((rows) => rows[0]);
  }

  async function deleteIntegration(companyId: string) {
    const existing = await getIntegration(companyId);
    if (!existing) throw notFound("Email integration not found");
    return db.delete(integrations).where(eq(integrations.id, existing.id));
  }

  async function sendEmail(companyId: string, subject: string, body: string) {
    const integration = await getIntegration(companyId);
    if (!integration?.enabled) return;
    const config = integration.config as EmailConfig;
    if (!config?.apiKey || !config?.toEmail) return;

    const fromEmail = config.fromEmail || "notifications@boligents.com";

    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Authorization": `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: fromEmail,
          to: config.toEmail,
          subject,
          html: `<div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px"><h2 style="color:#1B5E20">${subject}</h2><div style="color:#333;line-height:1.6">${body}</div><hr style="border:none;border-top:1px solid #eee;margin:20px 0"><p style="color:#999;font-size:12px">Sent by Boligents</p></div>`,
        }),
      });
    } catch (err) {
      console.error(`[email] Failed to send:`, err);
    }
  }

  async function sendTestEmail(companyId: string) {
    const integration = await getIntegration(companyId);
    if (!integration) throw notFound("Email integration not found");
    await sendEmail(companyId, "Boligents Test", "<p>✅ Email integration is working correctly!</p>");
    return { success: true };
  }

  return { getIntegration, saveIntegration, deleteIntegration, sendEmail, sendTestEmail };
}
