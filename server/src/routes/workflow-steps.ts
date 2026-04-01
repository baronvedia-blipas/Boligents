import { Router } from "express";
import type { Db } from "@boligents/db";
import { workflowStepsService } from "../services/workflow-steps.js";
import { assertCompanyAccess } from "./authz.js";

export function workflowStepsRoutes(db: Db) {
  const router = Router();
  const svc = workflowStepsService(db);

  router.get("/routines/:routineId/steps", async (req, res) => {
    const steps = await svc.listByRoutine(req.params.routineId);
    res.json(steps);
  });

  router.post("/routines/:routineId/steps", async (req, res) => {
    const step = await svc.create(req.params.routineId, req.body);
    res.status(201).json(step);
  });

  router.patch("/workflow-steps/:id", async (req, res) => {
    const updated = await svc.update(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Step not found" });
    res.json(updated);
  });

  router.delete("/workflow-steps/:id", async (req, res) => {
    await svc.delete(req.params.id);
    res.status(204).end();
  });

  router.post("/routines/:routineId/steps/reorder", async (req, res) => {
    const { stepIds } = req.body;
    const steps = await svc.reorder(req.params.routineId, stepIds);
    res.json(steps);
  });

  return router;
}
