import { pgTable, uuid, text, timestamp, boolean, jsonb, uniqueIndex } from "drizzle-orm/pg-core";
import { companies } from "./companies.js";

export const integrations = pgTable(
  "integrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id),
    type: text("type").notNull().default("slack"),
    config: jsonb("config").$type<{
      webhookUrl?: string;
      channelId?: string;
      botToken?: string;
      signingSecret?: string;
    }>(),
    enabled: boolean("enabled").notNull().default(true),
    events: text("events")
      .array()
      .notNull()
      .default([
        "issue.created",
        "issue.status_changed",
        "approval.created",
        "approval.decided",
        "agent.run.failed",
      ]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyTypeUniqueIdx: uniqueIndex("integrations_company_type_idx").on(
      table.companyId,
      table.type,
    ),
  }),
);
