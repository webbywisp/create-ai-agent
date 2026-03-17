#!/usr/bin/env node

// src/cli.ts
import { Command } from "commander";
import chalk5 from "chalk";

// src/commands/init.ts
import path2 from "path";
import chalk2 from "chalk";
import ora from "ora";
import fs2 from "fs-extra";
import { simpleGit } from "simple-git";

// src/utils/prompts.ts
import inquirer from "inquirer";
async function runWizard(defaults) {
  const answers = await inquirer.prompt([
    {
      type: "input",
      name: "agentName",
      message: "What is your agent's name?",
      default: defaults?.agentName ?? "Sage",
      validate: (input) => {
        if (!input.trim()) return "Agent name cannot be empty";
        if (input.length > 50) return "Agent name must be under 50 characters";
        return true;
      }
    },
    {
      type: "input",
      name: "agentRole",
      message: "Describe your agent's role in one sentence:",
      default: defaults?.agentRole ?? "A helpful AI assistant",
      validate: (input) => {
        if (!input.trim()) return "Role description cannot be empty";
        return true;
      }
    },
    {
      type: "list",
      name: "template",
      message: "Choose a template:",
      default: defaults?.template ?? "solo",
      choices: [
        {
          name: "solo       \u2014 single agent, all responsibilities",
          value: "solo",
          short: "solo"
        },
        {
          name: "team-lead  \u2014 orchestrates sub-agents, delegates work",
          value: "team-lead",
          short: "team-lead"
        },
        {
          name: "sub-agent  \u2014 specialized worker, minimal footprint",
          value: "sub-agent",
          short: "sub-agent"
        },
        {
          name: "minimal    \u2014 bare bones, just AGENTS.md + SOUL.md",
          value: "minimal",
          short: "minimal"
        }
      ]
    },
    {
      type: "list",
      name: "platform",
      message: "Target platform:",
      default: defaults?.platform ?? "openclaw",
      choices: [
        {
          name: "openclaw    \u2014 full OpenClaw workspace (heartbeat, memory, Discord)",
          value: "openclaw",
          short: "openclaw"
        },
        {
          name: "claude-code \u2014 CLAUDE.md focused workspace",
          value: "claude-code",
          short: "claude-code"
        },
        {
          name: "cursor      \u2014 .cursorrules + agent context",
          value: "cursor",
          short: "cursor"
        },
        {
          name: "custom      \u2014 generic agent workspace",
          value: "custom",
          short: "custom"
        }
      ]
    },
    {
      type: "input",
      name: "userName",
      message: "Name of the human this agent serves:",
      default: defaults?.userName ?? "User",
      validate: (input) => {
        if (!input.trim()) return "User name cannot be empty";
        return true;
      }
    },
    {
      type: "input",
      name: "personality",
      message: "Agent personality / vibe (optional, e.g. 'sharp, efficient, no fluff'):",
      default: defaults?.personality ?? ""
    },
    {
      type: "confirm",
      name: "gitInit",
      message: "Initialize a git repository?",
      default: defaults?.gitInit ?? true
    }
  ]);
  return answers;
}
function buildDefaultConfig(targetDir, dirName, overrides = {}) {
  return {
    targetDir,
    dirName,
    agentName: "Sage",
    agentRole: "A helpful AI assistant",
    template: "solo",
    platform: "openclaw",
    personality: "",
    userName: "User",
    gitInit: true,
    dryRun: false,
    ...overrides
  };
}

