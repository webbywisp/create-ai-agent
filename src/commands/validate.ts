import path from 'path';
import chalk from 'chalk';
import fs from 'fs-extra';

export async function validateCommand(): Promise<void> {
  const targetDir = process.cwd();

  console.log();
  console.log(chalk.bold('🔍 Validating workspace...'));
  console.log();

  type Severity = 'required' | 'recommended' | 'optional';

  const checks: Array<{
    path: string;
    label: string;
    severity: Severity;
    addCmd?: string;
  }> = [
    { path: 'AGENTS.md', label: 'AGENTS.md', severity: 'required', addCmd: 'add soul' },
    { path: 'SOUL.md', label: 'SOUL.md', severity: 'required', addCmd: 'add soul' },
    { path: 'USER.md', label: 'USER.md', severity: 'required', addCmd: 'add user' },
    { path: 'IDENTITY.md', label: 'IDENTITY.md', severity: 'recommended', addCmd: 'add identity' },
    { path: 'OPS.md', label: 'OPS.md', severity: 'recommended', addCmd: 'add ops' },
    { path: 'TOOLS.md', label: 'TOOLS.md', severity: 'recommended', addCmd: 'add tools' },
    { path: 'HEARTBEAT.md', label: 'HEARTBEAT.md', severity: 'optional', addCmd: 'add heartbeat' },
    { path: 'MEMORY.md', label: 'MEMORY.md', severity: 'recommended', addCmd: 'add memory' },
    { path: 'memory', label: 'memory/', severity: 'recommended', addCmd: 'add memory' },
    {
      path: 'memory/projects/_index.md',
      label: 'memory/projects/_index.md',
      severity: 'optional',
      addCmd: 'add memory',
    },
    {
      path: 'memory/agents/_index.md',
      label: 'memory/agents/_index.md',
      severity: 'optional',
      addCmd: 'add memory',
    },
    { path: '.gitignore', label: '.gitignore', severity: 'optional', addCmd: 'add gitignore' },
  ];

  // Also accept CLAUDE.md or .cursorrules as alternatives to AGENTS.md
  const hasAgentsMd = await fs.pathExists(path.join(targetDir, 'AGENTS.md'));
  const hasClaudeMd = await fs.pathExists(path.join(targetDir, 'CLAUDE.md'));
  const hasCursorRules = await fs.pathExists(path.join(targetDir, '.cursorrules'));

  let errors = 0;
  let warnings = 0;

  for (const check of checks) {
    // Special case for AGENTS.md — accept alternatives
    if (check.path === 'AGENTS.md' && (hasClaudeMd || hasCursorRules)) {
      const alt = hasClaudeMd ? 'CLAUDE.md' : '.cursorrules';
      console.log(`  ${chalk.green('✅')} ${check.label} ${chalk.dim(`(found as ${alt})`)}`);
      continue;
    }

    const exists = await fs.pathExists(path.join(targetDir, check.path));

    if (exists) {
      console.log(`  ${chalk.green('✅')} ${check.label}`);
    } else {
      const addHint = check.addCmd
        ? chalk.dim(` (run: ${chalk.white(`create-ai-agent ${check.addCmd}`)})`)
        : '';

      if (check.severity === 'required') {
        console.log(`  ${chalk.red('❌')} ${check.label} — missing${addHint}`);
        errors++;
      } else if (check.severity === 'recommended') {
        console.log(`  ${chalk.yellow('⚠️ ')} ${check.label} — missing${addHint}`);
        warnings++;
      } else {
        console.log(`  ${chalk.dim('○')} ${check.label} — ${chalk.dim('not present')}${addHint}`);
      }
    }
  }

  // Check if memory has a today's log
  const today = new Date().toISOString().split('T')[0];
  const todayLog = await fs.pathExists(path.join(targetDir, 'memory', `${today}.md`));
  if (todayLog) {
    console.log(`  ${chalk.green('✅')} memory/${today}.md`);
  } else {
    console.log(`  ${chalk.dim('○')} memory/${today}.md — ${chalk.dim("no log for today yet (that's fine)")}`);
  }

  console.log();

  if (errors === 0 && warnings === 0) {
    console.log(chalk.green.bold('✅ Workspace looks good!'));
  } else {
    const parts = [];
    if (errors > 0) parts.push(chalk.red(`${errors} error${errors !== 1 ? 's' : ''}`));
    if (warnings > 0) parts.push(chalk.yellow(`${warnings} warning${warnings !== 1 ? 's' : ''}`));
    console.log(parts.join(', '));
  }

  console.log();

  if (errors > 0) process.exit(1);
}
