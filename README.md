# create-ai-agent

> Scaffold production-ready AI agent workspaces in seconds.

```bash
npx @webbywisp/create-ai-agent my-workspace
```

## What it does

Generates a complete, structured workspace for your AI agent — SOUL.md, AGENTS.md, memory system, heartbeat config, ops guide, and more. Works with OpenClaw, Claude Code, Cursor, or as a generic agent workspace.

## Quick Start

```bash
# Interactive wizard (recommended)
npx @webbywisp/create-ai-agent my-workspace

# Non-interactive with defaults
npx @webbywisp/create-ai-agent my-workspace --yes

# Dry run — preview without writing
npx @webbywisp/create-ai-agent my-workspace --dry-run

# Specific template + platform
npx @webbywisp/create-ai-agent my-workspace --template solo --platform openclaw
```

## Commands

```
create-ai-agent [directory]          Scaffold a new workspace (default)
create-ai-agent init [directory]     Scaffold a new workspace
create-ai-agent add <file>           Add a file to an existing workspace
create-ai-agent validate             Check workspace for missing files
create-ai-agent list-templates       Show available templates + platforms
```

## Options

```
-t, --template <name>    Template: solo | team-lead | sub-agent | minimal
-p, --platform <name>    Platform: openclaw | claude-code | cursor | custom
--no-git                 Skip git initialization
--no-interactive         Use defaults, skip prompts (CI mode)
-y, --yes                Accept all defaults
--dry-run                Preview without writing files
--force                  Overwrite existing files
```

## Templates

| Template | Description | Files |
|----------|-------------|-------|
| `solo` | Single agent, all responsibilities | AGENTS.md, SOUL.md, USER.md, OPS.md, TOOLS.md, HEARTBEAT.md, MEMORY.md, memory/ |
| `team-lead` | Orchestrates sub-agents | All solo files + agent tracking templates |
| `sub-agent` | Specialized worker, minimal footprint | AGENTS.md, SOUL.md, CONTEXT.md |
| `minimal` | Bare bones | AGENTS.md, SOUL.md |

## Platforms

| Platform | Description | Core file |
|----------|-------------|-----------|
| `openclaw` | Full OpenClaw workspace | AGENTS.md |
| `claude-code` | Claude Code workspace | CLAUDE.md |
| `cursor` | Cursor rules + context | .cursorrules |
| `custom` | Generic, no platform refs | AGENTS.md |

## Generated Structure (solo/openclaw)

```
my-workspace/
├── AGENTS.md           # Core instructions — how the agent operates
├── SOUL.md             # Persona — tone, values, style
├── IDENTITY.md         # Name, role, emoji (compact)
├── USER.md             # Info about the human being served
├── OPS.md              # Operational responsibilities and workflows
├── TOOLS.md            # Environment-specific notes (SSH, cameras, etc.)
├── HEARTBEAT.md        # Periodic check-in tasks and schedule
├── MEMORY.md           # Long-term curated memory (starts empty)
├── memory/
│   ├── YYYY-MM-DD.md   # Today's daily log
│   ├── projects/
│   │   └── _index.md   # Project tracking
│   └── agents/
│       └── _index.md   # Sub-agent tracking
└── .gitignore
```

## The `add` command

Add individual files to an existing workspace:

```bash
create-ai-agent add soul       # Add/regenerate SOUL.md
create-ai-agent add heartbeat  # Add HEARTBEAT.md
create-ai-agent add ops        # Add OPS.md
create-ai-agent add memory     # Initialize memory/ directory
create-ai-agent add gitignore  # Add .gitignore
create-ai-agent add tools      # Add TOOLS.md
create-ai-agent add user       # Add USER.md
create-ai-agent add identity   # Add IDENTITY.md
```

## The `validate` command

```bash
$ create-ai-agent validate

🔍 Validating workspace...

  ✅ AGENTS.md
  ✅ SOUL.md
  ✅ USER.md
  ⚠️  OPS.md — missing (run: create-ai-agent add ops)
  ❌ TOOLS.md — missing (run: create-ai-agent add tools)

1 error, 1 warning
```

## Interactive Flow

```
$ npx @webbywisp/create-ai-agent my-agent

🔨 Agent Forge — scaffolding your AI workspace

? What is your agent's name? Sage
? Describe your agent's role in one sentence: Chief operator of the AI org
? Choose a template:
  ❯ solo — single agent, all responsibilities
    team-lead — orchestrates sub-agents
    sub-agent — specialized worker
    minimal — bare bones

? Target platform:
  ❯ openclaw — full OpenClaw workspace
    claude-code — CLAUDE.md focused
    cursor — .cursorrules + context
    custom — generic

? Name of the human this agent serves: Wisp
? Agent personality / vibe: Sharp, efficient, no fluff
? Initialize a git repository? Yes

✅ Workspace scaffolded at ./my-agent/
   15 files created
```

## Why? The Problem We're Solving

Running AI agents in production requires **structural thinking**. You need:

- **Consistent personality** (SOUL.md) — so your agent acts predictably
- **Clear responsibilities** (AGENTS.md, OPS.md) — so tasks don't get dropped or duplicated
- **Long-term memory** (MEMORY.md + daily logs) — so context survives session restarts
- **Operational knowledge** (TOOLS.md, HEARTBEAT.md) — environment-specific config and periodic tasks
- **User context** (USER.md) — who you're serving and what they value

Without scaffolding, you end up with:
- **Inconsistent behavior** — agent personality drifts across sessions
- **Lost context** — important decisions fade between restarts
- **Fragmented operations** — tasks slip through the cracks, configs are scattered
- **Difficult onboarding** — new team members don't understand the agent's structure

`create-ai-agent` bootstraps the full stack in seconds. Pick your template (solo, team-lead, sub-agent, or minimal), choose your platform (OpenClaw, Claude Code, Cursor, or generic), and you get a production-ready foundation.

Think of it as scaffolding for AI organizations — not boilerplate, but **structural patterns that compound over time**.

## Setup for CI/CD Publishing

To publish to npm automatically when you push a version tag:

1. **Create the NPM token:**
   - Visit [npmjs.com/settings/~/tokens](https://www.npmjs.com/settings/~/tokens)
   - Create a new token with **Automation** scope (allows CI publishing without OTP)

2. **Store it in GitHub:**
   - Go to your repo → **Settings** → **Secrets and variables** → **Actions**
   - Click **New repository secret**
   - Name: `NPM_TOKEN`
   - Paste your automation token

3. **Trigger a publish:**
   ```bash
   git tag v0.2.0
   git push origin v0.2.0
   ```
   The workflow automatically runs and publishes your package.

## License

MIT
