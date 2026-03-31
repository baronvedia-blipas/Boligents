---
name: boligents-architecture
description: Complete architecture map of the Boligents codebase - directory structure, patterns, conventions, and how all pieces connect
---

# Boligents Architecture Guide

Boligents is a fork of Paperclip - an AI agent orchestration platform.

## Monorepo Structure

```
Boligents/
├── cli/                          # CLI tool (paperclipai command)
│   ├── src/commands/             # onboard, run, doctor, configure, db-backup
│   ├── src/prompts/              # Interactive prompts (database, llm, storage)
│   └── src/config/schema.ts      # Config validation schema
├── server/                       # Express REST API (port 3100)
│   ├── src/app.ts                # Express app setup, middleware, route mounting
│   ├── src/index.ts              # Server entry point
│   ├── src/routes/               # Route handlers (factory pattern)
│   │   ├── agents.ts             # Agent CRUD, hiring, permissions
│   │   ├── issues.ts             # Issues/tasks, checkout, comments
│   │   ├── companies.ts          # Company CRUD, branding, export/import
│   │   ├── approvals.ts          # Governance approval workflows
│   │   ├── projects.ts           # Project management
│   │   ├── goals.ts              # Goal hierarchy
│   │   ├── routines.ts           # Recurring task schedules
│   │   ├── company-skills.ts     # Skill library management
│   │   ├── execution-workspaces.ts # Workspace provisioning
│   │   └── authz.ts              # Auth helpers (assertCompanyAccess, getActorInfo)
│   ├── src/services/             # Business logic (factory functions)
│   │   ├── agents.ts
│   │   ├── issues.ts
│   │   ├── companies.ts
│   │   ├── approvals.ts
│   │   ├── company-skills.ts
│   │   ├── heartbeat.ts          # Heartbeat scheduler and execution
│   │   └── index.ts              # Barrel export
│   ├── src/middleware/
│   │   ├── auth.ts               # Actor resolution (board/agent/none)
│   │   ├── validate.ts           # Zod schema validation
│   │   ├── error-handler.ts      # HttpError + ZodError handling
│   │   ├── logger.ts             # Pino HTTP logging
│   │   └── board-mutation-guard.ts
│   ├── src/realtime/
│   │   └── live-events-ws.ts     # WebSocket live events
│   ├── src/errors.ts             # HttpError class + factories
│   ├── src/onboarding-assets/    # Default agent instructions
│   └── src/__tests__/            # Vitest + supertest tests
├── ui/                           # React 19 + Vite frontend
│   ├── src/App.tsx               # Route definitions (React Router v6)
│   ├── src/main.tsx              # Entry + context providers
│   ├── src/pages/                # Page components
│   ├── src/components/
│   │   ├── ui/                   # Primitives (Button, Badge, Card, Dialog)
│   │   ├── Sidebar.tsx
│   │   └── Layout.tsx
│   ├── src/api/                  # API client modules
│   │   ├── client.ts             # HTTP client (fetch + credentials)
│   │   ├── issues.ts
│   │   ├── agents.ts
│   │   └── companies.ts
│   ├── src/context/              # React contexts
│   │   ├── CompanyContext.tsx
│   │   ├── LiveUpdatesContext.tsx
│   │   └── SidebarContext.tsx
│   ├── src/lib/
│   │   ├── router.tsx            # Company-prefix routing wrapper
│   │   ├── queryKeys.ts          # React Query cache keys
│   │   └── utils.ts              # cn() helper
│   └── src/index.css             # Tailwind theme (oklch CSS vars)
├── packages/
│   ├── db/                       # Database layer
│   │   ├── src/schema/           # Drizzle ORM table definitions
│   │   ├── src/migrations/       # SQL migration files
│   │   ├── src/client.ts         # DB connection + migration
│   │   └── src/runtime-config.ts # Config resolution
│   ├── shared/                   # Shared types, Zod schemas
│   ├── adapter-utils/            # Adapter SDK
│   │   └── src/types.ts          # ServerAdapterModule interface
│   ├── adapters/                 # LLM adapters
│   │   ├── claude-local/
│   │   ├── codex-local/
│   │   ├── gemini-local/
│   │   ├── cursor-local/
│   │   ├── opencode-local/
│   │   ├── openclaw-gateway/
│   │   └── pi-local/
│   └── plugins/                  # Plugin SDK (alpha)
├── skills/                       # Built-in platform skills
├── tests/e2e/                    # Playwright E2E tests
├── docker/                       # Docker configuration
├── docs/                         # Documentation
└── evals/                        # Evaluation suite

```

## Key Conventions

### Naming
- **Database columns:** snake_case (`company_id`, `created_at`)
- **TypeScript:** camelCase (auto-converted by Drizzle)
- **Routes:** RESTful with company scoping (`/api/companies/:companyId/issues`)
- **Files:** kebab-case (`company-skills.ts`)
- **Components:** PascalCase (`MetricCard.tsx`)

### Architecture Patterns
1. **Route Factory:** `function routeName(db: Db) { return Router(); }`
2. **Service Factory:** `function serviceName(db: Db) { return { method1, method2 }; }`
3. **Validation:** Zod schemas via `validate(schema)` middleware
4. **Auth:** `req.actor` populated by auth middleware, checked via `assertCompanyAccess(req, companyId)`
5. **Errors:** Throw `HttpError` instances (`badRequest`, `notFound`, `forbidden`, `conflict`)
6. **Activity Logging:** `logActivity(db, { companyId, action, entityType, entityId })`
7. **Multi-tenant:** All data scoped by `companyId`

### Build Order
UI -> Plugin SDK -> Server (server bundles UI as ui-dist/)

### Package Manager
pnpm 9.15+ with workspace protocol

### Key Tech Stack
- **Backend:** Node.js + Express 5 + TypeScript
- **Frontend:** React 19 + Vite 6 + Tailwind CSS 4 + Radix/shadcn
- **Database:** PostgreSQL via Drizzle ORM
- **Auth:** better-auth
- **Realtime:** WebSockets (ws)
- **Testing:** Vitest + supertest + Playwright
- **State:** React Query (TanStack Query) + React Context