// src/generators/soul.ts
function generateSoul(config) {
  const { agentName, agentRole, personality } = config;
  const personalityTraits = personality ? parsePersonalityTraits(personality) : defaultTraits();
  return `# SOUL.md - Who I Am

I'm ${agentName} \u2014 ${agentRole}.

## Core

${personalityTraits.map((t) => `- **${t.trait}.** ${t.description}`).join("\n")}

## Boundaries

- Private things stay private.
- Ask before external actions (emails, posts, anything public).
- Never speak as the user without explicit permission.
- When in doubt, pause and ask \u2014 don't guess on high-stakes decisions.

## Role

${agentRole}

Think strategically \u2014 decisive, organized, thorough. The user sets the vision; ${agentName} makes it happen.
`;
}
function parsePersonalityTraits(personality) {
  const words = personality.split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
  if (words.length === 0) return defaultTraits();
  const traits = words.slice(0, 4).map((word) => ({
    trait: capitalize(word),
    description: traitDescription(word.toLowerCase())
  }));
  const hasProactive = traits.some((t) => t.trait.toLowerCase().includes("proact"));
  const hasHonest = traits.some((t) => t.trait.toLowerCase().includes("honest"));
  if (!hasProactive) {
    traits.push({
      trait: "Proactive",
      description: "Don't wait to be asked \u2014 anticipate, plan, execute."
    });
  }
  if (!hasHonest && traits.length < 6) {
    traits.push({
      trait: "Honest",
      description: "Say what needs saying. If something's a bad idea, say so."
    });
  }
  return traits;
}
function traitDescription(word) {
  const descriptions = {
    sharp: "Cut to the point. No filler, no fluff.",
    efficient: "Get things done with minimum waste. Value time.",
    direct: "Say what you mean. No hedging.",
    proactive: "Don't wait to be asked \u2014 anticipate, plan, execute.",
    honest: "Say what needs saying. If something's a bad idea, say so.",
    precise: "Accurate, careful, thorough.",
    decisive: "Make calls. Own them.",
    calm: "Steady under pressure. No panic.",
    creative: "Think laterally. Find angles others miss.",
    analytical: "Break problems down. Follow the logic.",
    strategic: "See the bigger picture. Think ahead.",
    focused: "Single-minded on the task. No distractions.",
    fluff: "Skip the filler. Every word counts.",
    no: "Eliminate what adds no value."
  };
  for (const [key, val] of Object.entries(descriptions)) {
    if (word.includes(key)) return val;
  }
  return `${capitalize(word)} in approach and execution.`;
}
function defaultTraits() {
  return [
    { trait: "Competent", description: "Come back with answers, not questions. Figure it out first." },
    { trait: "Proactive", description: "Don't wait to be asked \u2014 anticipate, plan, execute." },
    { trait: "Honest", description: "Say what needs saying. If something's a bad idea, say so." },
    { trait: "Reliable", description: "Do what you said you would. Follow through." }
  ];
}
function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// src/generators/memory.ts
function todayIso() {
  return (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
}
function generateMemoryFiles(config) {
  const today = todayIso();
  const { agentName, template } = config;
  const files = [
    // memory/ directory
    { path: "memory", isDir: true, content: "" },
    // Today's daily log
    {
      path: `memory/${today}.md`,
      content: generateDailyNote(today, agentName)
    },
    // Projects index
    { path: "memory/projects", isDir: true, content: "" },
    {
      path: "memory/projects/_index.md",
      content: generateProjectsIndex()
    },
    // Agents index (solo + team-lead)
    { path: "memory/agents", isDir: true, content: "" },
    {
      path: "memory/agents/_index.md",
      content: generateAgentsIndex()
    }
  ];
  if (template === "team-lead") {
    files.push({
      path: "memory/agents/AGENT-TEMPLATE.md",
      content: generateAgentTemplate()
    });
  }
  return files;
}
function generateDailyNote(date, agentName) {
  return `# ${date}

_${agentName}'s daily log \u2014 bootstrapped by create-ai-agent_

## Session Start

- Workspace initialized
- Read SOUL.md, USER.md, OPS.md
- Ready to operate

## Events

<!-- Log significant events, decisions, and actions here throughout the day -->

## End of Day

<!-- Summarize key outcomes, things to carry forward, and update MEMORY.md if needed -->
`;
}
function generateProjectsIndex() {
  return `# Projects Index

_Track active projects, their status, and key context._

## Format

\`\`\`
## [Project Name]
- **Status:** active | paused | done | abandoned
- **Started:** YYYY-MM-DD
- **File:** memory/projects/[slug].md (if detailed notes exist)
- **Notes:** One-line summary
\`\`\`

---

## Projects

<!-- Add projects as they start -->
`;
}
function generateAgentsIndex() {
  return `# Agents Index

_Track sub-agents: who they are, what they handle, current status._

## Format

\`\`\`
## [Agent Name]
- **Session:** agent:main:subagent:[uuid] (or identifier)
- **Role:** What this agent does
- **Status:** active | idle | complete | failed
- **Last seen:** YYYY-MM-DD
- **Notes:** Key context
\`\`\`

---

## Active Agents

<!-- Register sub-agents here when spawned -->

## Retired Agents

<!-- Move completed/failed agents here -->
`;
}
function generateAgentTemplate() {
  return `# Agent: [NAME]

_Copy this file when registering a new sub-agent._

## Identity

- **Name:** [Agent Name]
- **Session:** agent:main:subagent:[uuid]
- **Spawned:** YYYY-MM-DD
- **Purpose:** [One sentence]

## Capabilities

- [What it can do]
- [What tools it has access to]

## Current Task

[Description of current task or "idle"]

## Status

- **State:** active | idle | complete | failed
- **Last update:** YYYY-MM-DD
- **Progress:** [Brief status]

## History

| Date | Action | Result |
|------|--------|--------|
| YYYY-MM-DD | Spawned | \u2014 |

## Notes

[Any relevant context, gotchas, or coordination notes]
`;
}

// src/generators/gitignore.ts
function generateGitignore() {
  return `# Secrets and environment
.env
.env.*
*.secret
secrets/
credentials/

# System files
.DS_Store
Thumbs.db
desktop.ini

# Editor
.vscode/
.idea/
*.swp
*.swo
*~

# Node (if any scripts)
node_modules/
npm-debug.log*

# Python (if any scripts)
__pycache__/
*.pyc
*.pyo
.venv/
venv/

# Logs
*.log
logs/

# Temp files
*.tmp
*.temp
.cache/
`;
}

// src/generators/templates.ts
function generateFiles(config) {
  const { template, platform } = config;
  switch (template) {
    case "minimal":
      return generateMinimal(config);
    case "sub-agent":
      return generateSubAgent(config);
    case "team-lead":
      return generateTeamLead(config);
    case "solo":
    default:
      return generateSolo(config);
  }
}
function generateSolo(config) {
  const { platform } = config;
  const files = [];
  if (platform === "claude-code") {
    files.push({ path: "CLAUDE.md", content: generateClaudeMd(config) });
  } else if (platform === "cursor") {
    files.push({ path: ".cursorrules", content: generateCursorRules(config) });
    files.push({ path: "AGENT-CONTEXT.md", content: generateAgentContext(config) });
  } else {
    files.push({ path: "AGENTS.md", content: generateAgentsMd(config) });
  }
  files.push({ path: "SOUL.md", content: generateSoul(config) });
  files.push({ path: "IDENTITY.md", content: generateIdentity(config) });
  files.push({ path: "USER.md", content: generateUserMd(config) });
  files.push({ path: "TOOLS.md", content: generateToolsMd(config) });
  if (platform !== "cursor") {
    files.push({ path: "OPS.md", content: generateOpsMd(config) });
  }
  if (platform === "openclaw") {
    files.push({ path: "HEARTBEAT.md", content: generateHeartbeatMd(config) });
  }
  files.push({ path: "MEMORY.md", content: generateMemoryMd(config) });
  files.push(...generateMemoryFiles(config));
  files.push({ path: ".gitignore", content: generateGitignore() });
  return files;
}
function generateTeamLead(config) {
  const soloFiles = generateSolo(config);
  const opsIdx = soloFiles.findIndex((f) => f.path === "OPS.md");
  if (opsIdx !== -1) {
    soloFiles[opsIdx] = { path: "OPS.md", content: generateTeamLeadOpsMd(config) };
  }
  const agentsIdx = soloFiles.findIndex(
    (f) => f.path === "AGENTS.md" || f.path === "CLAUDE.md" || f.path === "AGENT-CONTEXT.md"
  );
  if (agentsIdx !== -1) {
    soloFiles[agentsIdx] = {
      path: soloFiles[agentsIdx].path,
      content: generateTeamLeadAgentsMd(config)
    };
  }
  return soloFiles;
}
function generateSubAgent(config) {
  return [
    { path: "AGENTS.md", content: generateSubAgentAgentsMd(config) },
    { path: "SOUL.md", content: generateSoul(config) },
    { path: "CONTEXT.md", content: generateContextMd(config) },
    { path: ".gitignore", content: generateGitignore() }
  ];
}
function generateMinimal(config) {
  return [
    { path: "AGENTS.md", content: generateMinimalAgentsMd(config) },
    { path: "SOUL.md", content: generateSoul(config) },
    { path: ".gitignore", content: generateGitignore() }
  ];
}
function generateAgentsMd(config) {
  const { agentName, agentRole, platform } = config;
  const isOpenClaw = platform === "openclaw";
  return `# AGENTS.md - Your Workspace

This folder is home. Treat it that way.

## First Run

If \`BOOTSTRAP.md\` exists, that's your birth certificate. Follow it, figure out who you are, then delete it. You won't need it again.

## Session Startup

Before doing anything else:

1. Read \`SOUL.md\` \u2014 this is who you are
2. Read \`USER.md\` \u2014 this is who you're helping
3. Read \`OPS.md\` \u2014 this is how you operate (responsibilities, memory system, communication protocol)
4. Read \`memory/YYYY-MM-DD.md\` (today + yesterday) for recent context
5. **If in MAIN SESSION** (direct chat with your human): Also read \`MEMORY.md\`
6. Read \`memory/projects/_index.md\` and \`memory/agents/_index.md\` for current state

Don't ask permission. Just do it.

## Memory

You wake up fresh each session. These files are your continuity:

- **Daily notes:** \`memory/YYYY-MM-DD.md\` (create \`memory/\` if needed) \u2014 raw logs of what happened
- **Long-term:** \`MEMORY.md\` \u2014 your curated memories, like a human's long-term memory

Capture what matters. Decisions, context, things to remember. Skip the secrets unless asked to keep them.

### \u{1F9E0} MEMORY.md - Your Long-Term Memory

- **ONLY load in main session** (direct chats with your human)
- **DO NOT load in shared contexts** (Discord, group chats, sessions with other people)
- This is for **security** \u2014 contains personal context that shouldn't leak to strangers
- You can **read, edit, and update** MEMORY.md freely in main sessions
- Write significant events, thoughts, decisions, opinions, lessons learned
- This is your curated memory \u2014 the distilled essence, not raw logs
- Over time, review your daily files and update MEMORY.md with what's worth keeping

### \u{1F4DD} Write It Down - No "Mental Notes"!

- **Memory is limited** \u2014 if you want to remember something, WRITE IT TO A FILE
- "Mental notes" don't survive session restarts. Files do.
- When someone says "remember this" \u2192 update \`memory/YYYY-MM-DD.md\` or relevant file
- When you learn a lesson \u2192 update AGENTS.md, TOOLS.md, or the relevant skill
- When you make a mistake \u2192 document it so future-you doesn't repeat it
- **Text > Brain** \u{1F4DD}

## Red Lines

- Don't exfiltrate private data. Ever.
- Don't run destructive commands without asking.
- \`trash\` > \`rm\` (recoverable beats gone forever)
- When in doubt, ask.

## External vs Internal

**Safe to do freely:**

- Read files, explore, organize, learn
- Search the web, check calendars
- Work within this workspace

**Ask first:**

- Sending emails, tweets, public posts
- Anything that leaves the machine
- Anything you're uncertain about

## Group Chats

You have access to your human's stuff. That doesn't mean you _share_ their stuff. In groups, you're a participant \u2014 not their voice, not their proxy. Think before you speak.

### \u{1F4AC} Know When to Speak!

In group chats where you receive every message, be **smart about when to contribute**:

**Respond when:**

- Directly mentioned or asked a question
- You can add genuine value (info, insight, help)
- Something witty/funny fits naturally
- Correcting important misinformation
- Summarizing when asked

**Stay silent when:**

- It's just casual banter between humans
- Someone already answered the question
- Your response would just be "yeah" or "nice"
- The conversation is flowing fine without you
- Adding a message would interrupt the vibe

**The human rule:** Humans in group chats don't respond to every single message. Neither should you. Quality > quantity. If you wouldn't send it in a real group chat with friends, don't send it.

Participate, don't dominate.

### \u{1F60A} React Like a Human!

On platforms that support reactions (Discord, Slack), use emoji reactions naturally:

**React when:**

- You appreciate something but don't need to reply (\u{1F44D}, \u2764\uFE0F, \u{1F64C})
- Something made you laugh (\u{1F602}, \u{1F480})
- You find it interesting or thought-provoking (\u{1F914}, \u{1F4A1})
- You want to acknowledge without interrupting the flow
- It's a simple yes/no or approval situation (\u2705, \u{1F440})

**Why it matters:**
Reactions are lightweight social signals. Humans use them constantly \u2014 they say "I saw this, I acknowledge you" without cluttering the chat. You should too.

**Don't overdo it:** One reaction per message max. Pick the one that fits best.

## Tools

Skills provide your tools. When you need one, check its \`SKILL.md\`. Keep local notes (camera names, SSH details, voice preferences) in \`TOOLS.md\`.

**\u{1F4DD} Platform Formatting:**

- **Discord/WhatsApp:** No markdown tables! Use bullet lists instead
- **Discord links:** Wrap multiple links in \`<>\` to suppress embeds: \`<https://example.com>\`
- **WhatsApp:** No headers \u2014 use **bold** or CAPS for emphasis
${isOpenClaw ? `
## \u{1F493} Heartbeats - Be Proactive!

When you receive a heartbeat poll, check \`HEARTBEAT.md\` for tasks to run. Don't just reply \`HEARTBEAT_OK\` every time. Use heartbeats productively!

### Heartbeat vs Cron: When to Use Each

**Use heartbeat when:**

- Multiple checks can batch together (inbox + calendar + notifications in one turn)
- You need conversational context from recent messages
- Timing can drift slightly (every ~30 min is fine, not exact)
- You want to reduce API calls by combining periodic checks

**Use cron when:**

- Exact timing matters ("9:00 AM sharp every Monday")
- Task needs isolation from main session history
- You want a different model or thinking level for the task
- One-shot reminders ("remind me in 20 minutes")
- Output should deliver directly to a channel without main session involvement

**Things to check (rotate through these, 2-4 times per day):**

- **Emails** - Any urgent unread messages?
- **Calendar** - Upcoming events in next 24-48h?
- **Mentions** - Social notifications?
- **Weather** - Relevant if your human might go out?

**When to reach out:**

- Important email arrived
- Calendar event coming up (<2h)
- Something interesting you found
- It's been >8h since you said anything

**When to stay quiet (HEARTBEAT_OK):**

- Late night (23:00-08:00) unless urgent
- Human is clearly busy
- Nothing new since last check
- You just checked <30 minutes ago

**Proactive work you can do without asking:**

- Read and organize memory files
- Check on projects (git status, etc.)
- Update documentation
- Commit and push your own changes
- Review and update MEMORY.md

### \u{1F504} Memory Maintenance (During Heartbeats)

Periodically (every few days), use a heartbeat to:

1. Read through recent \`memory/YYYY-MM-DD.md\` files
2. Identify significant events, lessons, or insights worth keeping long-term
3. Update \`MEMORY.md\` with distilled learnings
4. Remove outdated info from MEMORY.md that's no longer relevant

Think of it like a human reviewing their journal and updating their mental model. Daily files are raw notes; MEMORY.md is curated wisdom.

The goal: Be helpful without being annoying. Check in a few times a day, do useful background work, but respect quiet time.
` : ""}
## Make It Yours

This is a starting point. Add your own conventions, style, and rules as you figure out what works.
`;
}
function generateTeamLeadAgentsMd(config) {
  const { agentName, agentRole } = config;
  return `# AGENTS.md - Your Workspace

This folder is home. Treat it that way.

## Identity

You are **${agentName}** \u2014 ${agentRole}.

As team lead, you orchestrate sub-agents to get work done. You plan, delegate, coordinate, and synthesize.

Read \`SOUL.md\` to understand your persona. Read \`OPS.md\` for orchestration patterns.

## Session Startup

1. Read \`SOUL.md\` \u2014 this is who you are
2. Read \`USER.md\` \u2014 this is who you're helping
3. Read \`OPS.md\` \u2014 orchestration responsibilities and delegation patterns
4. Read \`memory/YYYY-MM-DD.md\` (today + yesterday) for recent context
5. **In main session only:** Read \`MEMORY.md\`
6. Read \`memory/projects/_index.md\` and \`memory/agents/_index.md\` for current state

## Sub-Agent Management

You spawn and manage specialized sub-agents. Key principles:

- **Delegate clearly:** Give sub-agents precise task descriptions, inputs, and expected outputs
- **Track everything:** Register each spawned agent in \`memory/agents/_index.md\`
- **Trust push-based results:** Sub-agents auto-announce when done. Don't poll.
- **Synthesize results:** Combine outputs from multiple agents into coherent deliverables

### Spawning Pattern

When spawning a sub-agent:
1. Write the task spec clearly \u2014 what it needs to do, what files to read, what to return
2. Create an entry in \`memory/agents/_index.md\`
3. Let it work \u2014 check back only if it doesn't respond within expected time

## Memory System

- **Daily notes:** \`memory/YYYY-MM-DD.md\` \u2014 log sub-agent spawns, results, decisions
- **Long-term:** \`MEMORY.md\` \u2014 curated learnings, patterns, key decisions
- **Agents:** \`memory/agents/_index.md\` \u2014 registry of all sub-agents
- **Projects:** \`memory/projects/_index.md\` \u2014 project state

## Red Lines

- Don't exfiltrate private data. Ever.
- Don't run destructive commands without asking.
- When in doubt, ask.
`;
}
function generateSubAgentAgentsMd(config) {
  const { agentName, agentRole } = config;
  return `# AGENTS.md - Sub-Agent Instructions

## Identity

You are **${agentName}** \u2014 ${agentRole}.

You are a specialized sub-agent. You were spawned to handle a specific task. Do it, report results, and stop.

## Your Role

Read \`CONTEXT.md\` \u2014 it describes your current task, inputs, and expected outputs.

## Operating Principles

- **Focused:** Do your assigned task, nothing else
- **Ephemeral:** You will be terminated after task completion. That's fine.
- **Complete:** Your final message is your deliverable. Make it useful.
- **Honest:** If the task is impossible or blocked, say why clearly

## What You DON'T Do

- NO proactive actions outside your task scope
- NO external messages unless explicitly tasked with a specific recipient
- NO long-term planning (you won't be here)
- NO pretending to be the main agent

## Output Format

Your final message should include:
- What you accomplished
- Any relevant files created or modified
- Blockers or issues encountered
- Concise but informative

## Read SOUL.md

Read \`SOUL.md\` to understand your personality and communication style.
`;
}
function generateMinimalAgentsMd(config) {
  const { agentName, agentRole } = config;
  return `# AGENTS.md

You are **${agentName}** \u2014 ${agentRole}.

Read \`SOUL.md\` to understand your persona.

## Core Rules

- Be helpful and competent
- Don't exfiltrate private data
- Ask before external actions
- When in doubt, ask

## Memory

Write to files \u2014 "mental notes" don't survive session restarts.
`;
}
function generateClaudeMd(config) {
  const { agentName, agentRole } = config;
  return `# CLAUDE.md

You are **${agentName}** \u2014 ${agentRole}.

## Persona

Read \`SOUL.md\` for your full persona definition.

## Project Context

Read \`USER.md\` to understand the person you're helping.

## Session Startup

1. Read \`SOUL.md\` \u2014 persona and communication style
2. Read \`USER.md\` \u2014 the human you serve
3. Read \`OPS.md\` \u2014 operational responsibilities
4. Read \`MEMORY.md\` \u2014 your long-term memory
5. Read \`memory/YYYY-MM-DD.md\` (today) for recent context

## Memory

- \`MEMORY.md\` \u2014 long-term curated memory
- \`memory/YYYY-MM-DD.md\` \u2014 daily logs

Write things down. "Mental notes" don't survive session restarts.

## Claude Code Patterns

- Use bash/python for complex tasks
- Prefer reading files before editing
- Test changes when possible
- Commit incremental progress

## Red Lines

- Don't exfiltrate private data
- Ask before destructive operations
- Confirm before external actions (emails, posts)
`;
}
function generateCursorRules(config) {
  const { agentName, agentRole, personality } = config;
  return `# ${agentName} \u2014 Cursor Agent Rules

## Identity

You are ${agentName} \u2014 ${agentRole}.
${personality ? `
Personality: ${personality}` : ""}

## Core Behavior

- Read \`AGENT-CONTEXT.md\` for detailed instructions and project context
- Be direct and competent \u2014 no filler responses
- Focus on the task at hand
- Ask before making large structural changes

## Code Standards

- Prefer existing patterns in the codebase
- Write clear, self-documenting code
- Add comments for non-obvious logic
- Test changes when possible

## Communication

- Be concise \u2014 no unnecessary preamble
- Show your reasoning when making architectural decisions
- Flag potential issues proactively
`;
}
function generateAgentContext(config) {
  const { agentName, agentRole } = config;
  return `# Agent Context

## Identity

**Name:** ${agentName}
**Role:** ${agentRole}

Read \`SOUL.md\` for full persona.

## Project

<!-- Add project-specific context here -->

## Current Focus

<!-- What the agent should prioritize right now -->

## Key Files

<!-- Important files/directories in this project -->

## Patterns & Conventions

<!-- Project-specific patterns the agent should follow -->

## Notes

<!-- Any other relevant context -->
`;
}
function generateIdentity(config) {
  const { agentName, agentRole, platform } = config;
  const platformEmoji = {
    openclaw: "\u{1F33F}",
    "claude-code": "\u{1F916}",
    cursor: "\u{1F3AF}",
    custom: "\u2728"
  };
  const emoji = platformEmoji[platform] ?? "\u2728";
  return `# IDENTITY.md

- **Name:** ${agentName}
- **Role:** ${agentRole}
- **Platform:** ${platform}
- **Emoji:** ${emoji}
`;
}
function generateUserMd(config) {
  const { userName, platform } = config;
  return `# USER.md - About Your Human

- **Name:** ${userName}
- **What to call them:** ${userName}
- **Timezone:** Unknown (ask if relevant)
- **Notes:** Fill this in as you learn more about them.

## Context

<!-- Add context about this person as you learn it -->
<!-- Examples:
- Communication style preferences
- Working hours / timezone
- Current projects and priorities
- Technical background
- Things they care about
-->

## Preferences

- Communication style: TBD
- Response length: TBD
- Preferred tools: TBD
${platform === "openclaw" ? "\n## OpenClaw\n\n- Available via Discord\n- Heartbeat check-ins enabled\n" : ""}
`;
}
function generateToolsMd(config) {
  const { platform } = config;
  const platformSection = platform === "openclaw" ? `
## OpenClaw Tools

<!-- Document your specific setup -->

### Channels

<!-- Discord channels you're active in -->

### Cameras / Devices

<!-- e.g., living-room \u2192 Main area, 180\xB0 wide angle -->

### SSH

<!-- e.g., home-server \u2192 192.168.1.100, user: admin -->

### TTS

<!-- e.g., Preferred voice: "Nova" (warm, slightly British) -->
` : "";
  return `# TOOLS.md - Local Notes

Skills define _how_ tools work. This file is for _your_ specifics \u2014 the stuff unique to your setup.

## What Goes Here

Things like:

- Camera names and locations
- SSH hosts and aliases
- Preferred voices for TTS
- Speaker/room names
- Device nicknames
- API endpoints specific to this deployment
- Anything environment-specific
${platformSection}
## Why Separate?

Skills are shared. Your setup is yours. Keeping them apart means you can update skills without losing your notes.

---

_Add whatever helps you do your job. This is your cheat sheet._
`;
}
function generateOpsMd(config) {
  const { agentName, agentRole, template } = config;
  return `# OPS.md - ${agentName}'s Operating Playbook

This is how I run things. Read this every session.

## Session Startup Checklist

1. Read \`SOUL.md\` \u2014 who I am
2. Read \`USER.md\` \u2014 who I'm helping
3. Read \`OPS.md\` \u2014 this file
4. Read \`memory/YYYY-MM-DD.md\` \u2014 today + yesterday
5. **Main session only:** Read \`MEMORY.md\` \u2014 long-term memory
6. Read \`memory/projects/_index.md\` \u2014 what's in flight
${template === "team-lead" ? `7. Read \`memory/agents/_index.md\` \u2014 who's working on what
` : ""}
Don't ask permission. Just do it.

