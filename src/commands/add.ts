import path from 'path';
import chalk from 'chalk';
import fs from 'fs-extra';
import inquirer from 'inquirer';

import type { AgentConfig } from '../types.js';
import { buildDefaultConfig } from '../utils/prompts.js';
import { generateGitignore } from '../generators/gitignore.js';
import { generateMemoryFiles } from '../generators/memory.js';
import { generateSoul } from '../generators/soul.js';
import { generateFiles } from '../generators/templates.js';
import { writeFiles, printWriteResults } from '../utils/files.js';

const ADDABLE_FILES = [
  'soul',
  'heartbeat',
  'ops',
  'memory',
  'gitignore',
  'tools',
  'user',
  'identity',
] as const;

type AddableFile = (typeof ADDABLE_FILES)[number];

export interface AddOptions {
  force?: boolean;
  dryRun?: boolean;
}

export async function addCommand(fileArg: string | undefined, opts: AddOptions): Promise<void> {
  const targetDir = process.cwd();

  console.log();

  // If no file specified, prompt
  let fileType: AddableFile;
  if (!fileArg) {
    const { choice } = await inquirer.prompt([
      {
        type: 'list',
        name: 'choice',
        message: 'Which file do you want to add?',
        choices: ADDABLE_FILES.map((f) => ({ name: f, value: f })),
      },
    ]);
    fileType = choice;
  } else {
    const normalized = fileArg.toLowerCase() as AddableFile;
    if (!ADDABLE_FILES.includes(normalized)) {
      console.error(
        chalk.red(
          `Unknown file type: ${fileArg}\nAvailable: ${ADDABLE_FILES.join(', ')}`,
        ),
      );
      process.exit(1);
    }
    fileType = normalized;
  }

  // Try to load existing config from IDENTITY.md
  const config = await loadExistingConfig(targetDir);

  let files;
  switch (fileType) {
    case 'soul':
      files = [{ path: 'SOUL.md', content: generateSoul(config) }];
      break;
    case 'heartbeat':
      files = [{ path: 'HEARTBEAT.md', content: generateHeartbeatForAdd(config) }];
      break;
    case 'ops':
      files = [{ path: 'OPS.md', content: generateOpsForAdd(config) }];
      break;
    case 'memory':
      files = generateMemoryFiles(config);
      break;
    case 'gitignore':
      files = [{ path: '.gitignore', content: generateGitignore() }];
      break;
    case 'tools':
      files = [{ path: 'TOOLS.md', content: generateToolsForAdd(config) }];
      break;
    case 'user':
      files = [{ path: 'USER.md', content: generateUserForAdd(config) }];
      break;
    case 'identity':
      files = [{ path: 'IDENTITY.md', content: generateIdentityForAdd(config) }];
      break;
    default:
      console.error(chalk.red(`Unknown file type: ${fileType}`));
      process.exit(1);
  }

  if (opts.dryRun) {
    console.log(chalk.yellow('Dry run — files that would be created:'));
    files.forEach((f) => console.log(`  + ${f.path}`));
    return;
  }

  const results = await writeFiles(targetDir, files, opts.force ?? false);
  printWriteResults(results);

  const written = results.filter((r) => r.status !== 'skipped');
  if (written.length > 0) {
    console.log(chalk.green(`\n✅ Added ${written.length} file(s)`));
  } else {
    console.log(chalk.yellow('\n⚠️  All files already exist. Use --force to overwrite.'));
  }
}

async function loadExistingConfig(targetDir: string): Promise<AgentConfig> {
  // Try to parse IDENTITY.md for agent name/role
  const identityPath = path.join(targetDir, 'IDENTITY.md');
  let agentName = 'Agent';
  let agentRole = 'An AI assistant';
  let platform: AgentConfig['platform'] = 'openclaw';

  if (await fs.pathExists(identityPath)) {
    const content = await fs.readFile(identityPath, 'utf-8');
    const nameMatch = content.match(/\*\*Name:\*\*\s*(.+)/);
    const roleMatch = content.match(/\*\*Role:\*\*\s*(.+)/);
    const platformMatch = content.match(/\*\*Platform:\*\*\s*(.+)/);

    if (nameMatch) agentName = nameMatch[1].trim();
    if (roleMatch) agentRole = roleMatch[1].trim();
    if (platformMatch) {
      const p = platformMatch[1].trim();
      if (['openclaw', 'claude-code', 'cursor', 'custom'].includes(p)) {
        platform = p as AgentConfig['platform'];
      }
    }
  }

  return buildDefaultConfig(targetDir, path.basename(targetDir), {
    agentName,
    agentRole,
    platform,
    template: 'solo',
    gitInit: false,
    dryRun: false,
  });
}

function generateHeartbeatForAdd(config: AgentConfig): string {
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

function generateOpsForAdd(config: AgentConfig): string {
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

function generateToolsForAdd(_config: AgentConfig): string {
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

function generateUserForAdd(config: AgentConfig): string {
  return `# USER.md - About Your Human

- **Name:** User
- **What to call them:** User
- **Timezone:** Unknown
- **Notes:** Fill this in as you learn more.

## Context

<!-- Add context as you learn it -->
`;
}

function generateIdentityForAdd(config: AgentConfig): string {
  return `# IDENTITY.md

- **Name:** ${config.agentName}
- **Role:** ${config.agentRole}
- **Platform:** ${config.platform}
- **Emoji:** ✨
`;
}
