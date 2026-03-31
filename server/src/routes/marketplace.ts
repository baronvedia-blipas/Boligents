import { Router } from "express";
import { marketplaceService } from "../services/marketplace.js";
import { notFound } from "../errors.js";

export function marketplaceRoutes() {
  const router = Router();
  const svc = marketplaceService();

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

  return router;
}