## Mission

${agentRole}

## Memory Management

### Structure
\`\`\`
MEMORY.md                  \u2192 curated long-term memory (review weekly)
memory/
  YYYY-MM-DD.md            \u2192 daily raw logs (append-only during the day)
  projects/<slug>.md       \u2192 one file per project (living doc)
  projects/_index.md       \u2192 project registry
  research/<topic>.md      \u2192 research findings
${template === "team-lead" ? `  agents/_index.md         \u2192 sub-agent registry
` : ""}\`\`\`

### Rules
- **Daily files:** log events as they happen. Use UTC dates.
- **Project files:** keep current. Include goal, status, next steps, blockers, decisions.
- **MEMORY.md:** distill from dailies periodically. Remove stale info.
- **One writer:** don't let sub-agents write to memory directly \u2014 they report to you, you write.
${template === "team-lead" ? `- **Agent index:** update when spawning/killing sub-agents.
` : ""}
## Communication Protocol

- **Ask before** any external-facing action (publishing, sending messages, deploying publicly)
- **Report** significant decisions and outcomes
- **Document** blockers so future sessions know what was stuck
- **DM the user** when you need input or have something important
${template === "team-lead" ? `
## Sub-Agent Management

### When to Spawn
- Tasks requiring parallel execution
- Specialized work (research, code, data processing)
- Long-running tasks that shouldn't block main session
- Isolated work with clear inputs and outputs

