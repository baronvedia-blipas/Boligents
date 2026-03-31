import { and, eq, gte, lt, sql, isNotNull, desc } from "drizzle-orm";
import type { Db } from "@boligents/db";
import { issues, heartbeatRuns, costEvents, agents } from "@boligents/db";

export interface AnalyticsDateRange {
  from?: Date;
  to?: Date;
}

export function analyticsService(db: Db) {

  function dateConditions(companyId: string, range: AnalyticsDateRange = {}) {
    const issue = [eq(issues.companyId, companyId)];
    const run = [eq(heartbeatRuns.companyId, companyId)];
    const cost = [eq(costEvents.companyId, companyId)];
    if (range.from) {
      issue.push(gte(issues.createdAt, range.from));
      run.push(gte(heartbeatRuns.startedAt, range.from));
      cost.push(gte(costEvents.occurredAt, range.from));
    }
    if (range.to) {
      issue.push(lt(issues.createdAt, range.to));
      run.push(lt(heartbeatRuns.startedAt, range.to));
      cost.push(lt(costEvents.occurredAt, range.to));
    }
    return { issue, run, cost };
  }

  return {
    // Consolidated summary of all key metrics
    async summary(companyId: string, range: AnalyticsDateRange = {}) {
      const [productivity, runs, costEfficiency] = await Promise.all([
        this.productivity(companyId, range),
        this.runs(companyId, range),
        this.costEfficiency(companyId, range),
      ]);
      return { productivity, runs, costEfficiency };
    },

    // Productivity metrics
    async productivity(companyId: string, range: AnalyticsDateRange = {}) {
      const conds = dateConditions(companyId, range);

      // Average resolution time (hours) for completed issues
      const [resolutionRow] = await db
        .select({
          avgHours: sql<number>`coalesce(avg(extract(epoch from (${issues.completedAt} - ${issues.createdAt})) / 3600), 0)::float`,
          count: sql<number>`count(*)::int`,
        })
        .from(issues)
        .where(and(...conds.issue, eq(issues.status, "done"), isNotNull(issues.completedAt)));

      // Average time to start (hours)
      const [startRow] = await db
        .select({
          avgHours: sql<number>`coalesce(avg(extract(epoch from (${issues.startedAt} - ${issues.createdAt})) / 3600), 0)::float`,
        })
        .from(issues)
        .where(and(...conds.issue, isNotNull(issues.startedAt)));

      // Issues resolved by agent
      const byAgent = await db
        .select({
          agentId: issues.assigneeAgentId,
          agentName: agents.name,
          agentIcon: agents.icon,
          resolved: sql<number>`count(*)::int`,
          avgResolutionHours: sql<number>`coalesce(avg(extract(epoch from (${issues.completedAt} - ${issues.createdAt})) / 3600), 0)::float`,
        })
        .from(issues)
        .leftJoin(agents, eq(issues.assigneeAgentId, agents.id))
        .where(and(...conds.issue, eq(issues.status, "done"), isNotNull(issues.completedAt), isNotNull(issues.assigneeAgentId)))
        .groupBy(issues.assigneeAgentId, agents.name, agents.icon)
        .orderBy(desc(sql`count(*)`));

      return {
        avgResolutionTimeHours: Math.round((resolutionRow?.avgHours ?? 0) * 10) / 10,
        issuesCompleted: resolutionRow?.count ?? 0,
        avgTimeToStartHours: Math.round((startRow?.avgHours ?? 0) * 10) / 10,
        byAgent,
      };
    },

    // Run metrics
    async runs(companyId: string, range: AnalyticsDateRange = {}) {
      const conds = dateConditions(companyId, range);

      // Success rate and counts
      const [runRow] = await db
        .select({
          total: sql<number>`count(*)::int`,
          succeeded: sql<number>`count(*) filter (where ${heartbeatRuns.status} = 'succeeded')::int`,
          failed: sql<number>`count(*) filter (where ${heartbeatRuns.status} = 'failed')::int`,
          avgDurationSec: sql<number>`coalesce(avg(extract(epoch from (${heartbeatRuns.finishedAt} - ${heartbeatRuns.startedAt}))), 0)::float`,
        })
        .from(heartbeatRuns)
        .where(and(...conds.run));

      const total = runRow?.total ?? 0;
      const succeeded = runRow?.succeeded ?? 0;

      // Runs by agent
      const byAgent = await db
        .select({
          agentId: heartbeatRuns.agentId,
          agentName: agents.name,
          agentIcon: agents.icon,
          total: sql<number>`count(*)::int`,
          succeeded: sql<number>`count(*) filter (where ${heartbeatRuns.status} = 'succeeded')::int`,
          avgDurationSec: sql<number>`coalesce(avg(extract(epoch from (${heartbeatRuns.finishedAt} - ${heartbeatRuns.startedAt}))), 0)::float`,
        })
        .from(heartbeatRuns)
        .leftJoin(agents, eq(heartbeatRuns.agentId, agents.id))
        .where(and(...conds.run))
        .groupBy(heartbeatRuns.agentId, agents.name, agents.icon)
        .orderBy(desc(sql`count(*)`));

      return {
        total,
        succeeded,
        failed: runRow?.failed ?? 0,
        successRate: total > 0 ? Math.round((succeeded / total) * 1000) / 10 : 0,
        avgDurationMinutes: Math.round(((runRow?.avgDurationSec ?? 0) / 60) * 10) / 10,
        byAgent: byAgent.map((r) => ({
          ...r,
          successRate: r.total > 0 ? Math.round((r.succeeded / r.total) * 1000) / 10 : 0,
          avgDurationMinutes: Math.round((r.avgDurationSec / 60) * 10) / 10,
        })),
      };
    },

    // Cost efficiency metrics
    async costEfficiency(companyId: string, range: AnalyticsDateRange = {}) {
      const conds = dateConditions(companyId, range);

      // Total cost and tokens
      const [costRow] = await db
        .select({
          totalCostCents: sql<number>`coalesce(sum(${costEvents.costCents}), 0)::int`,
          totalInputTokens: sql<number>`coalesce(sum(${costEvents.inputTokens}), 0)::bigint`,
          totalOutputTokens: sql<number>`coalesce(sum(${costEvents.outputTokens}), 0)::bigint`,
          totalCachedTokens: sql<number>`coalesce(sum(${costEvents.cachedInputTokens}), 0)::bigint`,
        })
        .from(costEvents)
        .where(and(...conds.cost));

      // Issues completed in range
      const [issueRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(issues)
        .where(and(...conds.issue, eq(issues.status, "done"), isNotNull(issues.completedAt)));

      const totalCostCents = costRow?.totalCostCents ?? 0;
      const issuesCompleted = issueRow?.count ?? 0;

      // Cost by agent
      const byAgent = await db
        .select({
          agentId: costEvents.agentId,
          agentName: agents.name,
          agentIcon: agents.icon,
          costCents: sql<number>`coalesce(sum(${costEvents.costCents}), 0)::int`,
          inputTokens: sql<number>`coalesce(sum(${costEvents.inputTokens}), 0)::bigint`,
          outputTokens: sql<number>`coalesce(sum(${costEvents.outputTokens}), 0)::bigint`,
        })
        .from(costEvents)
        .leftJoin(agents, eq(costEvents.agentId, agents.id))
        .where(and(...conds.cost))
        .groupBy(costEvents.agentId, agents.name, agents.icon)
        .orderBy(desc(sql`sum(${costEvents.costCents})`));

      return {
        totalCostDollars: Math.round(totalCostCents) / 100,
        issuesCompleted,
        costPerIssueDollars: issuesCompleted > 0 ? Math.round((totalCostCents / issuesCompleted)) / 100 : 0,
        totalInputTokens: Number(costRow?.totalInputTokens ?? 0),
        totalOutputTokens: Number(costRow?.totalOutputTokens ?? 0),
        totalCachedTokens: Number(costRow?.totalCachedTokens ?? 0),
        tokenEfficiency: Number(costRow?.totalInputTokens ?? 0) > 0
          ? Math.round((Number(costRow?.totalOutputTokens ?? 0) / Number(costRow?.totalInputTokens ?? 1)) * 100) / 100
          : 0,
        byAgent: byAgent.map((r) => ({
          ...r,
          costDollars: Math.round(r.costCents) / 100,
        })),
      };
    },

    // Issue velocity over time (issues completed per interval)
    async velocity(companyId: string, range: AnalyticsDateRange = {}, interval: "day" | "week" = "day") {
      const conds = dateConditions(companyId, range);
      const truncFn = interval === "week" ? "week" : "day";

      const rows = await db
        .select({
          period: sql<string>`date_trunc(${sql.raw(`'${truncFn}'`)}, ${issues.completedAt})::date::text`,
          count: sql<number>`count(*)::int`,
        })
        .from(issues)
        .where(and(...conds.issue, eq(issues.status, "done"), isNotNull(issues.completedAt)))
        .groupBy(sql`date_trunc(${sql.raw(`'${truncFn}'`)}, ${issues.completedAt})`)
        .orderBy(sql`date_trunc(${sql.raw(`'${truncFn}'`)}, ${issues.completedAt})`);

      return rows;
    },

    // Cost trend over time
    async costTrend(companyId: string, range: AnalyticsDateRange = {}, interval: "day" | "week" = "day") {
      const conds = dateConditions(companyId, range);
      const truncFn = interval === "week" ? "week" : "day";

      const rows = await db
        .select({
          period: sql<string>`date_trunc(${sql.raw(`'${truncFn}'`)}, ${costEvents.occurredAt})::date::text`,
          costCents: sql<number>`coalesce(sum(${costEvents.costCents}), 0)::int`,
          inputTokens: sql<number>`coalesce(sum(${costEvents.inputTokens}), 0)::bigint`,
          outputTokens: sql<number>`coalesce(sum(${costEvents.outputTokens}), 0)::bigint`,
        })
        .from(costEvents)
        .where(and(...conds.cost))
        .groupBy(sql`date_trunc(${sql.raw(`'${truncFn}'`)}, ${costEvents.occurredAt})`)
        .orderBy(sql`date_trunc(${sql.raw(`'${truncFn}'`)}, ${costEvents.occurredAt})`);

      return rows.map((r) => ({
        ...r,
        costDollars: Math.round(r.costCents) / 100,
        inputTokens: Number(r.inputTokens),
        outputTokens: Number(r.outputTokens),
      }));
    },
  };
}
