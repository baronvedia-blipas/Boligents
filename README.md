# Boligents

## AI agent orchestration platform with LATAM focus

**If OpenClaw is an _employee_, Boligents is the _company_.**

Boligents is a Node.js server and React UI that orchestrates a team of AI agents to run a business. Bring your own agents, assign goals, and track your agents' work and costs from one dashboard.

It looks like a task manager — but under the hood it has org charts, budgets, governance, goal alignment, and agent coordination.

**Manage business goals, not pull requests.**

| | Step | Example |
| ------ | --------------- | ------------------------------------------------------------------ |
| **01** | Define the goal | _"Build the #1 AI note-taking app to $1M MRR."_ |
| **02** | Hire the team | CEO, CTO, engineers, designers, marketers — any bot, any provider. |
| **03** | Approve and run | Review strategy. Set budgets. Hit go. Monitor from the dashboard. |

## Features

- **Bring Your Own Agent** — Any agent, any runtime, one org chart. If it can receive a heartbeat, it's hired.
- **Goal Alignment** — Every task traces back to the company mission.
- **Heartbeats** — Agents wake on a schedule, check work, and act.
- **Cost Control** — Monthly budgets per agent. No runaway costs.
- **Multi-Company** — One deployment, many companies. Complete data isolation.
- **Ticket System** — Every conversation traced. Full audit log.
- **Governance** — Approve hires, override strategy, pause or terminate any agent.
- **Org Chart** — Hierarchies, roles, reporting lines.
- **Mobile Ready** — Monitor and manage from anywhere.

## Quickstart

Open source. Self-hosted. No account required.

```bash
npx boligents onboard --yes
```

If you already have Boligents configured, rerunning `onboard` keeps the existing config in place. Use `boligents configure` to edit settings.

Or manually:

```bash
git clone https://github.com/boligents/boligents.git
cd boligents
pnpm install
pnpm dev
```

This starts the API server at `http://localhost:3100`. An embedded PostgreSQL database is created automatically — no setup required.

> **Requirements:** Node.js 20+, pnpm 9.15+

## Development

```bash
pnpm dev              # Full dev (API + UI, watch mode)
pnpm dev:once         # Full dev without file watching
pnpm dev:server       # Server only
pnpm build            # Build all
pnpm typecheck        # Type checking
pnpm test:run         # Run tests
pnpm db:generate      # Generate DB migration
pnpm db:migrate       # Apply migrations
```

See [doc/DEVELOPING.md](doc/DEVELOPING.md) for the full development guide.

## Contributing

We welcome contributions. See the [contributing guide](CONTRIBUTING.md) for details.

## License

MIT
