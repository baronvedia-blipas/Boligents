---
name: boligents-deploy
description: Deployment guide for Boligents - Docker, docker-compose, build process, environment variables, and production configuration
---

# Boligents Deployment Guide

## Quick Start (Development)
```bash
git clone <repo>
cd Boligents
pnpm install
pnpm dev          # Starts server + UI on port 3100
```

## Docker Deployment

### docker-compose.yml
```yaml
services:
  postgres:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: boligents
      POSTGRES_PASSWORD: boligents
      POSTGRES_DB: boligents
    ports: ["5432:5432"]
    volumes: [pgdata:/var/lib/postgresql/data]

  server:
    build: .
    ports: ["3100:3100"]
    environment:
      DATABASE_URL: postgres://boligents:boligents@postgres:5432/boligents
      PORT: "3100"
      SERVE_UI: "true"
      PAPERCLIP_DEPLOYMENT_MODE: authenticated
    depends_on: [postgres]
    volumes: [boligents-data:/boligents]

volumes:
  pgdata:
  boligents-data:
```

### Build & Run
```bash
docker compose build
docker compose up -d
```

## Build Process
Build order is critical: UI -> Plugin SDK -> Server

```bash
pnpm build          # Builds all packages in correct order
```

Individual builds:
```bash
pnpm --filter @boligents/ui build       # Vite build
pnpm --filter @boligents/server build   # TypeScript compile
pnpm --filter paperclipai build           # CLI esbuild bundle
```

## Environment Variables

### Required
```bash
DATABASE_URL=postgres://user:pass@host:5432/dbname
```

### Server Config
```bash
PORT=3100
SERVE_UI=true
PAPERCLIP_DEPLOYMENT_MODE=authenticated  # or local_trusted
```

### Agent API Keys
```bash
ANTHROPIC_API_KEY=sk-...     # Claude agents
OPENAI_API_KEY=sk-...        # Codex agents
GOOGLE_API_KEY=...           # Gemini agents
```

### Instance Config
```bash
PAPERCLIP_HOME=~/.paperclip
PAPERCLIP_INSTANCE_ID=default
PAPERCLIP_CONFIG=/path/to/config.json
```

## Database Migrations
```bash
pnpm db:migrate
```
Migrations: SQL files in `packages/db/src/migrations/`
Tracked via `__drizzle_migrations` table.

## Production Checklist
1. Set `PAPERCLIP_DEPLOYMENT_MODE=authenticated`
2. Configure external PostgreSQL (not embedded)
3. Set strong auth secrets
4. Configure S3 for asset storage (optional)
5. Set agent API keys as sealed environment variables
6. Enable SSL/TLS via reverse proxy (nginx)
7. Set up backup schedule for PostgreSQL
8. Configure monitoring and log aggregation
9. Set budget limits per agent
10. Test heartbeat scheduler
