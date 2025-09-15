import { resolve } from 'path';
import chalk from 'chalk';
import { ThemeBuilder, defaultAccessibilityConfig } from '@saas-theme/core';

interface ValidateCommandOptions {
  wcag: 'AA' | 'AAA';
  strict: boolean;
  json: boolean;
}

export async function validateCommand(files: string[], options: ValidateCommandOptions): Promise<void> {
  const builder = new ThemeBuilder();

  const accessibilityConfig = {
    ...defaultAccessibilityConfig,
    wcagLevel: options.wcag,
    validation: {
      ...defaultAccessibilityConfig.validation,
      strictMode: options.strict
    }
  };

  const results = [];
  let totalErrors = 0;
  let totalWarnings = 0;

  for (const file of files) {
    const filePath = resolve(file);

    try {
      const theme = await builder.loadTheme(filePath);
      const resolvedTheme = await builder.resolveTheme(theme, filePath);
      const validation = await builder.validateTheme(resolvedTheme, accessibilityConfig);

      results.push({
        file: filePath,
        valid: validation.valid,
        errors: validation.errors,
        warnings: validation.warnings
      });

      totalErrors += validation.errors.length;
      totalWarnings += validation.warnings.length;

      if (!options.json) {
        console.log(`\n${chalk.bold(file)}:`);

        if (validation.valid) {
          console.log(chalk.green('  ✅ Valid'));
        } else {
          console.log(chalk.red('  ❌ Invalid'));
        }

        for (const error of validation.errors) {
          console.log(chalk.red(`  ✗ ${error.path}: ${error.message}`));
        }

        for (const warning of validation.warnings) {
          console.log(chalk.yellow(`  ⚠ ${warning.path}: ${warning.message}`));
        }
      }

    } catch (error) {
      results.push({
        file: filePath,
        valid: false,
        error: error instanceof Error ? error.message : String(error)
      });

      totalErrors++;

      if (!options.json) {
        console.log(`\n${chalk.bold(file)}:`);
        console.log(chalk.red(`  ❌ Failed to load: ${error}`));
      }
    }
  }

  if (options.json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    console.log(`\n${chalk.bold('Summary:')}`);
    console.log(`  Files: ${files.length}`);
    console.log(`  Errors: ${chalk.red(totalErrors)}`);
    console.log(`  Warnings: ${chalk.yellow(totalWarnings)}`);
  }

  if (totalErrors > 0) {
    process.exit(1);
  }
}
