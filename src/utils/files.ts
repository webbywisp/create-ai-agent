import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import type { GeneratedFile, WriteResult, FileStatus } from '../types.js';

/**
 * Write generated files to disk with collision detection.
 * Returns an array of write results.
 */
export async function writeFiles(
  targetDir: string,
  files: GeneratedFile[],
  force = false,
): Promise<WriteResult[]> {
  await fs.ensureDir(targetDir);

  const results: WriteResult[] = [];

  for (const file of files) {
    const fullPath = path.join(targetDir, file.path);

    if (file.isDir) {
      await fs.ensureDir(fullPath);
      results.push({ path: file.path, status: 'created' });
      continue;
    }

    // Ensure parent directory exists
    await fs.ensureDir(path.dirname(fullPath));

    let status: FileStatus;
    const exists = await fs.pathExists(fullPath);

    if (exists && !force) {
      status = 'skipped';
    } else if (exists && force) {
      await fs.writeFile(fullPath, file.content, 'utf-8');
      status = 'overwritten';
    } else {
      await fs.writeFile(fullPath, file.content, 'utf-8');
      status = 'created';
    }

    results.push({ path: file.path, status });
  }

  return results;
}

/**
 * Print a dry-run file tree without writing anything.
 */
export function printDryRunTree(targetDir: string, files: GeneratedFile[]): void {
  const dirName = path.basename(targetDir);
  console.log(chalk.bold(`\n${dirName}/`));

  // Build a tree structure
  const sorted = [...files].sort((a, b) => {
    // Directories first, then alphabetical
    if (a.isDir && !b.isDir) return -1;
    if (!a.isDir && b.isDir) return 1;
    return a.path.localeCompare(b.path);
  });

  sorted.forEach((file, idx) => {
    const isLast = idx === sorted.length - 1;
    const prefix = isLast ? '└── ' : '├── ';
    const icon = file.isDir ? '📁' : getFileIcon(file.path);
    console.log(`  ${chalk.dim(prefix)}${icon} ${chalk.cyan(file.path)}`);
  });

  console.log();
}

function getFileIcon(filePath: string): string {
  const name = path.basename(filePath);
  if (name === 'SOUL.md') return '✨';
  if (name === 'AGENTS.md' || name === 'CLAUDE.md') return '🤖';
  if (name === 'MEMORY.md') return '🧠';
  if (name === 'HEARTBEAT.md') return '💓';
  if (name === 'USER.md') return '👤';
  if (name === 'OPS.md') return '⚙️';
  if (name === 'TOOLS.md') return '🔧';
  if (name === 'IDENTITY.md') return '🪪';
  if (name === '.gitignore') return '🙈';
  if (name.endsWith('.md')) return '📝';
  if (name === '.cursorrules') return '🎯';
  return '📄';
}

/**
 * Print write results summary.
 */
export function printWriteResults(results: WriteResult[]): void {
  const created = results.filter((r) => r.status === 'created');
  const skipped = results.filter((r) => r.status === 'skipped');
  const overwritten = results.filter((r) => r.status === 'overwritten');

  if (created.length > 0) {
    created.forEach((r) => {
      console.log(`  ${chalk.green('+')} ${r.path}`);
    });
  }
  if (overwritten.length > 0) {
    overwritten.forEach((r) => {
      console.log(`  ${chalk.yellow('~')} ${r.path} ${chalk.dim('(overwritten)')}`);
    });
  }
  if (skipped.length > 0) {
    skipped.forEach((r) => {
      console.log(`  ${chalk.dim('·')} ${r.path} ${chalk.dim('(already exists, skipped)')}`);
    });
  }
}
