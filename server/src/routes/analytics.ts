import { Router } from "express";
import type { Db } from "@boligents/db";
import { analyticsService } from "../services/analytics.js";
import { assertCompanyAccess } from "./authz.js";

function generateReportHtml(summary: any, velocity: any[], costTrend: any[]): string {
  const { productivity, runs, costEfficiency } = summary;
  return `<!DOCTYPE html>
<html>
<head>
  <title>Boligents Analytics Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; color: #1a1a1a; max-width: 800px; margin: 0 auto; padding: 40px 20px; }
    h1 { font-size: 28px; font-weight: 800; color: #1B5E20; margin-bottom: 8px; }
    .subtitle { color: #666; font-size: 14px; margin-bottom: 32px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px; }
    .kpi { border: 2px solid #e5e5e5; padding: 16px; border-radius: 6px; }
    .kpi-value { font-size: 28px; font-weight: 900; }
    .kpi-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #666; margin-top: 4px; }
    .kpi-desc { font-size: 11px; color: #999; margin-top: 2px; }
    h2 { font-size: 18px; font-weight: 700; margin: 24px 0 12px; text-transform: uppercase; letter-spacing: 0.05em; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th { text-align: left; padding: 8px 12px; border-bottom: 2px solid #1a1a1a; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
    td { padding: 8px 12px; border-bottom: 1px solid #e5e5e5; font-size: 13px; }
    .text-right { text-align: right; }
    .footer { margin-top: 40px; padding-top: 16px; border-top: 2px solid #e5e5e5; color: #999; font-size: 11px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>Boligents Analytics Report</h1>
  <p class="subtitle">Generated on ${new Date().toLocaleDateString("es-BO", { year: "numeric", month: "long", day: "numeric" })}</p>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="kpi-value">${productivity.avgResolutionTimeHours}h</div>
      <div class="kpi-label">Avg Resolution</div>
    </div>
    <div class="kpi">
      <div class="kpi-value">${runs.successRate}%</div>
      <div class="kpi-label">Success Rate</div>
      <div class="kpi-desc">${runs.succeeded}/${runs.total} runs</div>
    </div>
    <div class="kpi">
      <div class="kpi-value">$${costEfficiency.costPerIssueDollars.toFixed(2)}</div>
      <div class="kpi-label">Cost/Issue</div>
    </div>
    <div class="kpi">
      <div class="kpi-value">${productivity.issuesCompleted}</div>
      <div class="kpi-label">Issues Done</div>
    </div>
  </div>

  <h2>Agent Productivity</h2>
  <table>
    <thead>
      <tr>
        <th>Agent</th>
        <th class="text-right">Issues</th>
        <th class="text-right">Avg Time</th>
      </tr>
    </thead>
    <tbody>
      ${productivity.byAgent.map((a: any) => `
      <tr>
        <td>${a.agentName || "Unknown"}</td>
        <td class="text-right">${a.resolved}</td>
        <td class="text-right">${a.avgResolutionHours.toFixed(1)}h</td>
      </tr>`).join("")}
    </tbody>
  </table>

  <h2>Run Statistics</h2>
  <table>
    <thead>
      <tr>
        <th>Agent</th>
        <th class="text-right">Runs</th>
        <th class="text-right">Success Rate</th>
        <th class="text-right">Avg Duration</th>
      </tr>
    </thead>
    <tbody>
      ${runs.byAgent.map((a: any) => `
      <tr>
        <td>${a.agentName || "Unknown"}</td>
        <td class="text-right">${a.total}</td>
        <td class="text-right">${a.successRate}%</td>
        <td class="text-right">${a.avgDurationMinutes}min</td>
      </tr>`).join("")}
    </tbody>
  </table>

  <h2>Token Usage</h2>
  <table>
    <tbody>
      <tr><td>Input Tokens</td><td class="text-right">${costEfficiency.totalInputTokens.toLocaleString()}</td></tr>
      <tr><td>Output Tokens</td><td class="text-right">${costEfficiency.totalOutputTokens.toLocaleString()}</td></tr>
      <tr><td>Cached Tokens</td><td class="text-right">${costEfficiency.totalCachedTokens.toLocaleString()}</td></tr>
      <tr><td>Total Cost</td><td class="text-right">$${costEfficiency.totalCostDollars.toFixed(2)}</td></tr>
    </tbody>
  </table>

  <div class="footer">
    <p>Boligents — AI Agent Orchestration Platform</p>
    <p>Report generated at ${new Date().toISOString()}</p>
  </div>
</body>
</html>`;
}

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

  router.get("/companies/:companyId/analytics/export", async (req, res) => {
    assertCompanyAccess(req, req.params.companyId);
    const range = parseDateRange(req);
    const summary = await svc.summary(req.params.companyId, range);
    const velocity = await svc.velocity(req.params.companyId, range, "day");
    const costTrend = await svc.costTrend(req.params.companyId, range, "day");

    const html = generateReportHtml(summary, velocity, costTrend);
    res.setHeader("Content-Type", "text/html");
    res.send(html);
  });

  return router;
}
