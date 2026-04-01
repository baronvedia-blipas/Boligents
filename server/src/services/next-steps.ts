import { eq, and, sql } from "drizzle-orm";
import type { Db } from "@boligents/db";
import { agents, issues, goals, projects, integrations } from "@boligents/db";

export interface NextStep {
  id: string;
  priority: number;       // 1 = highest
  type: "action" | "info" | "warning";
  icon: string;           // emoji
  title: string;
  description: string;
  actionLabel?: string;   // button text
  actionUrl?: string;     // where the button navigates
  dismissible: boolean;
}

export function nextStepsService(db: Db) {
  return {
    async getNextSteps(companyId: string): Promise<NextStep[]> {
      const steps: NextStep[] = [];

      // 1. Check if company has any agents
      const agentList = await db.select({ id: agents.id, status: agents.status, role: agents.role })
        .from(agents)
        .where(and(eq(agents.companyId, companyId), sql`${agents.status} != 'terminated'`));

      if (agentList.length === 0) {
        steps.push({
          id: "no-agents",
          priority: 1,
          type: "action",
          icon: "🤖",
          title: "Hire your first agent",
          description: "Your company has no agents yet. Create a CEO agent to get started, or install a team from the Marketplace.",
          actionLabel: "Go to Marketplace",
          actionUrl: "/marketplace",
          dismissible: false,
        });
        return steps; // Nothing else matters without agents
      }

      // 2. Check if there's a CEO
      const hasCeo = agentList.some(a => a.role === "ceo");
      if (!hasCeo) {
        steps.push({
          id: "no-ceo",
          priority: 1,
          type: "warning",
          icon: "👔",
          title: "No CEO agent found",
          description: "Every company needs a CEO to coordinate the team. Create one or assign the CEO role to an existing agent.",
          actionLabel: "Create Agent",
          actionUrl: "/agents/new",
          dismissible: false,
        });
      }

      // 3. Check if company has a goal
      const goalList = await db.select({ id: goals.id })
        .from(goals)
        .where(eq(goals.companyId, companyId));

      if (goalList.length === 0) {
        steps.push({
          id: "no-goal",
          priority: 2,
          type: "action",
          icon: "🎯",
          title: "Define your company goal",
          description: "A clear goal helps agents understand what they're working towards. Set your company mission.",
          actionLabel: "Set Goal",
          actionUrl: "/goals",
          dismissible: true,
        });
      }

      // 4. Check if there are any issues/tasks
      const issueList = await db.select({ id: issues.id, status: issues.status })
        .from(issues)
        .where(eq(issues.companyId, companyId));

      if (issueList.length === 0) {
        steps.push({
          id: "no-issues",
          priority: 2,
          type: "action",
          icon: "📋",
          title: "Create your first task",
          description: "Tasks are how agents know what to work on. Create an issue and assign it to an agent.",
          actionLabel: "New Issue",
          actionUrl: "/issues",
          dismissible: true,
        });
      }

      // 5. Check if any agents have errors
      const errorAgents = agentList.filter(a => a.status === "error");
      if (errorAgents.length > 0) {
        steps.push({
          id: "agent-errors",
          priority: 1,
          type: "warning",
          icon: "⚠️",
          title: `${errorAgents.length} agent${errorAgents.length > 1 ? "s" : ""} with errors`,
          description: "Some agents have encountered errors and need attention. Check their configuration and retry.",
          actionLabel: "View Agents",
          actionUrl: "/agents",
          dismissible: true,
        });
      }

      // 6. Check if any agents are paused
      const pausedAgents = agentList.filter(a => a.status === "paused");
      if (pausedAgents.length > 0) {
        steps.push({
          id: "agents-paused",
          priority: 3,
          type: "info",
          icon: "⏸️",
          title: `${pausedAgents.length} agent${pausedAgents.length > 1 ? "s" : ""} paused`,
          description: "Paused agents won't pick up new tasks. Resume them when ready.",
          actionLabel: "View Agents",
          actionUrl: "/agents",
          dismissible: true,
        });
      }

      // 7. Check if there are blocked issues
      const blockedIssues = issueList.filter(i => i.status === "blocked");
      if (blockedIssues.length > 0) {
        steps.push({
          id: "blocked-issues",
          priority: 2,
          type: "warning",
          icon: "🚫",
          title: `${blockedIssues.length} blocked task${blockedIssues.length > 1 ? "s" : ""}`,
          description: "Some tasks are blocked and need your attention to unblock.",
          actionLabel: "View Issues",
          actionUrl: "/issues",
          dismissible: true,
        });
      }

      // 8. Check if no project exists
      const projectList = await db.select({ id: projects.id })
        .from(projects)
        .where(eq(projects.companyId, companyId));

      if (projectList.length === 0 && issueList.length > 0) {
        steps.push({
          id: "no-project",
          priority: 3,
          type: "info",
          icon: "📁",
          title: "Organize with a project",
          description: "Group related tasks under a project for better tracking and reporting.",
          actionLabel: "Create Project",
          actionUrl: "/projects",
          dismissible: true,
        });
      }

      // 9. Check Slack integration
      let hasSlack = false;
      try {
        const slackIntegration = await db.select({ id: integrations.id })
          .from(integrations)
          .where(and(eq(integrations.companyId, companyId), eq(integrations.type, "slack"), eq(integrations.enabled, true)));
        hasSlack = slackIntegration.length > 0;
      } catch { /* table might not exist */ }

      if (!hasSlack && agentList.length >= 3) {
        steps.push({
          id: "setup-slack",
          priority: 4,
          type: "info",
          icon: "💬",
          title: "Connect Slack notifications",
          description: "Get notified in Slack when agents complete tasks, need approvals, or encounter errors.",
          actionLabel: "Setup Slack",
          actionUrl: "/integrations",
          dismissible: true,
        });
      }

      // 10. Check if all issues are done (success state!)
      const openIssues = issueList.filter(i => !["done", "cancelled"].includes(i.status));
      const doneIssues = issueList.filter(i => i.status === "done");
      if (openIssues.length === 0 && doneIssues.length > 0) {
        steps.push({
          id: "all-done",
          priority: 5,
          type: "info",
          icon: "🎉",
          title: "All tasks completed!",
          description: "Great work! Your team has completed all assigned tasks. Create new tasks to keep them busy.",
          actionLabel: "New Issue",
          actionUrl: "/issues",
          dismissible: true,
        });
      }

      // Sort by priority
      steps.sort((a, b) => a.priority - b.priority);

      return steps;
    },
  };
}
