import { join, resolve } from 'path';
import { existsSync } from 'fs';
import chalk from 'chalk';
import ora from 'ora';
import glob from 'fast-glob';
import chokidar from 'chokidar';
import { ThemeBuilder, defaultAccessibilityConfig } from '@saas-theme/core';
import type { BuildOptions, ModernBuildOptions } from '@saas-theme/core';

interface BuildCommandOptions {
  input: string;
  output: string;
  format: 'css' | 'scss' | 'less';
  minify: boolean;
  sourceMaps: boolean;
  prefix: string;
  watch: boolean;
  strict: boolean;
  // Modern CSS options
  modern?: boolean;
  containerQueries?: boolean;
  cssLayers?: boolean;
  logicalProperties?: boolean;
  colorFunctions?: boolean;
  polyfills?: boolean;
  featureDetection?: boolean;
}

export async function buildCommand(options: BuildCommandOptions): Promise<void> {
  const spinner = ora('Building themes...').start();

  try {
    const inputDir = resolve(options.input);
    const outputDir = resolve(options.output);

    if (!existsSync(inputDir)) {
      spinner.fail(`Input directory not found: ${inputDir}`);
      process.exit(1);
    }

    const themeFiles = await glob('**/*.json', {
      cwd: inputDir,
      absolute: true
    });

    if (themeFiles.length === 0) {
      spinner.warn('No theme files found in input directory');
      return;
    }

    const builder = new ThemeBuilder();
    const buildOptions: ModernBuildOptions = {
      outputDir,
      format: options.format,
      minify: options.minify,
      sourceMaps: options.sourceMaps,
      prefix: options.prefix,
      // Modern CSS options
      modern: options.modern || false,
      containerQueries: options.containerQueries || false,
      cssLayers: options.cssLayers || false,
      logicalProperties: options.logicalProperties || false,
      colorFunctions: options.colorFunctions || false,
      polyfills: options.polyfills || false,
      featureDetection: options.featureDetection || false
    };

    const accessibilityConfig = {
      ...defaultAccessibilityConfig,
      validation: {
        ...defaultAccessibilityConfig.validation,
        strictMode: options.strict
      }
    };

    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    for (const themeFile of themeFiles) {
      try {
        const result = await builder.buildThemeFromFile(
          themeFile,
          buildOptions,
          accessibilityConfig
        );

        // Log validation results
        if (result.validation.errors.length > 0) {
          errorCount++;
          errors.push(`${themeFile}: ${result.validation.errors.length} errors`);

          if (options.strict) {
            spinner.fail(`Build failed due to validation errors in ${themeFile}`);
            for (const error of result.validation.errors) {
              console.error(chalk.red(`  ✗ ${error.path}: ${error.message}`));
            }
            process.exit(1);
          }
        }

        if (result.validation.warnings.length > 0) {
          for (const warning of result.validation.warnings) {
            console.warn(chalk.yellow(`  ⚠ ${warning.path}: ${warning.message}`));
          }
        }

        successCount++;
      } catch (error) {
        errorCount++;
        errors.push(`${themeFile}: ${error}`);
      }
    }

    if (errorCount > 0 && !options.strict) {
      spinner.warn(`Built ${successCount} themes with ${errorCount} errors`);
      for (const error of errors) {
        console.error(chalk.red(`  ✗ ${error}`));
      }
    } else {
      spinner.succeed(`Successfully built ${successCount} themes`);
    }

    // Watch mode
    if (options.watch) {
      console.log(chalk.blue('👀 Watching for changes...'));

      const watcher = chokidar.watch('**/*.json', {
        cwd: inputDir,
        ignoreInitial: true
      });

      watcher.on('change', async (filePath) => {
        const fullPath = join(inputDir, filePath);
        console.log(chalk.blue(`🔄 Rebuilding ${filePath}...`));

        try {
          await builder.buildThemeFromFile(fullPath, buildOptions, accessibilityConfig);
          console.log(chalk.green(`✅ Rebuilt ${filePath}`));
        } catch (error) {
          console.error(chalk.red(`❌ Failed to rebuild ${filePath}: ${error}`));
        }
      });

      watcher.on('add', async (filePath) => {
        const fullPath = join(inputDir, filePath);
        console.log(chalk.blue(`➕ Building new theme ${filePath}...`));

        try {
          await builder.buildThemeFromFile(fullPath, buildOptions, accessibilityConfig);
          console.log(chalk.green(`✅ Built ${filePath}`));
        } catch (error) {
          console.error(chalk.red(`❌ Failed to build ${filePath}: ${error}`));
        }
      });

      // Keep process alive
      process.on('SIGINT', () => {
        console.log(chalk.yellow('\n👋 Stopping watch mode...'));
        watcher.close();
        process.exit(0);
      });
    }

  } catch (error) {
    spinner.fail(`Build failed: ${error}`);
    process.exit(1);
  }
}
