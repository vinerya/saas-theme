import { resolve } from 'path';
import { existsSync } from 'fs';
import chalk from 'chalk';
import ora from 'ora';
import { ThemeBuilder } from '@saas-theme/core';
import { FeatureDetector } from '@saas-theme/core';
import type { ModernBuildOptions, ModernCSSSupport } from '@saas-theme/core';

interface ModernCommandOptions {
  input?: string;
  output?: string;
  detect?: boolean;
  containerQueries?: boolean;
  cssLayers?: boolean;
  logicalProperties?: boolean;
  colorFunctions?: boolean;
  polyfills?: boolean;
  featureDetection?: boolean;
  format?: 'css' | 'scss' | 'less';
  minify?: boolean;
  sourceMaps?: boolean;
  prefix?: string;
}

export async function modernCommand(options: ModernCommandOptions): Promise<void> {
  // Feature detection mode
  if (options.detect) {
    await detectModernFeatures();
    return;
  }

  // Build mode with modern CSS features
  if (options.input && options.output) {
    await buildWithModernFeatures(options);
    return;
  }

  // Show help if no valid options provided
  console.log(chalk.blue('Modern CSS Features Command'));
  console.log('');
  console.log('Usage:');
  console.log('  saas-theme modern --detect                    # Detect browser support');
  console.log('  saas-theme modern -i themes -o dist          # Build with modern CSS');
  console.log('');
  console.log('Modern CSS Options:');
  console.log('  --container-queries     Enable Container Queries');
  console.log('  --css-layers           Enable CSS Layers (@layer)');
  console.log('  --logical-properties   Enable Logical Properties');
  console.log('  --color-functions      Enable Modern Color Functions');
  console.log('  --polyfills            Include polyfills for unsupported features');
  console.log('  --feature-detection    Generate feature detection CSS');
}

async function detectModernFeatures(): Promise<void> {
  const spinner = ora('Detecting modern CSS feature support...').start();

  try {
    const detector = new FeatureDetector();
    const support: ModernCSSSupport = await detector.detectSupport();

    spinner.succeed('Feature detection complete');
    console.log('');
    console.log(chalk.bold('Modern CSS Feature Support:'));
    console.log('');

    const features = [
      { name: 'Container Queries', key: 'containerQueries' as keyof ModernCSSSupport },
      { name: 'CSS Layers (@layer)', key: 'cssLayers' as keyof ModernCSSSupport },
      { name: 'Logical Properties', key: 'logicalProperties' as keyof ModernCSSSupport },
      { name: 'Color Functions (OKLCH, color-mix)', key: 'colorFunctions' as keyof ModernCSSSupport },
      { name: 'Custom Properties', key: 'customProperties' as keyof ModernCSSSupport }
    ];

    for (const feature of features) {
      const supported = support[feature.key];
      const icon = supported ? '✅' : '❌';
      const color = supported ? chalk.green : chalk.red;
      const status = supported ? 'Supported' : 'Not Supported';

      console.log(`  ${icon} ${color(feature.name)}: ${status}`);
    }

    console.log('');

    // Provide recommendations
    const unsupportedFeatures = features.filter(f => !support[f.key]);
    if (unsupportedFeatures.length > 0) {
      console.log(chalk.yellow('💡 Recommendations:'));
      console.log('');
      console.log('  Consider using polyfills for unsupported features:');

      if (!support.containerQueries) {
        console.log('  • Container Queries: @container-query-polyfill/core');
      }
      if (!support.cssLayers) {
        console.log('  • CSS Layers: Use cascade fallbacks');
      }
      if (!support.logicalProperties) {
        console.log('  • Logical Properties: postcss-logical');
      }
      if (!support.colorFunctions) {
        console.log('  • Color Functions: postcss-preset-env');
      }

      console.log('');
      console.log('  Use --polyfills flag to automatically include polyfills');
    } else {
      console.log(chalk.green('🎉 All modern CSS features are supported!'));
    }

  } catch (error) {
    spinner.fail(`Feature detection failed: ${error}`);
    process.exit(1);
  }
}

async function buildWithModernFeatures(options: ModernCommandOptions): Promise<void> {
  const spinner = ora('Building themes with modern CSS features...').start();

  try {
    const inputDir = resolve(options.input!);
    const outputDir = resolve(options.output!);

    if (!existsSync(inputDir)) {
      spinner.fail(`Input directory not found: ${inputDir}`);
      process.exit(1);
    }

    const builder = new ThemeBuilder();
    const buildOptions: ModernBuildOptions = {
      outputDir,
      format: options.format || 'css',
      minify: options.minify || false,
      sourceMaps: options.sourceMaps || false,
      prefix: options.prefix || '--',
      // Modern CSS options
      modern: true,
      containerQueries: options.containerQueries || false,
      cssLayers: options.cssLayers || false,
      logicalProperties: options.logicalProperties || false,
      colorFunctions: options.colorFunctions || false,
      polyfills: options.polyfills || false,
      featureDetection: options.featureDetection || false
    };

    // Show enabled features
    const enabledFeatures = [];
    if (buildOptions.containerQueries) enabledFeatures.push('Container Queries');
    if (buildOptions.cssLayers) enabledFeatures.push('CSS Layers');
    if (buildOptions.logicalProperties) enabledFeatures.push('Logical Properties');
    if (buildOptions.colorFunctions) enabledFeatures.push('Color Functions');
    if (buildOptions.polyfills) enabledFeatures.push('Polyfills');
    if (buildOptions.featureDetection) enabledFeatures.push('Feature Detection');

    if (enabledFeatures.length > 0) {
      spinner.text = `Building with: ${enabledFeatures.join(', ')}`;
    }

    // Build themes with modern CSS support
    const glob = await import('fast-glob');
    const themeFiles = await glob.default('**/*.json', {
      cwd: inputDir,
      absolute: true
    });

    if (themeFiles.length === 0) {
      spinner.warn('No theme files found in input directory');
      return;
    }

    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    for (const themeFile of themeFiles) {
      try {
        await builder.buildThemeFromFile(themeFile, buildOptions);
        successCount++;
      } catch (error) {
        errorCount++;
        errors.push(`${themeFile}: ${error}`);
      }
    }

    if (errorCount > 0) {
      spinner.warn(`Built ${successCount} themes with ${errorCount} errors`);
      for (const error of errors) {
        console.error(chalk.red(`  ✗ ${error}`));
      }
    } else {
      spinner.succeed(`Successfully built ${successCount} themes with modern CSS features`);

      if (enabledFeatures.length > 0) {
        console.log('');
        console.log(chalk.green('✨ Modern CSS features included:'));
        for (const feature of enabledFeatures) {
          console.log(`  • ${feature}`);
        }
      }
    }

  } catch (error) {
    spinner.fail(`Modern CSS build failed: ${error}`);
    process.exit(1);
  }
}
