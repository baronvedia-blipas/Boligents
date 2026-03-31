---
name: boligents-api-dev
description: How to create, modify, and extend REST API endpoints in Boligents - route patterns, services, validation, auth, and error handling
---

# Boligents API Development Guide

## Adding a New Endpoint (Step by Step)

### Step 1: Define Zod Schema
Location: `packages/shared/src/schemas/`

```typescript
import { z } from "zod";

export const createWidgetSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
});

export type CreateWidgetInput = z.infer<typeof createWidgetSchema>;
```

### Step 2: Create DB Table (if needed)
Location: `packages/db/src/schema/widgets.ts`

```typescript
import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { companies } from "./companies.js";

export const widgets = pgTable("widgets", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
```

Export from `packages/db/src/schema/index.ts` and run `pnpm db:migrate`.

### Step 3: Create Service
Location: `server/src/services/widgets.ts`

```typescript
import { and, eq, desc } from "drizzle-orm";
import type { Db } from "@boligents/db";
import { widgets } from "@boligents/db";
import { notFound } from "../errors.js";

export function widgetService(db: Db) {
  return {
    create: (companyId: string, data: Omit<typeof widgets.$inferInsert, "companyId">) =>
      db.insert(widgets).values({ ...data, companyId }).returning().then((rows) => rows[0]),

    getById: async (id: string) => {
      const row = await db.select().from(widgets).where(eq(widgets.id, id)).then((rows) => rows[0]);
      if (!row) throw notFound("Widget not found");
      return row;
    },

    listByCompany: (companyId: string) =>
      db.select().from(widgets)
        .where(eq(widgets.companyId, companyId))
        .orderBy(desc(widgets.createdAt)),

    update: (id: string, data: Partial<typeof widgets.$inferInsert>) =>
      db.update(widgets)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(widgets.id, id))
        .returning()
        .then((rows) => rows[0] ?? null),

    delete: (id: string) =>
      db.delete(widgets).where(eq(widgets.id, id)),
  };
}
```

Export from `server/src/services/index.ts`.

### Step 4: Create Route
Location: `server/src/routes/widgets.ts`

```typescript
import { Router } from "express";
import type { Db } from "@boligents/db";
import { createWidgetSchema } from "@boligents/shared";
import { validate } from "../middleware/validate.js";
import { widgetService } from "../services/index.js";
import { assertCompanyAccess, getActorInfo } from "./authz.js";

export function widgetRoutes(db: Db) {
  const router = Router();
  const svc = widgetService(db);

  router.get("/companies/:companyId/widgets", async (req, res) => {
    const { companyId } = req.params;
    assertCompanyAccess(req, companyId);
    res.json(await svc.listByCompany(companyId));
  });

  router.post("/companies/:companyId/widgets", validate(createWidgetSchema), async (req, res) => {
    const { companyId } = req.params;
    assertCompanyAccess(req, companyId);
    const widget = await svc.create(companyId, req.body);
    res.status(201).json(widget);
  });

  router.patch("/widgets/:id", async (req, res) => {
    const existing = await svc.getById(req.params.id);
    assertCompanyAccess(req, existing.companyId);
    const updated = await svc.update(req.params.id, req.body);
    res.json(updated);
  });

  router.delete("/widgets/:id", async (req, res) => {
    const existing = await svc.getById(req.params.id);
    assertCompanyAccess(req, existing.companyId);
    await svc.delete(req.params.id);
    res.status(204).end();
  });

  return router;
}
```

### Step 5: Mount in app.ts (~line 142)
```typescript
api.use(widgetRoutes(db));
```

## Auth Patterns

### Actor Types
```typescript
req.actor =
  | { type: "board", userId, companyIds?, isInstanceAdmin }  // Human
  | { type: "agent", agentId, companyId }                    // AI agent
  | { type: "none" }                                          // Unauthenticated
```

### Permission Checks
```typescript
import { assertCompanyAccess, assertBoard, getActorInfo } from "./authz.js";

assertCompanyAccess(req, companyId);  // Anyone with company access
assertBoard(req);                      // Board-only
const actor = getActorInfo(req);       // { actorType, actorId, agentId? }
```

### Run Tracing
All mutating agent requests must include header:
```
X-Paperclip-Run-Id: <runId>
```

## Error Handling
```typescript
import { badRequest, notFound, forbidden, conflict, unprocessable } from "../errors.js";

throw notFound("Widget not found");
throw badRequest("Name is required");
throw forbidden("Only CEO can perform this action");
throw conflict("Widget already exists", { existingId: "..." });
```

## Database Query Patterns (Drizzle ORM)
```typescript
// Select
db.select().from(widgets).where(and(eq(widgets.companyId, id), eq(widgets.status, "active")))

// Insert
db.insert(widgets).values({ name, companyId }).returning().then(rows => rows[0])

// Update
db.update(widgets).set({ name: "new" }).where(eq(widgets.id, id)).returning()

// Delete
db.delete(widgets).where(eq(widgets.id, id))

// Transaction
db.transaction(async (tx) => {
  await tx.insert(...);
  await tx.update(...);
})

// Raw SQL
sql<number>`coalesce(sum(${costEvents.costCents}), 0)::int`
```

## WebSocket Events
Endpoint: `/api/companies/{companyId}/events/ws`
- Auth: Bearer token or query param `token`
- Events: JSON objects, company-scoped
- Heartbeat: ping/pong every 30s
