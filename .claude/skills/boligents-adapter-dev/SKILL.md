---
name: boligents-adapter-dev
description: How to create and modify LLM adapters in Boligents - the interface, execution flow, skill injection, and session management
---

# Boligents Adapter Development Guide

## Adapter Interface
Location: `packages/adapter-utils/src/types.ts`

Every adapter must implement `ServerAdapterModule`:

```typescript
interface ServerAdapterModule {
  type: string;                    // e.g., "claude_local"
  execute(ctx: AdapterExecutionContext): Promise<AdapterExecutionResult>;  // Required
  testEnvironment(ctx): Promise<AdapterEnvironmentTestResult>;            // Required
  listSkills?: (ctx) => Promise<AdapterSkillSnapshot>;                    // Optional
  syncSkills?: (ctx, desiredSkills) => Promise<AdapterSkillSnapshot>;     // Optional
  sessionCodec?: AdapterSessionCodec;                                     // Optional
  sessionManagement?: AdapterSessionManagement;                           // Optional
  models?: AdapterModel[];                                                // Optional
  listModels?: () => Promise<AdapterModel[]>;                            // Optional
  agentConfigurationDoc?: string;                                         // Optional
  supportsLocalAgentJwt?: boolean;                                        // Optional
}
```

## Execution Context (what the adapter receives)
```typescript
interface AdapterExecutionContext {
  runId: string;
  agent: AdapterAgent;          // { id, name, role, companyId, ... }
  runtime: AdapterRuntime;      // { cwd, env, timeoutSec, graceSec }
  config: Record<string, unknown>;  // Agent's adapterConfig
  context: Record<string, unknown>; // Wake context, workspace, etc.
  onLog: (stream: "stdout"|"stderr", chunk: string) => Promise<void>;
  onMeta?: (meta) => Promise<void>;
  onSpawn?: (meta: { pid, startedAt }) => Promise<void>;
  authToken?: string;           // Short-lived JWT for API calls
}
```

## Execution Result (what the adapter returns)
```typescript
interface AdapterExecutionResult {
  exitCode: number | null;
  signal: string | null;
  timedOut: boolean;
  errorMessage?: string | null;
  usage?: { inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens };
  sessionId?: string | null;
  provider?: string;
  model?: string;
  costUsd?: number;
  clearSession?: boolean;
}
```

## How Claude Adapter Works
Location: `packages/adapters/claude-local/src/server/execute.ts`

### Execution Flow:
1. **Build runtime config** - merge agent config + workspace + env vars
2. **Inject env vars** - PAPERCLIP_AGENT_ID, PAPERCLIP_API_URL, PAPERCLIP_RUN_ID, etc.
3. **Build skills directory** - create temp `.claude/skills/` with symlinks
4. **Spawn CLI process**:
   ```bash
   claude --print --output-format stream-json --verbose \
     --model claude-sonnet-4-6 \
     --max-turns 300 \
     --append-system-prompt-file /path/to/AGENTS.md \
     --add-dir /tmp/paperclip-skills-XXXXX \
     [--resume sessionId]
   ```
5. **Parse JSON stream output** - extract usage, logs, session ID
6. **Return result** with exit code, token usage, session params

### Environment Variables Injected
```
PAPERCLIP_AGENT_ID        - Agent UUID
PAPERCLIP_COMPANY_ID      - Company UUID
PAPERCLIP_API_URL          - API base URL
PAPERCLIP_API_KEY          - Short-lived JWT
PAPERCLIP_RUN_ID           - Current run UUID
PAPERCLIP_TASK_ID          - Issue that triggered wakeup
PAPERCLIP_WAKE_REASON      - timer|assignment|on_demand|automation|issue_comment_mentioned
PAPERCLIP_WORKSPACE_CWD    - Working directory
```

## Registering a New Adapter
Location: `server/src/adapters/registry.ts`

```typescript
import { execute as myExecute } from "@boligents/adapter-my-llm/server";
import { models as myModels } from "@boligents/adapter-my-llm";

const myAdapter: ServerAdapterModule = {
  type: "my_llm_local",
  execute: myExecute,
  testEnvironment: myTestEnvironment,
  models: myModels,
  supportsLocalAgentJwt: true,
};

// Add to the adaptersByType Map
const adaptersByType = new Map([
  // ... existing adapters
  [myAdapter.type, myAdapter],
]);
```

## Skill Injection Patterns
- **Claude:** Temp dir + `--add-dir` flag
- **Gemini:** Permanent symlinks in `~/.gemini/skills/`
- **Codex/Others:** Similar temp dir pattern

## Session Codec
For stateful execution across heartbeats:
```typescript
export const sessionCodec: AdapterSessionCodec = {
  deserialize(raw) { return { sessionId, cwd, workspaceId }; },
  serialize(params) { return { sessionId, cwd, workspaceId }; },
  getDisplayId(params) { return sessionId; },
};
```
