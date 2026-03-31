import { Router } from "express";
import type { Db } from "@boligents/db";
import { analyticsService } from "../services/analytics.js";
import { assertCompanyAccess } from "./authz.js";

export function analyticsRoutes(db: Db) {
  const router = Router();
  const svc = analyticsService(db);

  function parseDateRange(req: any) {
    const from = req.query.from ? new Date(req.query.from as string) : undefined;
    const to = req.query.to ? new Date(req.query.to as string) : undefined;
    return { from, to };
  }

  router.get("/companies/:companyId/analytics/summary", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    const range = parseDateRange(req);
    res.json(await svc.summary(req.params.companyId, range));
  });

  router.get("/companies/:companyId/analytics/productivity", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    const range = parseDateRange(req);
    res.json(await svc.productivity(req.params.companyId, range));
  });

  router.get("/companies/:companyId/analytics/runs", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    const range = parseDateRange(req);
    res.json(await svc.runs(req.params.companyId, range));
  });

  router.get("/companies/:companyId/analytics/cost-efficiency", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    const range = parseDateRange(req);
    res.json(await svc.costEfficiency(req.params.companyId, range));
  });

  router.get("/companies/:companyId/analytics/velocity", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    const range = parseDateRange(req);
    const interval = (req.query.interval as string) === "week" ? "week" : "day";
    res.json(await svc.velocity(req.params.companyId, range, interval));
  });

  router.get("/companies/:companyId/analytics/cost-trend", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    const range = parseDateRange(req);
    const interval = (req.query.interval as string) === "week" ? "week" : "day";
    res.json(await svc.costTrend(req.params.companyId, range, interval));
  });

  return router;
}
