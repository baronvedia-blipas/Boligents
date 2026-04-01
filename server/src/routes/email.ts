import { Router } from "express";
import type { Db } from "@boligents/db";
import { emailService } from "../services/email.js";
import { assertCompanyAccess, assertBoard } from "./authz.js";

export function emailRoutes(db: Db) {
  const router = Router();
  const svc = emailService(db);

  router.get("/companies/:companyId/integrations/email", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    res.json(await svc.getIntegration(req.params.companyId) ?? { enabled: false, config: {}, events: [] });
  });

  router.post("/companies/:companyId/integrations/email", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId); assertBoard(req);
    res.json(await svc.saveIntegration(req.params.companyId, req.body));
  });

  router.delete("/companies/:companyId/integrations/email", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId); assertBoard(req);
    await svc.deleteIntegration(req.params.companyId);
    res.status(204).end();
  });

  router.post("/companies/:companyId/integrations/email/test", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    res.json(await svc.sendTestEmail(req.params.companyId));
  });

  return router;
}
