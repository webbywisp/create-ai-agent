import inquirer from 'inquirer';
import type { AgentConfig, Template, Platform } from '../types.js';

export interface WizardAnswers {
  agentName: string;
  agentRole: string;
  template: Template;
  platform: Platform;
  personality: string;
  userName: string;
  gitInit: boolean;
}

export async function runWizard(defaults?: Partial<WizardAnswers>): Promise<WizardAnswers> {
  const answers = await inquirer.prompt<WizardAnswers>([
    {
      type: 'input',
      name: 'agentName',
      message: "What is your agent's name?",
      default: defaults?.agentName ?? 'Sage',
      validate: (input: string) => {
        if (!input.trim()) return 'Agent name cannot be empty';
        if (input.length > 50) return 'Agent name must be under 50 characters';
        return true;
      },
    },
    {
      type: 'input',
      name: 'agentRole',
      message: "Describe your agent's role in one sentence:",
      default: defaults?.agentRole ?? 'A helpful AI assistant',
      validate: (input: string) => {
        if (!input.trim()) return 'Role description cannot be empty';
        return true;
      },
    },
    {
      type: 'list',
      name: 'template',
      message: 'Choose a template:',
      default: defaults?.template ?? 'solo',
      choices: [
        {
          name: 'solo       — single agent, all responsibilities',
          value: 'solo',
          short: 'solo',
        },
        {
          name: 'team-lead  — orchestrates sub-agents, delegates work',
          value: 'team-lead',
          short: 'team-lead',
        },
        {
          name: 'sub-agent  — specialized worker, minimal footprint',
          value: 'sub-agent',
          short: 'sub-agent',
        },
        {
          name: 'minimal    — bare bones, just AGENTS.md + SOUL.md',
          value: 'minimal',
          short: 'minimal',
        },
      ],
    },
    {
      type: 'list',
      name: 'platform',
      message: 'Target platform:',
      default: defaults?.platform ?? 'openclaw',
      choices: [
        {
          name: 'openclaw    — full OpenClaw workspace (heartbeat, memory, Discord)',
          value: 'openclaw',
          short: 'openclaw',
        },
        {
          name: 'claude-code — CLAUDE.md focused workspace',
          value: 'claude-code',
          short: 'claude-code',
        },
        {
          name: 'cursor      — .cursorrules + agent context',
          value: 'cursor',
          short: 'cursor',
        },
        {
          name: 'custom      — generic agent workspace',
          value: 'custom',
          short: 'custom',
        },
      ],
    },
    {
      type: 'input',
      name: 'userName',
      message: 'Name of the human this agent serves:',
      default: defaults?.userName ?? 'User',
      validate: (input: string) => {
        if (!input.trim()) return 'User name cannot be empty';
        return true;
      },
    },
    {
      type: 'input',
      name: 'personality',
      message: "Agent personality / vibe (optional, e.g. 'sharp, efficient, no fluff'):",
      default: defaults?.personality ?? '',
    },
    {
      type: 'confirm',
      name: 'gitInit',
      message: 'Initialize a git repository?',
      default: defaults?.gitInit ?? true,
    },
  ]);

  return answers;
}

export function buildDefaultConfig(
  targetDir: string,
  dirName: string,
  overrides: Partial<AgentConfig> = {},
): AgentConfig {
  return {
    targetDir,
    dirName,
    agentName: 'Sage',
    agentRole: 'A helpful AI assistant',
    template: 'solo',
    platform: 'openclaw',
    personality: '',
    userName: 'User',
    gitInit: true,
    dryRun: false,
    ...overrides,
  };
}
