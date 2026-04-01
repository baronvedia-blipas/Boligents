import { Router } from "express";
import { agentTemplatesService } from "../services/agent-templates.js";

export function agentTemplatesRoutes() {
  const router = Router();
  const svc = agentTemplatesService();

  router.get("/agent-templates", (_req, res) => {
    res.json(svc.list());
  });

  router.get("/agent-templates/:slug", (req, res) => {
    const template = svc.getBySlug(req.params.slug);
    if (!template) return res.status(404).json({ error: "Template not found" });
    res.json(template);
  });

  return router;
}
