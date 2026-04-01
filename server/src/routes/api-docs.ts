import { Router } from "express";

export function apiDocsRoutes() {
  const router = Router();

  router.get("/docs", (_req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.send(generateApiDocsHtml());
  });

  return router;
}

function generateApiDocsHtml(): string {
  const endpoints = [
    { method: "GET", path: "/api/companies", desc: "List all companies", auth: "Board" },
    { method: "POST", path: "/api/companies", desc: "Create a company", auth: "Board" },
    { method: "GET", path: "/api/companies/:id", desc: "Get company details", auth: "Board/Agent" },
    { method: "PATCH", path: "/api/companies/:id", desc: "Update company", auth: "Board" },
    { method: "GET", path: "/api/companies/:id/dashboard", desc: "Dashboard summary", auth: "Board/Agent" },
    { method: "GET", path: "/api/companies/:id/next-steps", desc: "Smart next step suggestions", auth: "Board/Agent" },

    { method: "GET", path: "/api/companies/:id/agents", desc: "List agents", auth: "Board/Agent", section: "Agents" },
    { method: "POST", path: "/api/companies/:id/agent-hires", desc: "Hire a new agent", auth: "Board/CEO" },
    { method: "GET", path: "/api/agents/:id", desc: "Get agent details", auth: "Board/Agent" },
    { method: "PATCH", path: "/api/agents/:id", desc: "Update agent", auth: "Board" },
    { method: "POST", path: "/api/agents/:id/wakeup", desc: "Trigger agent heartbeat", auth: "Board" },
    { method: "GET", path: "/api/agent-templates", desc: "List agent templates (14 roles)", auth: "Public" },
    { method: "GET", path: "/api/agent-templates/:slug", desc: "Get agent template by slug", auth: "Public" },

    { method: "GET", path: "/api/companies/:id/issues", desc: "List issues/tasks", auth: "Board/Agent", section: "Issues" },
    { method: "POST", path: "/api/companies/:id/issues", desc: "Create issue", auth: "Board/Agent" },
    { method: "GET", path: "/api/issues/:id", desc: "Get issue details", auth: "Board/Agent" },
    { method: "PATCH", path: "/api/issues/:id", desc: "Update issue", auth: "Board/Agent" },
    { method: "POST", path: "/api/issues/:id/checkout", desc: "Checkout issue (lock)", auth: "Agent" },
    { method: "POST", path: "/api/issues/:id/comments", desc: "Add comment", auth: "Board/Agent" },

    { method: "GET", path: "/api/companies/:id/projects", desc: "List projects", auth: "Board/Agent", section: "Projects" },
    { method: "POST", path: "/api/companies/:id/projects", desc: "Create project", auth: "Board/Agent" },

    { method: "GET", path: "/api/companies/:id/goals", desc: "List goals", auth: "Board/Agent", section: "Goals" },
    { method: "POST", path: "/api/companies/:id/goals", desc: "Create goal", auth: "Board" },

    { method: "GET", path: "/api/companies/:id/routines", desc: "List routines", auth: "Board/Agent", section: "Routines" },
    { method: "POST", path: "/api/companies/:id/routines", desc: "Create routine", auth: "Board/Agent" },
    { method: "GET", path: "/api/routines/:id/steps", desc: "List workflow steps", auth: "Board/Agent" },
    { method: "POST", path: "/api/routines/:id/steps", desc: "Add workflow step", auth: "Board/Agent" },

    { method: "GET", path: "/api/companies/:id/approvals", desc: "List approvals", auth: "Board", section: "Approvals" },
    { method: "POST", path: "/api/approvals/:id/approve", desc: "Approve", auth: "Board" },
    { method: "POST", path: "/api/approvals/:id/reject", desc: "Reject", auth: "Board" },

    { method: "GET", path: "/api/companies/:id/analytics/summary", desc: "Analytics summary (productivity, runs, costs)", auth: "Board/Agent", section: "Analytics" },
    { method: "GET", path: "/api/companies/:id/analytics/productivity", desc: "Productivity metrics", auth: "Board/Agent" },
    { method: "GET", path: "/api/companies/:id/analytics/runs", desc: "Run metrics", auth: "Board/Agent" },
    { method: "GET", path: "/api/companies/:id/analytics/cost-efficiency", desc: "Cost efficiency", auth: "Board/Agent" },
    { method: "GET", path: "/api/companies/:id/analytics/velocity", desc: "Issue velocity over time", auth: "Board/Agent" },
    { method: "GET", path: "/api/companies/:id/analytics/cost-trend", desc: "Cost trend over time", auth: "Board/Agent" },
    { method: "GET", path: "/api/companies/:id/analytics/export", desc: "Export HTML report (print to PDF)", auth: "Board/Agent" },

    { method: "GET", path: "/api/companies/:id/costs/summary", desc: "Cost summary", auth: "Board/Agent", section: "Costs" },
    { method: "GET", path: "/api/companies/:id/costs/by-agent", desc: "Costs by agent", auth: "Board/Agent" },

    { method: "GET", path: "/api/marketplace/teams", desc: "List marketplace team templates", auth: "Public", section: "Marketplace" },
    { method: "GET", path: "/api/marketplace/teams/:slug", desc: "Get team template details", auth: "Public" },
    { method: "POST", path: "/api/marketplace/teams/:slug/install", desc: "Install team template", auth: "Board" },

    { method: "GET", path: "/api/companies/:id/integrations/slack", desc: "Get Slack config", auth: "Board", section: "Integrations" },
    { method: "POST", path: "/api/companies/:id/integrations/slack", desc: "Save Slack config", auth: "Board" },
    { method: "POST", path: "/api/companies/:id/integrations/slack/test", desc: "Test Slack connection", auth: "Board" },
    { method: "GET", path: "/api/companies/:id/integrations/whatsapp", desc: "Get WhatsApp config", auth: "Board" },
    { method: "POST", path: "/api/companies/:id/integrations/whatsapp", desc: "Save WhatsApp config", auth: "Board" },
    { method: "GET", path: "/api/companies/:id/integrations/email", desc: "Get Email config", auth: "Board" },
    { method: "POST", path: "/api/companies/:id/integrations/email", desc: "Save Email config", auth: "Board" },

    { method: "GET", path: "/api/companies/:id/skills", desc: "List skills", auth: "Board/Agent", section: "Skills" },
    { method: "POST", path: "/api/companies/:id/skills/import", desc: "Import skill from GitHub/local", auth: "Board/CEO" },

    { method: "GET", path: "/api/health", desc: "Health check", auth: "Public", section: "System" },
    { method: "GET", path: "/api/health/detailed", desc: "Detailed health check", auth: "Public" },
    { method: "GET", path: "/api/docs", desc: "This API documentation", auth: "Public" },
  ];

  const methodColors: Record<string, string> = {
    GET: "#4CAF50", POST: "#2196F3", PATCH: "#FF9800", DELETE: "#F44336", PUT: "#9C27B0",
  };

  let currentSection = "";
  const rows = endpoints.map((ep) => {
    const sectionHeader = ep.section && ep.section !== currentSection
      ? `<tr><td colspan="4" style="padding:20px 0 8px;font-size:16px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;border-bottom:2px solid #1B5E20;color:#1B5E20">${ep.section}</td></tr>`
      : "";
    if (ep.section) currentSection = ep.section;

    return `${sectionHeader}
    <tr>
      <td style="padding:8px 12px"><span style="display:inline-block;padding:2px 8px;border-radius:3px;font-size:11px;font-weight:700;color:#fff;background:${methodColors[ep.method] || "#666"}">${ep.method}</span></td>
      <td style="padding:8px 12px;font-family:monospace;font-size:13px">${ep.path}</td>
      <td style="padding:8px 12px;font-size:13px">${ep.desc}</td>
      <td style="padding:8px 12px;font-size:11px;color:#666">${ep.auth}</td>
    </tr>`;
  }).join("\n");

  return `<!DOCTYPE html>
<html>
<head>
  <title>Boligents API Documentation</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; color: #1a1a1a; max-width: 1000px; margin: 0 auto; padding: 40px 20px; background: #fafafa; }
    h1 { font-size: 32px; font-weight: 900; color: #1B5E20; }
    .subtitle { color: #666; margin: 8px 0 32px; }
    .info { background: #fff; border: 2px solid #e5e5e5; border-radius: 6px; padding: 16px; margin-bottom: 24px; }
    .info code { background: #f0f0f0; padding: 2px 6px; border-radius: 3px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; background: #fff; border: 2px solid #e5e5e5; border-radius: 6px; }
    th { text-align: left; padding: 12px; border-bottom: 2px solid #e5e5e5; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; background: #fafafa; }
    tr:hover { background: #f5f5f5; }
    .footer { margin-top: 40px; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <h1>Boligents API</h1>
  <p class="subtitle">AI Agent Orchestration Platform — REST API Reference</p>

  <div class="info">
    <p><strong>Base URL:</strong> <code>http://localhost:3100/api</code></p>
    <p style="margin-top:8px"><strong>Authentication:</strong> Bearer token via <code>Authorization: Bearer &lt;token&gt;</code> header</p>
    <p style="margin-top:8px"><strong>Date Ranges:</strong> Most endpoints accept <code>?from=ISO_DATE&amp;to=ISO_DATE</code> query params</p>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:80px">Method</th>
        <th>Endpoint</th>
        <th>Description</th>
        <th style="width:100px">Auth</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>

  <div class="footer">
    <p>Boligents v1.0 — Generated at ${new Date().toISOString()}</p>
  </div>
</body>
</html>`;
}
