import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import fs from 'fs-extra';
import { simpleGit } from 'simple-git';

import type { AgentConfig, Template, Platform } from '../types.js';
import { runWizard, buildDefaultConfig } from '../utils/prompts.js';
import { generateFiles } from '../generators/templates.js';
import { writeFiles, printDryRunTree, printWriteResults } from '../utils/files.js';

export interface InitOptions {
  template?: string;
  platform?: string;
  noGit?: boolean;
  noInteractive?: boolean;
  yes?: boolean;
  dryRun?: boolean;
  force?: boolean;
}

export async function initCommand(dirArg: string | undefined, opts: InitOptions): Promise<void> {
  // ─── Resolve target directory ─────────────────────────────────────────────
  const targetName = dirArg ?? '.';
  const targetDir = path.resolve(process.cwd(), targetName);
  const dirName = path.basename(targetDir);

  // ─── Header ───────────────────────────────────────────────────────────────
  console.log();
  console.log(chalk.bold.cyan('🔨 Agent Forge') + chalk.dim(' — scaffolding your AI workspace'));
  console.log();

  // ─── Check if directory already has content ───────────────────────────────
  const targetExists = await fs.pathExists(targetDir);
  if (targetExists && !opts.dryRun) {
    const entries = await fs.readdir(targetDir);
    const hasContent = entries.some((e) => !e.startsWith('.'));
    if (hasContent && !opts.force) {
      console.log(chalk.yellow(`⚠️  Directory ${chalk.bold(targetDir)} already has files.`));
      console.log(chalk.dim('   Existing files will be skipped. Use --force to overwrite.'));
      console.log();
    }
  }

  // ─── Gather config ────────────────────────────────────────────────────────
  let config: AgentConfig;

  const isInteractive = !opts.noInteractive && !opts.yes && process.stdin.isTTY;

  if (isInteractive) {
    const answers = await runWizard({
      template: opts.template as Template | undefined,
      platform: opts.platform as Platform | undefined,
      gitInit: opts.noGit ? false : undefined,
    });

    config = buildDefaultConfig(targetDir, dirName, {
      agentName: answers.agentName,
      agentRole: answers.agentRole,
      template: answers.template,
      platform: answers.platform,
      personality: answers.personality,
      userName: answers.userName,
      gitInit: answers.gitInit,
      dryRun: opts.dryRun ?? false,
    });
  } else {
    // Non-interactive: use flags + defaults
    config = buildDefaultConfig(targetDir, dirName, {
      template: (opts.template as Template) ?? 'solo',
      platform: (opts.platform as Platform) ?? 'openclaw',
      gitInit: !opts.noGit,
      dryRun: opts.dryRun ?? false,
    });
    console.log(chalk.dim('Running in non-interactive mode with defaults.'));
    console.log(
      chalk.dim(
        `  Template: ${config.template} | Platform: ${config.platform} | Git: ${config.gitInit}`,
      ),
    );
    console.log();
  }

  // ─── Generate file list ───────────────────────────────────────────────────
  const files = generateFiles(config);

  // ─── Dry run mode ─────────────────────────────────────────────────────────
  if (config.dryRun) {
    console.log(chalk.bold.yellow('🔍 Dry run — no files will be written\n'));
    printDryRunTree(config.targetDir, files);
    console.log(chalk.dim(`  ${files.length} files/dirs would be created`));
    console.log();
    console.log(chalk.dim('Run without --dry-run to create the workspace.'));
    return;
  }

  // ─── Write files ──────────────────────────────────────────────────────────
  const spinner = ora('Scaffolding workspace...').start();

  let results;
  try {
    results = await writeFiles(config.targetDir, files, opts.force ?? false);
    spinner.succeed('Files scaffolded');
  } catch (err) {
    spinner.fail('Failed to write files');
    throw err;
  }

  // ─── Git init ─────────────────────────────────────────────────────────────
  if (config.gitInit) {
    const gitSpinner = ora('Initializing git repository...').start();
    try {
      const git = simpleGit(config.targetDir);
      const isRepo = await git.checkIsRepo().catch(() => false);
      if (!isRepo) {
        await git.init();
        await git.add('.gitignore');
        gitSpinner.succeed('Git repository initialized');
      } else {
        gitSpinner.info('Git repository already exists, skipped');
      }
    } catch (err) {
      gitSpinner.warn('Git init failed (git may not be installed)');
    }
  }

  // ─── Summary ──────────────────────────────────────────────────────────────
  const created = results.filter((r) => r.status === 'created' && !r.path.endsWith('/'));
  const skipped = results.filter((r) => r.status === 'skipped');
  const overwritten = results.filter((r) => r.status === 'overwritten');

  console.log();
  console.log(chalk.bold.green('✅ Workspace scaffolded at ') + chalk.bold(config.targetDir));
  console.log();

  printWriteResults(results);

  const total = created.length + overwritten.length;
  console.log();
  console.log(
    chalk.dim(
      `  ${total} file(s) written${skipped.length > 0 ? `, ${skipped.length} skipped` : ''}`,
    ),
  );

  // ─── Next steps ───────────────────────────────────────────────────────────
  console.log();
  console.log(chalk.bold('Next steps:'));
  const cdLine =
    config.targetDir !== process.cwd() ? `  ${chalk.cyan(`cd ${path.relative(process.cwd(), config.targetDir) || '.'}`)}` : '';

  if (cdLine) console.log(cdLine);
  console.log(
    chalk.dim(
      `  # Edit ${chalk.white('SOUL.md')} to refine ${config.agentName}'s persona`,
    ),
  );
  console.log(
    chalk.dim(`  # Edit ${chalk.white('USER.md')} with info about ${config.userName}`),
  );
  if (config.platform === 'openclaw') {
    console.log(chalk.dim(`  # Review ${chalk.white('HEARTBEAT.md')} and ${chalk.white('OPS.md')}`));
  }
  console.log();
}
