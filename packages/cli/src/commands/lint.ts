import { resolve } from 'path';
import { readFileSync } from 'fs';
import chalk from 'chalk';
import glob from 'fast-glob';

interface LintCommandOptions {
  dir: string;
  extensions: string;
  fix: boolean;
  json: boolean;
}

interface LintIssue {
  file: string;
  line: number;
  column: number;
  message: string;
  rule: string;
  severity: 'error' | 'warning';
}

export async function lintCommand(options: LintCommandOptions): Promise<void> {
  const extensions = options.extensions.split(',').map(ext => `**/*.${ext.trim()}`);
  const files = await glob(extensions, {
    cwd: resolve(options.dir),
    absolute: true
  });

  const issues: LintIssue[] = [];

  for (const file of files) {
    try {
      const content = readFileSync(file, 'utf8');
      const fileIssues = lintFile(file, content);
      issues.push(...fileIssues);
    } catch (error) {
      console.error(chalk.red(`Failed to read ${file}: ${error}`));
    }
  }

  if (options.json) {
    console.log(JSON.stringify(issues, null, 2));
  } else {
    displayLintResults(issues);
  }

  if (issues.some(issue => issue.severity === 'error')) {
    process.exit(1);
  }
}

function lintFile(filePath: string, content: string): LintIssue[] {
  const issues: LintIssue[] = [];
  const lines = content.split('\n');

  // Check for hardcoded colors
  const colorRegex = /#[0-9a-fA-F]{3,6}|rgb\([^)]+\)|rgba\([^)]+\)|hsl\([^)]+\)|hsla\([^)]+\)/g;

  lines.forEach((line, index) => {
    const matches = line.match(colorRegex);
    if (matches) {
      matches.forEach(match => {
        const column = line.indexOf(match);
        issues.push({
          file: filePath,
          line: index + 1,
          column: column + 1,
          message: `Hardcoded color value '${match}' should use CSS variable`,
          rule: 'no-hardcoded-colors',
          severity: 'warning'
        });
      });
    }
  });

  // Check for hardcoded font sizes
  const fontSizeRegex = /font-size:\s*\d+px/g;
  lines.forEach((line, index) => {
    const matches = line.match(fontSizeRegex);
    if (matches) {
      matches.forEach(match => {
        const column = line.indexOf(match);
        issues.push({
          file: filePath,
          line: index + 1,
          column: column + 1,
          message: `Hardcoded font size '${match}' should use CSS variable`,
          rule: 'no-hardcoded-font-sizes',
          severity: 'warning'
        });
      });
    }
  });

  return issues;
}

function displayLintResults(issues: LintIssue[]): void {
  if (issues.length === 0) {
    console.log(chalk.green('✅ No linting issues found'));
    return;
  }

  const groupedByFile = issues.reduce((acc, issue) => {
    if (!acc[issue.file]) {
      acc[issue.file] = [];
    }
    acc[issue.file].push(issue);
    return acc;
  }, {} as Record<string, LintIssue[]>);

  for (const [file, fileIssues] of Object.entries(groupedByFile)) {
    console.log(`\n${chalk.bold(file)}:`);

    for (const issue of fileIssues) {
      const icon = issue.severity === 'error' ? '✗' : '⚠';
      const color = issue.severity === 'error' ? chalk.red : chalk.yellow;
      console.log(color(`  ${icon} ${issue.line}:${issue.column} ${issue.message} (${issue.rule})`));
    }
  }

  const errorCount = issues.filter(i => i.severity === 'error').length;
  const warningCount = issues.filter(i => i.severity === 'warning').length;

  console.log(`\n${chalk.bold('Summary:')}`);
  console.log(`  Errors: ${chalk.red(errorCount)}`);
  console.log(`  Warnings: ${chalk.yellow(warningCount)}`);
}
