import { watch } from 'chokidar';
import { buildCommand } from './build';
import chalk from 'chalk';
import path from 'path';

interface WatchOptions {
  input: string;
  output: string;
  format: 'css' | 'scss' | 'less';
  minify: boolean;
  sourceMaps: boolean;
  prefix: string;
  debounce: number;
}

export async function watchCommand(options: WatchOptions) {
  console.log(chalk.blue('🔍 Starting theme watcher...'));
  console.log(chalk.gray(`Watching: ${options.input}`));
  console.log(chalk.gray(`Output: ${options.output}`));
  console.log('');

  let buildTimeout: NodeJS.Timeout | null = null;
  let isBuilding = false;

  const debouncedBuild = () => {
    if (buildTimeout) {
      clearTimeout(buildTimeout);
    }

    buildTimeout = setTimeout(async () => {
      if (isBuilding) return;

      isBuilding = true;
      const startTime = Date.now();

      try {
        console.log(chalk.yellow('🔄 Changes detected, rebuilding themes...'));

        await buildCommand({
          input: options.input,
          output: options.output,
          format: options.format,
          minify: options.minify,
          sourceMaps: options.sourceMaps,
          prefix: options.prefix,
          watch: false,
          strict: false
        });

        const duration = Date.now() - startTime;
        console.log(chalk.green(`✅ Rebuild completed in ${duration}ms`));
        console.log('');
      } catch (error) {
        console.error(chalk.red('❌ Build failed:'), error);
        console.log('');
      } finally {
        isBuilding = false;
      }
    }, options.debounce);
  };

  // Initial build
  try {
    console.log(chalk.yellow('🚀 Initial build...'));
    await buildCommand({
      input: options.input,
      output: options.output,
      format: options.format,
      minify: options.minify,
      sourceMaps: options.sourceMaps,
      prefix: options.prefix,
      watch: false,
      strict: false
    });
    console.log(chalk.green('✅ Initial build completed'));
    console.log('');
  } catch (error) {
    console.error(chalk.red('❌ Initial build failed:'), error);
    process.exit(1);
  }

  // Set up file watcher
  const watcher = watch(path.join(options.input, '**/*.json'), {
    ignored: /node_modules/,
    persistent: true,
    ignoreInitial: true
  });

  watcher
    .on('add', (filePath) => {
      console.log(chalk.cyan(`📄 Added: ${path.relative(process.cwd(), filePath)}`));
      debouncedBuild();
    })
    .on('change', (filePath) => {
      console.log(chalk.cyan(`📝 Changed: ${path.relative(process.cwd(), filePath)}`));
      debouncedBuild();
    })
    .on('unlink', (filePath) => {
      console.log(chalk.cyan(`🗑️  Removed: ${path.relative(process.cwd(), filePath)}`));
      debouncedBuild();
    })
    .on('error', (error) => {
      console.error(chalk.red('👀 Watcher error:'), error);
    });

  console.log(chalk.green('👀 Watching for changes... (Press Ctrl+C to stop)'));

  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n');
    console.log(chalk.yellow('🛑 Stopping watcher...'));
    watcher.close().then(() => {
      console.log(chalk.green('✅ Watcher stopped'));
      process.exit(0);
    });
  });

  // Keep the process alive
  return new Promise(() => {});
}
