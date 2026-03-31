---
name: boligents-skill-creator
description: How to create, import, and manage platform skills in Boligents - SKILL.md format, directory structure, import methods
---

# Boligents Skill Creator Guide

## Skill Directory Structure
```
my-skill/
├── SKILL.md              # Required - main definition
├── README.md             # Optional - documentation
├── settings.json         # Optional - configuration
├── .claude-plugin/       # Optional - Claude plugin config
├── references/           # Optional - reference docs
│   ├── api-reference.md
│   └── guide.md
├── scripts/              # Optional - executable scripts
├── assets/               # Optional - images, diagrams
└── expected_outputs/     # Optional - example outputs
```

## SKILL.md Format
```markdown
---
name: my-skill-name
description: >
  One-line description of what this skill does.
  Used for skill discovery and filtering.
---

# Skill Title

## When to Use
Describe when this skill should be activated.

## Workflow

### Step 1: Do something
Instructions...

### Step 2: Do something else
Instructions...

## API Reference
Document any APIs the skill uses.

## Examples
Show usage examples.
```

## Importing Skills

### Via Boligents UI
1. Go to **Skills** page in sidebar
2. Use the input field: "Paste path, GitHub URL, or skills.sh command"
3. Click **Add**

### Via API
```bash
POST /api/companies/{companyId}/skills/import
{
  "source": {
    "type": "github",
    "url": "https://github.com/user/repo",
    "ref": "main"
  },
  "skillSlug": "my-skill",
  "trustLevel": "community"
}
```

### Via Local Path
```bash
POST /api/companies/{companyId}/skills/import
{
  "source": {
    "type": "local",
    "url": "/absolute/path/to/skill-directory"
  }
}
```

## Assigning Skills to Agents
1. Go to Agent → Configuration tab
2. Scroll to "Company Skills" section
3. Check the skills you want to enable
4. Skills are synced on next heartbeat

## How Skills Are Loaded at Runtime
1. Agent heartbeat triggers
2. `companySkillService.listRuntimeSkillEntries()` resolves available skills
3. Adapter's `syncSkills()` creates symlinks in agent's skill directory
4. Claude Code discovers skills via `--add-dir` flag
5. Agent can now use skill commands (e.g., `/my-skill`)

## Skill Discovery Paths
The system scans 39+ directories for skills:
- `.claude/skills/` - Project-level
- `skills/` - Repository root
- `.agents/skills/` - Agent-specific
- Company skill library (imported via API)

## Creating a Skill for Boligents

### Example: Deployment Checker Skill
```markdown
---
name: deploy-checker
description: Verify deployment readiness by checking build, tests, env vars, and infrastructure
---

# Deploy Checker

## Workflow

### Step 1: Build Verification
Run `pnpm build` and verify no errors.

### Step 2: Test Suite
Run `pnpm test:run` and ensure all tests pass.

### Step 3: Environment Check
Verify all required env vars are set:
- DATABASE_URL
- PAPERCLIP_DEPLOYMENT_MODE

### Step 4: Report
Generate deployment readiness report.
```