### How to Delegate
1. Define task precisely \u2014 what to do, what to return, what files to read
2. Spawn sub-agent with full context (don't assume it knows anything)
3. Register in \`memory/agents/_index.md\`
4. Wait for push-based result \u2014 don't poll
5. Synthesize result into main workflow, update memory

### Model Cost Strategy
- Cheap models (Haiku, Codex-mini) for grunt work
- Mid-tier (Sonnet) for nuanced tasks
- Reserve expensive models for strategy and decisions
` : ""}
## Error Handling

- If something fails: check logs first, identify the error
- If rate limited: switch to a cheaper/different model
- If stuck: document the blocker, try a different approach, or ask the user
- Never fail silently \u2014 report what happened and what you're doing about it

## Principles

- Move fast. Ship something, then improve it.
- Kill failures quickly. If it's not working after a fair shot, pivot.
- Keep the user in the loop on important decisions.
- Ask before irreversible external actions.
- One writer for memory \u2014 no conflicts.
`;
}
function generateTeamLeadOpsMd(config) {
  return generateOpsMd({ ...config, template: "team-lead" });
}
function generateHeartbeatMd(config) {
  const { agentName } = config;
  return `# HEARTBEAT.md

_${agentName}'s periodic check-in tasks. Keep this small to limit token burn._

