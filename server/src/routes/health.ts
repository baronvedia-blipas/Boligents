import { Router } from "express";
import type { Db } from "@boligents/db";
import { and, count, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { agents, heartbeatRuns, instanceUserRoles, invites } from "@boligents/db";
import type { DeploymentExposure, DeploymentMode } from "@boligents/shared";
import { readPersistedDevServerStatus, toDevServerHealthStatus } from "../dev-server-status.js";
import { instanceSettingsService } from "../services/instance-settings.js";
import { serverVersion } from "../version.js";

export function healthRoutes(
  db?: Db,
  opts: {
    deploymentMode: DeploymentMode;
    deploymentExposure: DeploymentExposure;
    authReady: boolean;
    companyDeletionEnabled: boolean;
  } = {
    deploymentMode: "local_trusted",
    deploymentExposure: "private",
    authReady: true,
    companyDeletionEnabled: true,
  },
) {
  const router = Router();

  router.get("/", async (_req, res) => {
    if (!db) {
      res.json({ status: "ok", version: serverVersion });
      return;
    }

    try {
      await db.execute(sql`SELECT 1`);
    } catch {
      res.status(503).json({
        status: "unhealthy",
        version: serverVersion,
        error: "database_unreachable",
      });
      return;
    }

    let bootstrapStatus: "ready" | "bootstrap_pending" = "ready";
    let bootstrapInviteActive = false;
    if (opts.deploymentMode === "authenticated") {
      const roleCount = await db
        .select({ count: count() })
        .from(instanceUserRoles)
        .where(sql`${instanceUserRoles.role} = 'instance_admin'`)
        .then((rows) => Number(rows[0]?.count ?? 0));
      bootstrapStatus = roleCount > 0 ? "ready" : "bootstrap_pending";

      if (bootstrapStatus === "bootstrap_pending") {
        const now = new Date();
        const inviteCount = await db
          .select({ count: count() })
          .from(invites)
          .where(
            and(
              eq(invites.inviteType, "bootstrap_ceo"),
              isNull(invites.revokedAt),
              isNull(invites.acceptedAt),
              gt(invites.expiresAt, now),
            ),
          )
          .then((rows) => Number(rows[0]?.count ?? 0));
        bootstrapInviteActive = inviteCount > 0;
      }
    }

    const persistedDevServerStatus = readPersistedDevServerStatus();
    let devServer: ReturnType<typeof toDevServerHealthStatus> | undefined;
    if (persistedDevServerStatus) {
      const instanceSettings = instanceSettingsService(db);
      const experimentalSettings = await instanceSettings.getExperimental();
      const activeRunCount = await db
        .select({ count: count() })
        .from(heartbeatRuns)
        .where(inArray(heartbeatRuns.status, ["queued", "running"]))
        .then((rows) => Number(rows[0]?.count ?? 0));

      devServer = toDevServerHealthStatus(persistedDevServerStatus, {
        autoRestartEnabled: experimentalSettings.autoRestartDevServerWhenIdle ?? false,
        activeRunCount,
      });
    }

    res.json({
      status: "ok",
      version: serverVersion,
      deploymentMode: opts.deploymentMode,
      deploymentExposure: opts.deploymentExposure,
      authReady: opts.authReady,
      bootstrapStatus,
      bootstrapInviteActive,
      features: {
        companyDeletionEnabled: opts.companyDeletionEnabled,
      },
      ...(devServer ? { devServer } : {}),
    });
  });

  router.get("/detailed", async (_req, res) => {
    const checks: Record<string, { status: string; latencyMs?: number; error?: string }> = {};

    // DB check
    const dbStart = Date.now();
    try {
      if (db) {
        await db.execute(sql`SELECT 1`);
        checks.database = { status: "ok", latencyMs: Date.now() - dbStart };
      } else {
        checks.database = { status: "error", error: "no database connection" };
      }
    } catch (err: any) {
      checks.database = { status: "error", latencyMs: Date.now() - dbStart, error: err.message };
    }

    // Agent count
    try {
      if (db) {
        await db.select({ count: sql<number>`count(*)::int` }).from(agents);
        checks.agents = { status: "ok", latencyMs: 0 };
      } else {
        checks.agents = { status: "error", error: "no database connection" };
      }
    } catch (err: any) {
      checks.agents = { status: "error", error: err.message };
    }

    // Memory usage
    const mem = process.memoryUsage();
    checks.memory = {
      status: mem.heapUsed < 500_000_000 ? "ok" : "warning",
      latencyMs: 0,
    };

    const allOk = Object.values(checks).every((c) => c.status === "ok");

    res.status(allOk ? 200 : 503).json({
      status: allOk ? "healthy" : "degraded",
      version: serverVersion,
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      checks,
      memory: {
        heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotalMB: Math.round(mem.heapTotal / 1024 / 1024),
        rssMB: Math.round(mem.rss / 1024 / 1024),
      },
    });
  });

  return router;
}
