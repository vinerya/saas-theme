#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { buildCommand } from './commands/build';
import { validateCommand } from './commands/validate';
import { lintCommand } from './commands/lint';
import { diffCommand } from './commands/diff';
import { initCommand } from './commands/init';
import { previewCommand } from './commands/preview';
import { watchCommand } from './commands/watch';
import { modernCommand } from './commands/modern';
import { listTemplates } from './templates';

const program = new Command();

program
  .name('saas-theme')
  .description('Multi-tenant SaaS theming toolkit')
  .version('1.0.0');

// Build command
program
  .command('build')
  .description('Build themes to CSS files')
  .option('-i, --input <path>', 'Input directory containing theme files', './themes')
  .option('-o, --output <path>', 'Output directory for CSS files', './dist/themes')
  .option('-f, --format <format>', 'Output format (css, scss, less)', 'css')
  .option('-m, --minify', 'Minify output CSS', false)
  .option('-s, --source-maps', 'Generate source maps', false)
  .option('-p, --prefix <prefix>', 'CSS variable prefix', '--')
  .option('-w, --watch', 'Watch for changes and rebuild', false)
  .option('--strict', 'Enable strict validation mode', false)
  .option('--modern', 'Enable modern CSS features', false)
  .option('--container-queries', 'Enable Container Queries', false)
  .option('--css-layers', 'Enable CSS Layers (@layer)', false)
  .option('--logical-properties', 'Enable Logical Properties', false)
  .option('--color-functions', 'Enable Modern Color Functions', false)
  .option('--polyfills', 'Include polyfills for unsupported features', false)
  .option('--feature-detection', 'Generate feature detection CSS', false)
  .action(buildCommand);

// Validate command
program
  .command('validate')
  .description('Validate theme files against schema and accessibility rules')
  .argument('<files...>', 'Theme files to validate')
  .option('--wcag <level>', 'WCAG compliance level (AA, AAA)', 'AA')
  .option('--strict', 'Enable strict validation mode', false)
  .option('--json', 'Output results as JSON', false)
  .action(validateCommand);

// Lint command
program
  .command('lint')
  .description('Scan codebase for hardcoded styles')
  .option('-d, --dir <path>', 'Directory to scan', './src')
  .option('-e, --extensions <exts>', 'File extensions to scan', 'js,jsx,ts,tsx,vue,svelte')
  .option('--fix', 'Automatically fix issues where possible', false)
  .option('--json', 'Output results as JSON', false)
  .action(lintCommand);

// Diff command
program
  .command('diff')
  .description('Compare theme versions and show differences')
  .argument('<theme1>', 'First theme file')
  .argument('<theme2>', 'Second theme file')
  .option('--format <format>', 'Output format (text, json)', 'text')
  .option('--detailed', 'Show detailed differences', false)
  .action(diffCommand);

// Init command
program
  .command('init')
  .description('Initialize a new theme project')
  .option('-d, --dir <path>', 'Project directory', '.')
  .option('-t, --template <template>', 'Template to use (basic, advanced)', 'basic')
  .option('--tenant <name>', 'Initial tenant name')
  .action(initCommand);

// Preview command
program
  .command('preview')
  .description('Launch preview server for theme development')
  .option('-p, --port <port>', 'Server port', '3000')
  .option('-d, --dir <path>', 'Themes directory', './themes')
  .option('--open', 'Open browser automatically', false)
  .action(previewCommand);

// Watch command
program
  .command('watch')
  .description('Watch for theme changes and rebuild automatically')
  .option('-i, --input <path>', 'Input directory containing theme files', './themes')
  .option('-o, --output <path>', 'Output directory for CSS files', './dist/themes')
  .option('-f, --format <format>', 'Output format (css, scss, less)', 'css')
  .option('-m, --minify', 'Minify output CSS', false)
  .option('-s, --source-maps', 'Generate source maps', false)
  .option('-p, --prefix <prefix>', 'CSS variable prefix', '--')
  .option('--debounce <ms>', 'Debounce delay in milliseconds', '300')
  .action(async (options) => {
    await watchCommand({
      ...options,
      debounce: parseInt(options.debounce)
    });
  });

// Modern CSS command
program
  .command('modern')
  .description('Modern CSS features and detection')
  .option('-i, --input <path>', 'Input directory containing theme files')
  .option('-o, --output <path>', 'Output directory for CSS files')
  .option('-f, --format <format>', 'Output format (css, scss, less)', 'css')
  .option('-m, --minify', 'Minify output CSS', false)
  .option('-s, --source-maps', 'Generate source maps', false)
  .option('-p, --prefix <prefix>', 'CSS variable prefix', '--')
  .option('--detect', 'Detect modern CSS feature support', false)
  .option('--container-queries', 'Enable Container Queries', false)
  .option('--css-layers', 'Enable CSS Layers (@layer)', false)
  .option('--logical-properties', 'Enable Logical Properties', false)
  .option('--color-functions', 'Enable Modern Color Functions', false)
  .option('--polyfills', 'Include polyfills for unsupported features', false)
  .option('--feature-detection', 'Generate feature detection CSS', false)
  .action(modernCommand);

// Templates command
program
  .command('templates')
  .description('List available theme templates')
  .action(() => {
    listTemplates();
  });

// Error handling
program.configureOutput({
  writeErr: (str) => process.stderr.write(chalk.red(str))
});

program.exitOverride((err) => {
  if (err.code === 'commander.help') {
    process.exit(0);
  }
  if (err.code === 'commander.version') {
    process.exit(0);
  }
  console.error(chalk.red('Error:'), err.message);
  process.exit(1);
});

// Parse command line arguments
program.parse();
