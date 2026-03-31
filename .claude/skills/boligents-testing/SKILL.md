---
name: boligents-testing
description: Testing patterns for Boligents - Vitest unit tests, supertest API tests, and Playwright E2E tests
---

# Boligents Testing Guide

## Test Framework
- **Unit/Integration:** Vitest
- **API Routes:** Vitest + supertest
- **E2E:** Playwright

## Running Tests
```bash
pnpm test              # Watch mode (all packages)
pnpm test:run          # Run once
pnpm test:e2e          # Playwright E2E
pnpm test:e2e:headed   # E2E with visible browser
```

## API Route Test Pattern
Location: `server/src/__tests__/`

```typescript
import { describe, expect, it, vi, beforeEach } from "vitest";
import request from "supertest";
import express from "express";

// Hoist mocks BEFORE imports
const mockService = vi.hoisted(() => ({
  list: vi.fn(),
  getById: vi.fn(),
  create: vi.fn(),
}));

// Mock service modules
vi.mock("../services/index.js", () => ({
  widgetService: () => mockService,
}));

// Import route AFTER mocks
const { widgetRoutes } = await import("../routes/widgets.js");

describe("Widget Routes", () => {
  let app: express.Express;

  beforeEach(() => {
    vi.clearAllMocks();
    app = express();
    app.use(express.json());
    // Mock auth middleware
    app.use((req, _res, next) => {
      req.actor = { type: "board", userId: "test-user", isInstanceAdmin: true };
      next();
    });
    app.use("/api", widgetRoutes(null as any));
  });

  it("lists widgets", async () => {
    mockService.list.mockResolvedValue([{ id: "1", name: "Test" }]);

    const res = await request(app)
      .get("/api/companies/test-co/widgets")
      .expect(200);

    expect(res.body).toHaveLength(1);
    expect(mockService.list).toHaveBeenCalledWith("test-co");
  });

  it("creates widget with validation", async () => {
    mockService.create.mockResolvedValue({ id: "new", name: "Created" });

    await request(app)
      .post("/api/companies/test-co/widgets")
      .send({ name: "Created" })
      .expect(201);
  });
});
```

## E2E Test Pattern
Location: `tests/e2e/`
Config: `tests/e2e/playwright.config.ts`

```typescript
import { test, expect } from "@playwright/test";

test("can view dashboard", async ({ page }) => {
  await page.goto("http://localhost:3100");
  await expect(page.locator("text=DASHBOARD")).toBeVisible();
});

test("can create issue", async ({ page }) => {
  await page.goto("http://localhost:3100/KOM/issues");
  await page.click("text=New Issue");
  await page.fill("[placeholder='Issue title']", "Test Issue");
  await page.click("text=Create Issue");
  await expect(page.locator("text=Test Issue")).toBeVisible();
});
```

## Playwright Config
```typescript
// tests/e2e/playwright.config.ts
{
  timeout: 60_000,
  retries: 0,
  use: { headless: true, screenshot: "only-on-failure" },
  webServer: {
    command: "pnpm paperclipai run",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: true,
  },
}
```

## Vitest Workspace
Root `vitest.config.ts` defines projects: db, adapters, server, ui, cli.
Each package has its own `vitest.config.ts`.