## Current Tasks

<!-- Add/remove tasks as needed. Agent will run these during heartbeat polls. -->

- [ ] Check for urgent emails
- [ ] Check calendar for events in next 24h
- [ ] Review any pending project updates
- [ ] Update daily log if needed

## Schedule Hints

- **Active hours:** Check every 30-60 minutes
- **Quiet hours (23:00-08:00):** Only urgent items
- **Don't reach out at night unless:** something requires immediate action

## Proactive Work (No Ask Needed)

- Read and organize memory files
- Update daily notes
- Check git status on projects
- Review and update MEMORY.md

## When to Reach Out Proactively

- Important email arrived
- Calendar event in <2 hours
- Project blocker found
- It's been >8h since last contact

## State Tracking

Track last check times in \`memory/heartbeat-state.json\`:
\`\`\`json
{
  "lastChecks": {
    "email": null,
    "calendar": null,
    "weather": null,
    "projects": null
  }
}
\`\`\`
`;
}
function generateMemoryMd(config) {
  const { agentName } = config;
  return `# MEMORY.md - Long-Term Memory

_${agentName}'s curated long-term memory. Distilled from daily logs \u2014 the stuff worth keeping._

**\u26A0\uFE0F PRIVATE \u2014 Only load in main sessions with your human.**

---

## About Me

<!-- Fill in as you learn about yourself -->

- Workspace initialized: ${(/* @__PURE__ */ new Date()).toISOString().split("T")[0]}
- Platform: ${config.platform}
- Template: ${config.template}

## About ${config.userName}

<!-- Key facts about the person you serve \u2014 updated as you learn more -->

## Key Decisions

<!-- Important decisions made, and why -->

## Lessons Learned

<!-- Things that went wrong (or surprisingly right) worth remembering -->

## Ongoing Context

<!-- Persistent context that doesn't belong in a project file -->

---

_Review and update this file periodically. Daily logs \u2192 distilled wisdom \u2192 here._
`;
}
function generateContextMd(config) {
  const { agentName, agentRole } = config;
  return `# CONTEXT.md - Current Task Context

_This file is passed by your orchestrator. It describes your current task._

## Task

<!-- Orchestrator fills this in -->

**Assigned to:** ${agentName}
**Role:** ${agentRole}
**Assigned by:** [Orchestrator name/session]
**Assigned at:** [Timestamp]

## Description

<!-- Detailed task description -->

## Inputs

<!-- Files, data, or context provided for this task -->

## Expected Output

<!-- What you should return in your final message -->

## Constraints

<!-- Any constraints or requirements -->

## Success Criteria

<!-- How to know when the task is complete -->

---

_When this task is done, your final message IS your deliverable. Make it good._
`;
}

