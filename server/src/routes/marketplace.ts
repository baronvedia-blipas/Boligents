import { Router } from "express";
import type { Db } from "@boligents/db";
import { marketplaceService } from "../services/marketplace.js";
import { assertCompanyAccess, assertBoard } from "./authz.js";
import { logActivity } from "../services/activity-log.js";
import { notFound } from "../errors.js";

export function marketplaceRoutes(db: Db) {
  const router = Router();
  const svc = marketplaceService(db);

  // List all available team templates
  router.get("/marketplace/teams", async (_req, res) => {
    const teams = await svc.listTeams();
    res.json(teams);
  });

  // Get a specific team template
  router.get("/marketplace/teams/:slug", async (req, res) => {
    const team = await svc.getTeam(req.params.slug);
    if (!team) throw notFound("Team template not found");

    const teamPath = await svc.getTeamPath(req.params.slug);
    res.json({ ...team, localPath: teamPath });
  });

  // Install a team template into a company
  router.post("/marketplace/teams/:slug/install", async (req, res) => {
    const { slug } = req.params;
    const { companyId, adapterType, model } = req.body;

    if (!companyId) {
      res.status(400).json({ error: "companyId is required" });
      return;
    }

    assertCompanyAccess(req, companyId);
    assertBoard(req);

    const result = await svc.installTeam(slug, companyId, adapterType, model);

    await logActivity(db, {
      companyId,
      actorType: "user",
      actorId: req.actor.type === "board" ? req.actor.userId : "system",
      action: "marketplace.team_installed",
      entityType: "marketplace_team",
      entityId: slug,
      details: { teamName: result.teamName, agentsCreated: result.agentsCreated.length },
    });

    res.status(201).json(result);
  });

  return router;
}
