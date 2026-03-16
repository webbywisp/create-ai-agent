import type { AgentConfig } from '../types.js';
import type { GeneratedFile } from '../types.js';

function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}

export function generateMemoryFiles(config: AgentConfig): GeneratedFile[] {
  const today = todayIso();
  const { agentName, template } = config;

  const files: GeneratedFile[] = [
    // memory/ directory
    { path: 'memory', isDir: true, content: '' },

    // Today's daily log
    {
      path: `memory/${today}.md`,
      content: generateDailyNote(today, agentName),
    },

    // Projects index
    { path: 'memory/projects', isDir: true, content: '' },
    {
      path: 'memory/projects/_index.md',
      content: generateProjectsIndex(),
    },

    // Agents index (solo + team-lead)
    { path: 'memory/agents', isDir: true, content: '' },
    {
      path: 'memory/agents/_index.md',
      content: generateAgentsIndex(),
    },
  ];

  // Team-lead gets an agent template
  if (template === 'team-lead') {
    files.push({
      path: 'memory/agents/AGENT-TEMPLATE.md',
      content: generateAgentTemplate(),
    });
  }

  return files;
}

function generateDailyNote(date: string, agentName: string): string {
  return `# ${date}

_${agentName}'s daily log — bootstrapped by create-ai-agent_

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

function generateProjectsIndex(): string {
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

function generateAgentsIndex(): string {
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

function generateAgentTemplate(): string {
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
| YYYY-MM-DD | Spawned | — |

## Notes

[Any relevant context, gotchas, or coordination notes]
`;
}
