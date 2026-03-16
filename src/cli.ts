import { Command } from 'commander';
import chalk from 'chalk';
import { initCommand } from './commands/init.js';
import { addCommand } from './commands/add.js';
import { validateCommand } from './commands/validate.js';

const VERSION = '0.1.0';

const program = new Command();

program
  .name('create-ai-agent')
  .description('Scaffold production-ready AI agent workspaces')
  .version(VERSION, '-v, --version', 'Show version')
  .addHelpText(
    'after',
    `
${chalk.bold('Examples:')}
  ${chalk.cyan('npx create-ai-agent my-workspace')}          Scaffold a new agent workspace
  ${chalk.cyan('npx create-ai-agent . --template solo')}     Scaffold in current directory
  ${chalk.cyan('npx create-ai-agent --dry-run my-agent')}    Preview without writing files
  ${chalk.cyan('create-ai-agent add heartbeat')}             Add HEARTBEAT.md to existing workspace
  ${chalk.cyan('create-ai-agent validate')}                  Check workspace for missing files
  ${chalk.cyan('create-ai-agent list-templates')}            Show available templates
`,
  );

// ─── init command (also the default) ─────────────────────────────────────────

program
  .command('init [directory]', { isDefault: true })
  .description('Scaffold a new agent workspace (default command)')
  .option('-t, --template <name>', 'Template to use (solo|team-lead|sub-agent|minimal)', 'solo')
  .option(
    '-p, --platform <name>',
    'Target platform (openclaw|claude-code|cursor|custom)',
    'openclaw',
  )
  .option('--no-git', 'Skip git initialization')
  .option('--no-interactive', 'Skip prompts, use defaults (CI-friendly)')
  .option('-y, --yes', 'Accept all defaults')
  .option('--dry-run', 'Preview what would be created without writing files')
  .option('--force', 'Overwrite existing files')
  .action(async (dir: string | undefined, opts) => {
    try {
      await initCommand(dir, {
        template: opts.template,
        platform: opts.platform,
        noGit: !opts.git,
        noInteractive: !opts.interactive || opts.yes,
        yes: opts.yes,
        dryRun: opts.dryRun,
        force: opts.force,
      });
    } catch (err) {
      handleError(err);
    }
  });

// ─── add command ──────────────────────────────────────────────────────────────

program
  .command('add [file]')
  .description('Add a file to an existing workspace')
  .addHelpText(
    'after',
    `
${chalk.bold('Available files:')}
  soul       Add/regenerate SOUL.md
  heartbeat  Add HEARTBEAT.md
  ops        Add OPS.md
  memory     Initialize memory/ directory
  gitignore  Add .gitignore
  tools      Add TOOLS.md
  user       Add USER.md
  identity   Add IDENTITY.md
`,
  )
  .option('--force', 'Overwrite existing files')
  .option('--dry-run', 'Preview without writing')
  .action(async (file: string | undefined, opts) => {
    try {
      await addCommand(file, {
        force: opts.force,
        dryRun: opts.dryRun,
      });
    } catch (err) {
      handleError(err);
    }
  });

// ─── validate command ─────────────────────────────────────────────────────────

program
  .command('validate')
  .description('Check current workspace for missing files and issues')
  .action(async () => {
    try {
      await validateCommand();
    } catch (err) {
      handleError(err);
    }
  });

// ─── list-templates command ───────────────────────────────────────────────────

program
  .command('list-templates')
  .description('Show available templates')
  .action(() => {
    console.log();
    console.log(chalk.bold('Available Templates:'));
    console.log();

    const templates = [
      {
        name: 'solo',
        desc: 'Single agent with all responsibilities',
        files: 'AGENTS.md, SOUL.md, IDENTITY.md, USER.md, OPS.md, TOOLS.md, HEARTBEAT.md, MEMORY.md, memory/',
      },
      {
        name: 'team-lead',
        desc: 'Orchestrates sub-agents, delegates work',
        files: 'All solo files + agent tracking templates',
      },
      {
        name: 'sub-agent',
        desc: 'Specialized worker with minimal footprint',
        files: 'AGENTS.md, SOUL.md, CONTEXT.md',
      },
      {
        name: 'minimal',
        desc: 'Bare bones — just the essentials',
        files: 'AGENTS.md, SOUL.md',
      },
    ];

    templates.forEach(({ name, desc, files }) => {
      console.log(`  ${chalk.cyan.bold(name.padEnd(12))} ${desc}`);
      console.log(`  ${' '.repeat(12)} ${chalk.dim(files)}`);
      console.log();
    });

    console.log(chalk.bold('Available Platforms:'));
    console.log();

    const platforms = [
      { name: 'openclaw', desc: 'Full OpenClaw workspace (heartbeat, memory, Discord)' },
      { name: 'claude-code', desc: 'CLAUDE.md focused workspace for Claude Code' },
      { name: 'cursor', desc: '.cursorrules + AGENT-CONTEXT.md for Cursor' },
      { name: 'custom', desc: 'Generic agent workspace, no platform-specific content' },
    ];

    platforms.forEach(({ name, desc }) => {
      console.log(`  ${chalk.cyan.bold(name.padEnd(12))} ${desc}`);
    });

    console.log();
  });

// ─── Error handler ─────────────────────────────────────────────────────────

function handleError(err: unknown): void {
  if (err instanceof Error) {
    console.error(chalk.red(`\n❌ Error: ${err.message}`));
    if (process.env.DEBUG) {
      console.error(chalk.dim(err.stack ?? ''));
    }
  } else {
    console.error(chalk.red('\n❌ An unexpected error occurred'));
    console.error(err);
  }
  process.exit(1);
}

// ─── Parse ─────────────────────────────────────────────────────────────────

program.parseAsync(process.argv).catch(handleError);