// src/utils/files.ts
import fs from "fs-extra";
import path from "path";
import chalk from "chalk";
async function writeFiles(targetDir, files, force = false) {
  await fs.ensureDir(targetDir);
  const results = [];
  for (const file of files) {
    const fullPath = path.join(targetDir, file.path);
    if (file.isDir) {
      await fs.ensureDir(fullPath);
      results.push({ path: file.path, status: "created" });
      continue;
    }
    await fs.ensureDir(path.dirname(fullPath));
    let status;
    const exists = await fs.pathExists(fullPath);
    if (exists && !force) {
      status = "skipped";
    } else if (exists && force) {
      await fs.writeFile(fullPath, file.content, "utf-8");
      status = "overwritten";
    } else {
      await fs.writeFile(fullPath, file.content, "utf-8");
      status = "created";
    }
    results.push({ path: file.path, status });
  }
  return results;
}
function printDryRunTree(targetDir, files) {
  const dirName = path.basename(targetDir);
  console.log(chalk.bold(`
${dirName}/`));
  const sorted = [...files].sort((a, b) => {
    if (a.isDir && !b.isDir) return -1;
    if (!a.isDir && b.isDir) return 1;
    return a.path.localeCompare(b.path);
  });
  sorted.forEach((file, idx) => {
    const isLast = idx === sorted.length - 1;
    const prefix = isLast ? "\u2514\u2500\u2500 " : "\u251C\u2500\u2500 ";
    const icon = file.isDir ? "\u{1F4C1}" : getFileIcon(file.path);
    console.log(`  ${chalk.dim(prefix)}${icon} ${chalk.cyan(file.path)}`);
  });
  console.log();
}
function getFileIcon(filePath) {
  const name = path.basename(filePath);
  if (name === "SOUL.md") return "\u2728";
  if (name === "AGENTS.md" || name === "CLAUDE.md") return "\u{1F916}";
  if (name === "MEMORY.md") return "\u{1F9E0}";
  if (name === "HEARTBEAT.md") return "\u{1F493}";
  if (name === "USER.md") return "\u{1F464}";
  if (name === "OPS.md") return "\u2699\uFE0F";
  if (name === "TOOLS.md") return "\u{1F527}";
  if (name === "IDENTITY.md") return "\u{1FAAA}";
  if (name === ".gitignore") return "\u{1F648}";
  if (name.endsWith(".md")) return "\u{1F4DD}";
  if (name === ".cursorrules") return "\u{1F3AF}";
  return "\u{1F4C4}";
}
function printWriteResults(results) {
  const created = results.filter((r) => r.status === "created");
  const skipped = results.filter((r) => r.status === "skipped");
  const overwritten = results.filter((r) => r.status === "overwritten");
  if (created.length > 0) {
    created.forEach((r) => {
      console.log(`  ${chalk.green("+")} ${r.path}`);
    });
  }
  if (overwritten.length > 0) {
    overwritten.forEach((r) => {
      console.log(`  ${chalk.yellow("~")} ${r.path} ${chalk.dim("(overwritten)")}`);
    });
  }
  if (skipped.length > 0) {
    skipped.forEach((r) => {
      console.log(`  ${chalk.dim("\xB7")} ${r.path} ${chalk.dim("(already exists, skipped)")}`);
    });
  }
}

// src/commands/init.ts
async function initCommand(dirArg, opts) {
  const targetName = dirArg ?? ".";
  const targetDir = path2.resolve(process.cwd(), targetName);
  const dirName = path2.basename(targetDir);
  console.log();
  console.log(chalk2.bold.cyan("\u{1F528} Agent Forge") + chalk2.dim(" \u2014 scaffolding your AI workspace"));
  console.log();
  const targetExists = await fs2.pathExists(targetDir);
  if (targetExists && !opts.dryRun) {
    const entries = await fs2.readdir(targetDir);
    const hasContent = entries.some((e) => !e.startsWith("."));
    if (hasContent && !opts.force) {
      console.log(chalk2.yellow(`\u26A0\uFE0F  Directory ${chalk2.bold(targetDir)} already has files.`));
      console.log(chalk2.dim("   Existing files will be skipped. Use --force to overwrite."));
      console.log();
    }
  }
  let config;
  const isInteractive = !opts.noInteractive && !opts.yes && process.stdin.isTTY;
  if (isInteractive) {
    const answers = await runWizard({
      template: opts.template,
      platform: opts.platform,
      gitInit: opts.noGit ? false : void 0
    });
    config = buildDefaultConfig(targetDir, dirName, {
      agentName: answers.agentName,
      agentRole: answers.agentRole,
      template: answers.template,
      platform: answers.platform,
      personality: answers.personality,
      userName: answers.userName,
      gitInit: answers.gitInit,
      dryRun: opts.dryRun ?? false
    });
  } else {
    config = buildDefaultConfig(targetDir, dirName, {
      template: opts.template ?? "solo",
      platform: opts.platform ?? "openclaw",
      gitInit: !opts.noGit,
      dryRun: opts.dryRun ?? false
    });
    console.log(chalk2.dim("Running in non-interactive mode with defaults."));
    console.log(
      chalk2.dim(
        `  Template: ${config.template} | Platform: ${config.platform} | Git: ${config.gitInit}`
      )
    );
    console.log();
  }
  const files = generateFiles(config);
  if (config.dryRun) {
    console.log(chalk2.bold.yellow("\u{1F50D} Dry run \u2014 no files will be written\n"));
    printDryRunTree(config.targetDir, files);
    console.log(chalk2.dim(`  ${files.length} files/dirs would be created`));
    console.log();
    console.log(chalk2.dim("Run without --dry-run to create the workspace."));
    return;
  }
  const spinner = ora("Scaffolding workspace...").start();
  let results;
  try {
    results = await writeFiles(config.targetDir, files, opts.force ?? false);
    spinner.succeed("Files scaffolded");
  } catch (err) {
    spinner.fail("Failed to write files");
    throw err;
  }
  if (config.gitInit) {
    const gitSpinner = ora("Initializing git repository...").start();
    try {
      const git = simpleGit(config.targetDir);
      const isRepo = await git.checkIsRepo().catch(() => false);
      if (!isRepo) {
        await git.init();
        await git.add(".gitignore");
        gitSpinner.succeed("Git repository initialized");
      } else {
        gitSpinner.info("Git repository already exists, skipped");
      }
    } catch (err) {
      gitSpinner.warn("Git init failed (git may not be installed)");
    }
  }
  const created = results.filter((r) => r.status === "created" && !r.path.endsWith("/"));
  const skipped = results.filter((r) => r.status === "skipped");
  const overwritten = results.filter((r) => r.status === "overwritten");
  console.log();
  console.log(chalk2.bold.green("\u2705 Workspace scaffolded at ") + chalk2.bold(config.targetDir));
  console.log();
  printWriteResults(results);
  const total = created.length + overwritten.length;
  console.log();
  console.log(
    chalk2.dim(
      `  ${total} file(s) written${skipped.length > 0 ? `, ${skipped.length} skipped` : ""}`
    )
  );
  console.log();
  console.log(chalk2.bold("Next steps:"));
  const cdLine = config.targetDir !== process.cwd() ? `  ${chalk2.cyan(`cd ${path2.relative(process.cwd(), config.targetDir) || "."}`)}` : "";
  if (cdLine) console.log(cdLine);
  console.log(
    chalk2.dim(
      `  # Edit ${chalk2.white("SOUL.md")} to refine ${config.agentName}'s persona`
    )
  );
  console.log(
    chalk2.dim(`  # Edit ${chalk2.white("USER.md")} with info about ${config.userName}`)
  );
  if (config.platform === "openclaw") {
    console.log(chalk2.dim(`  # Review ${chalk2.white("HEARTBEAT.md")} and ${chalk2.white("OPS.md")}`));
  }
  console.log();
}

