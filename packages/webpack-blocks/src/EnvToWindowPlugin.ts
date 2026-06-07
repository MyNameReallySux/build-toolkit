import * as path from 'node:path';
import { join } from 'node:path';
import * as fs from 'node:fs/promises';
import type * as Webpack from 'webpack';
import chalk from 'chalk';
import { loadEnv, serializeEnvToJsAssignment, type LoadEnvOptions } from '@build-toolkit/env';


/** Types */
export type EnvToWindowPluginOptions = {
  /** Absolute path to the project root. Falls back to compiler.options.context or cwd. */
  rootPath?: string;
  /** Path to the `.env.tpl` file that lists allowed keys. */
  tplPath?: string;
  /** Directory to write the generated JS file into. Defaults to `<root>/public`. */
  publicDir?: string;
  /** Output file name. Defaults to `'env-config.js'`. */
  outputFile?: string;
  /** Skip reading a `.env` file — only use process.env values. */
  skipDotEnvFile?: boolean;
  /** Build mode. Defaults to `process.env.NODE_ENV`. */
  mode?: 'development' | 'production';
};


/** Plugin factory */
export function EnvToWindowPlugin(
  options: EnvToWindowPluginOptions = {},
): Webpack.WebpackPluginInstance {
  const {
    rootPath,
    tplPath,
    publicDir,
    outputFile = 'env-config.js',
    skipDotEnvFile = false,
    mode = (process.env['NODE_ENV'] as 'development' | 'production' | undefined) ?? 'development',
  } = options;

  return {
    apply(compiler: Webpack.Compiler) {
      const effectiveRoot =
        rootPath ?? compiler.options.context ?? process.cwd();
      const effectivePublicDir =
        publicDir ?? path.resolve(effectiveRoot, 'public');
      const effectiveTplPath =
        tplPath ?? path.resolve(effectiveRoot, '.env.tpl');

      console.log(
        'i',
        chalk.dim(' '),
        chalk.magenta.bold('[EnvToWindowPlugin]'),
        chalk.white('Registered plugin — will write ') +
          chalk.bold.white(join(effectivePublicDir, outputFile)),
      );

      async function generateEnvFile(): Promise<void> {
        // Build the allowed-keys map from the template file.
        let tplKeys: Record<string, string> = {};
        try {
          const raw = await fs.readFile(effectiveTplPath, 'utf8');
          // Parse via loadEnv by writing to a temp string — or use the dotenv
          // parser directly since we only need the keys.
          tplKeys = parseDotenvKeys(raw);
        } catch {
          // Template missing: proceed without a key filter (all env vars allowed).
        }

        // Load .env file values if not skipped.
        let fileEnv: Record<string, string> = {};
        if (!skipDotEnvFile) {
          const envFilePath = resolveEnvFilePath(effectiveRoot, mode);
          if (envFilePath != null) {
            const loadOptions: LoadEnvOptions = { path: envFilePath };
            fileEnv = loadEnv(loadOptions);
          }
        }

        // Merge: process.env values take precedence, then file, then empty.
        const merged: Record<string, string> = {};
        const keys =
          Object.keys(tplKeys).length > 0
            ? Object.keys(tplKeys)
            : [...Object.keys(fileEnv), ...Object.keys(process.env)];

        for (const key of [...new Set(keys)]) {
          if (process.env[key] != null && process.env[key]!.length > 0) {
            merged[key] = process.env[key]!;
          } else if (fileEnv[key] != null && fileEnv[key]!.length > 0) {
            merged[key] = fileEnv[key]!;
          } else {
            merged[key] = '';
          }
        }

        const content = serializeEnvToJsAssignment(merged, '_env_');

        await fs.mkdir(effectivePublicDir, { recursive: true });
        const outputPath = path.join(effectivePublicDir, outputFile);
        await fs.writeFile(outputPath, content, 'utf-8');

        console.log(
          chalk.green('v'),
          chalk.dim(' '),
          chalk.magenta.bold('[EnvToWindowPlugin]'),
          chalk.white('Wrote ') +
            chalk.bold.white(outputPath) +
            chalk.white(` (${Object.keys(merged).length} vars)`),
        );
      }

      compiler.hooks.beforeRun.tapPromise('EnvToWindowPlugin', async () => {
        console.log(chalk.magenta.bold('[EnvToWindowPlugin]'), 'Generating env file...');
        await generateEnvFile();
      });

      compiler.hooks.watchRun.tapPromise('EnvToWindowPlugin', async () => {
        console.log(chalk.magenta.bold('[EnvToWindowPlugin]'), 'Regenerating env file...');
        await generateEnvFile();
      });

      compiler.hooks.thisCompilation.tap(
        'EnvToWindowPlugin',
        (compilation) => {
          compilation.hooks.processAssets.tapPromise(
            {
              name: 'EnvToWindowPlugin',
              stage:
                compiler.webpack.Compilation
                  .PROCESS_ASSETS_STAGE_ADDITIONAL,
            },
            async () => {
              try {
                await generateEnvFile();
                compilation.fileDependencies.add(
                  path.resolve(effectiveTplPath),
                );
              } catch (err: unknown) {
                compilation.errors.push(err as Webpack.WebpackError);
              }
            },
          );
        },
      );
    },
  };
}


/** Parse a .env file string into a key->value map (keys only need values for
 * Helpers
 *
 *  the tpl — we just need the keys). Uses a minimal inline parser to avoid
 *  importing dotenv at runtime here (loadEnv writes to process.env which we
 *  want to avoid for template scanning). */
function parseDotenvKeys(raw: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const eqIdx = trimmed.indexOf('=');
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (key.length > 0) {
      result[key] = val;
    }
  }
  return result;
}

/** Priority-ordered .env file name resolution (mirrors CRA / dotenv convention). */
function resolveEnvFilePath(
  root: string,
  mode: 'development' | 'production',
): string | undefined {
  const candidates = [
    path.resolve(root, `.env.${mode}.local`),
    path.resolve(root, `.env.${mode}`),
    path.resolve(root, '.env.local'),
    path.resolve(root, '.env'),
  ];

  // Synchronous existence check — this runs at build startup, not hot path.
  const syncFs = require('node:fs') as typeof import('node:fs');
  for (const candidate of candidates) {
    try {
      syncFs.accessSync(candidate);
      return candidate;
    } catch {
      // not found
    }
  }
  return undefined;
}
