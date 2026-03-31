---
name: boligents-db-dev
description: Database development guide for Boligents - Drizzle ORM schema definitions, migrations, queries, and PostgreSQL patterns
---

# Boligents Database Development Guide

## Schema Definition Pattern
Location: `packages/db/src/schema/`

```typescript
import { pgTable, uuid, text, timestamp, integer, boolean, jsonb, uniqueIndex, index } from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { companies } from "./companies.js";
import { agents } from "./agents.js";

export const myTable = pgTable(
  "my_table",  // snake_case table name
  {
    // Always include these 3
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id").notNull().references(() => companies.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),

    // Your columns
    name: text("name").notNull(),
    description: text("description"),
    status: text("status").notNull().default("active"),
    priority: integer("priority").notNull().default(0),
    isEnabled: boolean("is_enabled").notNull().default(true),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),

    // Foreign keys
    assigneeAgentId: uuid("assignee_agent_id").references(() => agents.id),

    // Self-referential
    parentId: uuid("parent_id").references((): AnyPgColumn => myTable.id),
  },
  (table) => ({
    companyStatusIdx: index("my_table_company_status_idx").on(table.companyId, table.status),
    nameUniqueIdx: uniqueIndex("my_table_name_unique_idx").on(table.companyId, table.name),
  }),
);
```

## After Creating Schema

1. Export from `packages/db/src/schema/index.ts`
2. Generate migration: `pnpm db:migrate`
3. Migration files appear in `packages/db/src/migrations/` as `NNNN_*.sql`

## Query Patterns (Drizzle ORM)

```typescript
import { eq, and, or, inArray, gte, lt, desc, asc, sql, isNull } from "drizzle-orm";

// SELECT with conditions
const rows = await db.select()
  .from(myTable)
  .where(and(
    eq(myTable.companyId, companyId),
    eq(myTable.status, "active"),
  ))
  .orderBy(desc(myTable.createdAt));

// SELECT single row
const row = await db.select()
  .from(myTable)
  .where(eq(myTable.id, id))
  .then((rows) => rows[0] ?? null);

// INSERT with returning
const created = await db.insert(myTable)
  .values({ name, companyId, description })
  .returning()
  .then((rows) => rows[0]);

// UPDATE with returning
const updated = await db.update(myTable)
  .set({ name: "new name", updatedAt: new Date() })
  .where(eq(myTable.id, id))
  .returning()
  .then((rows) => rows[0] ?? null);

// DELETE
await db.delete(myTable).where(eq(myTable.id, id));

// UPSERT
await db.insert(myTable)
  .values({ companyId, name })
  .onConflictDoUpdate({
    target: myTable.companyId,
    set: { name: "updated" },
  });

// TRANSACTION
const result = await db.transaction(async (tx) => {
  const a = await tx.insert(tableA).values({...}).returning();
  await tx.update(tableB).set({...}).where(eq(tableB.id, id));
  return a[0];
});

// RAW SQL aggregation
const spend = await db.select({
  companyId: costEvents.companyId,
  total: sql<number>`coalesce(sum(${costEvents.costCents}), 0)::int`,
}).from(costEvents)
  .where(and(
    inArray(costEvents.companyId, companyIds),
    gte(costEvents.occurredAt, start),
  ))
  .groupBy(costEvents.companyId);

// JOIN
const rows = await db.select({
  issue: issues,
  agent: agents,
}).from(issues)
  .leftJoin(agents, eq(issues.assigneeAgentId, agents.id))
  .where(eq(issues.companyId, companyId));
```

## DB Connection Config
Priority: `DATABASE_URL` env > `.env` file > `config.json` > embedded PostgreSQL

## Column Type Reference
| Drizzle Type | PostgreSQL | TypeScript |
|---|---|---|
| `uuid("col")` | UUID | string |
| `text("col")` | TEXT | string |
| `integer("col")` | INTEGER | number |
| `boolean("col")` | BOOLEAN | boolean |
| `timestamp("col", { withTimezone: true })` | TIMESTAMPTZ | Date |
| `jsonb("col").$type<T>()` | JSONB | T |
| `serial("col")` | SERIAL | number |