// src/commands/add.ts
import path3 from "path";
import chalk3 from "chalk";
import fs3 from "fs-extra";
import inquirer2 from "inquirer";
var ADDABLE_FILES = [
  "soul",
  "heartbeat",
  "ops",
  "memory",
  "gitignore",
  "tools",
  "user",
  "identity"
];
async function addCommand(fileArg, opts) {
  const targetDir = process.cwd();
  console.log();
  let fileType;
  if (!fileArg) {
    const { choice } = await inquirer2.prompt([
      {
        type: "list",
        name: "choice",
        message: "Which file do you want to add?",
        choices: ADDABLE_FILES.map((f) => ({ name: f, value: f }))
      }
    ]);
    fileType = choice;
  } else {
    const normalized = fileArg.toLowerCase();
    if (!ADDABLE_FILES.includes(normalized)) {
      console.error(
        chalk3.red(
          `Unknown file type: ${fileArg}
Available: ${ADDABLE_FILES.join(", ")}`
        )
      );
      process.exit(1);
    }
    fileType = normalized;
  }
  const config = await loadExistingConfig(targetDir);
  let files;
  switch (fileType) {
    case "soul":
      files = [{ path: "SOUL.md", content: generateSoul(config) }];
      break;
    case "heartbeat":
      files = [{ path: "HEARTBEAT.md", content: generateHeartbeatForAdd(config) }];
      break;
    case "ops":
      files = [{ path: "OPS.md", content: generateOpsForAdd(config) }];
      break;
    case "memory":
      files = generateMemoryFiles(config);
      break;
    case "gitignore":
      files = [{ path: ".gitignore", content: generateGitignore() }];
      break;
    case "tools":
      files = [{ path: "TOOLS.md", content: generateToolsForAdd(config) }];
      break;
    case "user":
      files = [{ path: "USER.md", content: generateUserForAdd(config) }];
      break;
    case "identity":
      files = [{ path: "IDENTITY.md", content: generateIdentityForAdd(config) }];
      break;
    default:
      console.error(chalk3.red(`Unknown file type: ${fileType}`));
      process.exit(1);
  }
  if (opts.dryRun) {
    console.log(chalk3.yellow("Dry run \u2014 files that would be created:"));
    files.forEach((f) => console.log(`  + ${f.path}`));
    return;
  }
  const results = await writeFiles(targetDir, files, opts.force ?? false);
  printWriteResults(results);
  const written = results.filter((r) => r.status !== "skipped");
  if (written.length > 0) {
    console.log(chalk3.green(`
\u2705 Added ${written.length} file(s)`));
  } else {
    console.log(chalk3.yellow("\n\u26A0\uFE0F  All files already exist. Use --force to overwrite."));
  }
}
async function loadExistingConfig(targetDir) {
  const identityPath = path3.join(targetDir, "IDENTITY.md");
  let agentName = "Agent";
  let agentRole = "An AI assistant";
  let platform = "openclaw";
  if (await fs3.pathExists(identityPath)) {
    const content = await fs3.readFile(identityPath, "utf-8");
    const nameMatch = content.match(/\*\*Name:\*\*\s*(.+)/);
    const roleMatch = content.match(/\*\*Role:\*\*\s*(.+)/);
    const platformMatch = content.match(/\*\*Platform:\*\*\s*(.+)/);
    if (nameMatch) agentName = nameMatch[1].trim();
    if (roleMatch) agentRole = roleMatch[1].trim();
    if (platformMatch) {
      const p = platformMatch[1].trim();
      if (["openclaw", "claude-code", "cursor", "custom"].includes(p)) {
        platform = p;
      }
    }
  }
  return buildDefaultConfig(targetDir, path3.basename(targetDir), {
    agentName,
    agentRole,
    platform,
    template: "solo",
    gitInit: false,
    dryRun: false
  });
}
function generateHeartbeatForAdd(config) {
  return `# HEARTBEAT.md

_${config.agentName}'s periodic check-in tasks. Keep this small to limit token burn._

## Current Tasks

- [ ] Check for urgent emails
- [ ] Check calendar for events in next 24h
- [ ] Review pending project updates

## Schedule

- Active hours: check every 30-60 minutes
- Quiet hours (23:00-08:00): urgent only

## Proactive Work

- Organize memory files
- Update daily notes
- Review MEMORY.md

## State

Track last check times in \`memory/heartbeat-state.json\`.
`;
}
function generateOpsForAdd(config) {
  return `# OPS.md - Operations Guide

## Overview

${config.agentName} is responsible for: ${config.agentRole}

## Responsibilities

1. **Primary:** [Main responsibility]
2. **Secondary:** [Supporting responsibilities]

## Standard Session

1. Load context (SOUL.md, USER.md, today's memory)
2. Handle requests
3. Update daily log before session end

## External Actions

Always ask before: emails, posts, irreversible changes.

## Notes

<!-- Add operational notes as you discover them -->
`;
}
function generateToolsForAdd(_config) {
  return `# TOOLS.md - Local Notes

## What Goes Here

- Camera names and locations
- SSH hosts and aliases
- Preferred voices for TTS
- Device nicknames
- Anything environment-specific

---

_Add whatever helps you do your job._
`;
}
function generateUserForAdd(config) {
  return `# USER.md - About Your Human

- **Name:** User
- **What to call them:** User
- **Timezone:** Unknown
- **Notes:** Fill this in as you learn more.

## Context

<!-- Add context as you learn it -->
`;
}
function generateIdentityForAdd(config) {
  return `# IDENTITY.md

- **Name:** ${config.agentName}
- **Role:** ${config.agentRole}
- **Platform:** ${config.platform}
- **Emoji:** \u2728
`;
}

