import { Router } from "express";
import type { Db } from "@boligents/db";
import { slackService } from "../services/slack.js";
import { approvalService } from "../services/approvals.js";
import { assertCompanyAccess, assertBoard } from "./authz.js";
import { logActivity } from "../services/activity-log.js";

export function slackRoutes(db: Db) {
  const router = Router();
  const svc = slackService(db);
  const approvals = approvalService(db);

  // Get Slack integration config
  router.get("/companies/:companyId/integrations/slack", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    const integration = await svc.getIntegration(req.params.companyId);
    res.json(integration ?? { enabled: false, config: {}, events: [] });
  });

  // Save/update Slack integration config
  router.post("/companies/:companyId/integrations/slack", async (req, res) => {
    const { companyId } = req.params;
    assertCompanyAccess(req, companyId);
    assertBoard(req);

    const result = await svc.saveIntegration(companyId, req.body);
    svc.refreshSubscription(companyId, result.enabled);

    await logActivity(db, {
      companyId,
      actorType: "user",
      actorId: req.actor.type === "board" ? req.actor.userId : "system",
      action: "integration.updated",
      entityType: "integration",
      entityId: result.id,
      details: { type: "slack", enabled: result.enabled },
    });

    res.json(result);
  });

  // Delete Slack integration
  router.delete("/companies/:companyId/integrations/slack", async (req, res) => {
    const { companyId } = req.params;
    assertCompanyAccess(req, companyId);
    assertBoard(req);
    await svc.deleteIntegration(companyId);
    res.status(204).end();
  });

  // Test Slack connection
  router.post("/companies/:companyId/integrations/slack/test", async (req, res) => {
    const { companyId } = req.params;
    assertCompanyAccess(req, companyId);
    const result = await svc.sendTestMessage(companyId);
    res.json(result);
  });

  // Inbound webhook from Slack interactive actions
  router.post("/webhooks/slack", async (req, res) => {
    try {
      // Slack sends interactive payloads as form-encoded with a "payload" field
      const payloadStr = req.body?.payload;
      if (!payloadStr) {
        res.status(400).json({ error: "Missing payload" });
        return;
      }

      const payload = typeof payloadStr === "string" ? JSON.parse(payloadStr) : payloadStr;
      const actions = payload.actions || [];

      for (const action of actions) {
        const [actionType, entityId] = (action.value || "").split(":");
        if (!actionType || !entityId) continue;

        switch (actionType) {
          case "approve":
            await approvals.approve(entityId, "slack-user", "Approved via Slack");
            break;
          case "reject":
            await approvals.reject(entityId, "slack-user", "Rejected via Slack");
            break;
          case "retry":
            // Trigger agent wakeup via API - would need heartbeatService
            // For now, log the intent
            console.log(`[slack] Retry requested for agent ${entityId}`);
            break;
        }
      }

      // Respond to Slack immediately
      res.json({ text: "Action processed by Boligents" });
    } catch (err) {
      console.error("[slack] Webhook error:", err);
      res.status(200).json({ text: "Error processing action" });
    }
  });

  return router;
}
