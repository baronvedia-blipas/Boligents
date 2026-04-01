import { Router } from "express";
import type { Db } from "@boligents/db";
import { nextStepsService } from "../services/next-steps.js";
import { assertCompanyAccess } from "./authz.js";

export function nextStepsRoutes(db: Db) {
  const router = Router();
  const svc = nextStepsService(db);

  router.get("/companies/:companyId/next-steps", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    const steps = await svc.getNextSteps(req.params.companyId);
    res.json(steps);
  });

  return router;
}