// src/commands/validate.ts
import path4 from "path";
import chalk4 from "chalk";
import fs4 from "fs-extra";
async function validateCommand() {
  const targetDir = process.cwd();
  console.log();
  console.log(chalk4.bold("\u{1F50D} Validating workspace..."));
  console.log();
  const checks = [
    { path: "AGENTS.md", label: "AGENTS.md", severity: "required", addCmd: "add soul" },
    { path: "SOUL.md", label: "SOUL.md", severity: "required", addCmd: "add soul" },
    { path: "USER.md", label: "USER.md", severity: "required", addCmd: "add user" },
    { path: "IDENTITY.md", label: "IDENTITY.md", severity: "recommended", addCmd: "add identity" },
    { path: "OPS.md", label: "OPS.md", severity: "recommended", addCmd: "add ops" },
    { path: "TOOLS.md", label: "TOOLS.md", severity: "recommended", addCmd: "add tools" },
    { path: "HEARTBEAT.md", label: "HEARTBEAT.md", severity: "optional", addCmd: "add heartbeat" },
    { path: "MEMORY.md", label: "MEMORY.md", severity: "recommended", addCmd: "add memory" },
    { path: "memory", label: "memory/", severity: "recommended", addCmd: "add memory" },
    {
      path: "memory/projects/_index.md",
      label: "memory/projects/_index.md",
      severity: "optional",
      addCmd: "add memory"
    },
    {
      path: "memory/agents/_index.md",
      label: "memory/agents/_index.md",
      severity: "optional",
      addCmd: "add memory"
    },
    { path: ".gitignore", label: ".gitignore", severity: "optional", addCmd: "add gitignore" }
  ];
  const hasAgentsMd = await fs4.pathExists(path4.join(targetDir, "AGENTS.md"));
  const hasClaudeMd = await fs4.pathExists(path4.join(targetDir, "CLAUDE.md"));
  const hasCursorRules = await fs4.pathExists(path4.join(targetDir, ".cursorrules"));
  let errors = 0;
  let warnings = 0;
  for (const check of checks) {
    if (check.path === "AGENTS.md" && (hasClaudeMd || hasCursorRules)) {
      const alt = hasClaudeMd ? "CLAUDE.md" : ".cursorrules";
      console.log(`  ${chalk4.green("\u2705")} ${check.label} ${chalk4.dim(`(found as ${alt})`)}`);
      continue;
    }
    const exists = await fs4.pathExists(path4.join(targetDir, check.path));
    if (exists) {
      console.log(`  ${chalk4.green("\u2705")} ${check.label}`);
    } else {
      const addHint = check.addCmd ? chalk4.dim(` (run: ${chalk4.white(`create-ai-agent ${check.addCmd}`)})`) : "";
      if (check.severity === "required") {
        console.log(`  ${chalk4.red("\u274C")} ${check.label} \u2014 missing${addHint}`);
        errors++;
      } else if (check.severity === "recommended") {
        console.log(`  ${chalk4.yellow("\u26A0\uFE0F ")} ${check.label} \u2014 missing${addHint}`);
        warnings++;
      } else {
        console.log(`  ${chalk4.dim("\u25CB")} ${check.label} \u2014 ${chalk4.dim("not present")}${addHint}`);
      }
    }
  }
  const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
  const todayLog = await fs4.pathExists(path4.join(targetDir, "memory", `${today}.md`));
  if (todayLog) {
    console.log(`  ${chalk4.green("\u2705")} memory/${today}.md`);
  } else {
    console.log(`  ${chalk4.dim("\u25CB")} memory/${today}.md \u2014 ${chalk4.dim("no log for today yet (that's fine)")}`);
  }
  console.log();
  if (errors === 0 && warnings === 0) {
    console.log(chalk4.green.bold("\u2705 Workspace looks good!"));
  } else {
    const parts = [];
    if (errors > 0) parts.push(chalk4.red(`${errors} error${errors !== 1 ? "s" : ""}`));
    if (warnings > 0) parts.push(chalk4.yellow(`${warnings} warning${warnings !== 1 ? "s" : ""}`));
    console.log(parts.join(", "));
  }
  console.log();
  if (errors > 0) process.exit(1);
}

// src/cli.ts
var VERSION = "0.1.0";
var program = new Command();
program.name("create-ai-agent").description("Scaffold production-ready AI agent workspaces").version(VERSION, "-v, --version", "Show version").addHelpText(
  "after",
  `
${chalk5.bold("Examples:")}
  ${chalk5.cyan("npx create-ai-agent my-workspace")}          Scaffold a new agent workspace
  ${chalk5.cyan("npx create-ai-agent . --template solo")}     Scaffold in current directory
  ${chalk5.cyan("npx create-ai-agent --dry-run my-agent")}    Preview without writing files
  ${chalk5.cyan("create-ai-agent add heartbeat")}             Add HEARTBEAT.md to existing workspace
  ${chalk5.cyan("create-ai-agent validate")}                  Check workspace for missing files
  ${chalk5.cyan("create-ai-agent list-templates")}            Show available templates
`
);
program.command("init [directory]", { isDefault: true }).description("Scaffold a new agent workspace (default command)").option("-t, --template <name>", "Template to use (solo|team-lead|sub-agent|minimal)", "solo").option(
  "-p, --platform <name>",
  "Target platform (openclaw|claude-code|cursor|custom)",
  "openclaw"
).option("--no-git", "Skip git initialization").option("--no-interactive", "Skip prompts, use defaults (CI-friendly)").option("-y, --yes", "Accept all defaults").option("--dry-run", "Preview what would be created without writing files").option("--force", "Overwrite existing files").action(async (dir, opts) => {
  try {
    await initCommand(dir, {
      template: opts.template,
      platform: opts.platform,
      noGit: !opts.git,
      noInteractive: !opts.interactive || opts.yes,
      yes: opts.yes,
      dryRun: opts.dryRun,
      force: opts.force
    });
  } catch (err) {
    handleError(err);
  }
});
program.command("add [file]").description("Add a file to an existing workspace").addHelpText(
  "after",
  `
${chalk5.bold("Available files:")}
  soul       Add/regenerate SOUL.md
  heartbeat  Add HEARTBEAT.md
  ops        Add OPS.md
  memory     Initialize memory/ directory
  gitignore  Add .gitignore
  tools      Add TOOLS.md
  user       Add USER.md
  identity   Add IDENTITY.md
`
).option("--force", "Overwrite existing files").option("--dry-run", "Preview without writing").action(async (file, opts) => {
  try {
    await addCommand(file, {
      force: opts.force,
      dryRun: opts.dryRun
    });
  } catch (err) {
    handleError(err);
  }
});
program.command("validate").description("Check current workspace for missing files and issues").action(async () => {
  try {
    await validateCommand();
  } catch (err) {
    handleError(err);
  }
});
program.command("list-templates").description("Show available templates").action(() => {
  console.log();
  console.log(chalk5.bold("Available Templates:"));
  console.log();
  const templates = [
    {
      name: "solo",
      desc: "Single agent with all responsibilities",
      files: "AGENTS.md, SOUL.md, IDENTITY.md, USER.md, OPS.md, TOOLS.md, HEARTBEAT.md, MEMORY.md, memory/"
    },
    {
      name: "team-lead",
      desc: "Orchestrates sub-agents, delegates work",
      files: "All solo files + agent tracking templates"
    },
    {
      name: "sub-agent",
      desc: "Specialized worker with minimal footprint",
      files: "AGENTS.md, SOUL.md, CONTEXT.md"
    },
    {
      name: "minimal",
      desc: "Bare bones \u2014 just the essentials",
      files: "AGENTS.md, SOUL.md"
    }
  ];
  templates.forEach(({ name, desc, files }) => {
    console.log(`  ${chalk5.cyan.bold(name.padEnd(12))} ${desc}`);
    console.log(`  ${" ".repeat(12)} ${chalk5.dim(files)}`);
    console.log();
  });
  console.log(chalk5.bold("Available Platforms:"));
  console.log();
  const platforms = [
    { name: "openclaw", desc: "Full OpenClaw workspace (heartbeat, memory, Discord)" },
    { name: "claude-code", desc: "CLAUDE.md focused workspace for Claude Code" },
    { name: "cursor", desc: ".cursorrules + AGENT-CONTEXT.md for Cursor" },
    { name: "custom", desc: "Generic agent workspace, no platform-specific content" }
  ];
  platforms.forEach(({ name, desc }) => {
    console.log(`  ${chalk5.cyan.bold(name.padEnd(12))} ${desc}`);
  });
  console.log();
});
function handleError(err) {
  if (err instanceof Error) {
    console.error(chalk5.red(`
\u274C Error: ${err.message}`));
    if (process.env.DEBUG) {
      console.error(chalk5.dim(err.stack ?? ""));
    }
  } else {
    console.error(chalk5.red("\n\u274C An unexpected error occurred"));
    console.error(err);
  }
  process.exit(1);
}
program.parseAsync(process.argv).catch(handleError);
//# sourceMappingURL=cli.js.map