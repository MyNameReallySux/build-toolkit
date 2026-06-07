/**
 * CLI orchestrator for generating env-config.js files.
 * Originally `createEnvConfigJsFile` in webpack-blocks.env.ts / scripts/setupEnv.ts.
 */

import * as path from "node:path";
import chalk from "chalk";

import { findDotEnvFile, readDotEnvFile, extractEnvironmentVariables } from "./dot-env.js";
import { writeEnvConfigJsToPublicDir } from "./writer.js";
import type { NodeEnv } from "./dot-env.js";

export interface CreateEnvConfigJsFileOptions {
  /** Suppress all console output. */
  silent?: boolean;
  /**
   * Skip locating a .env file on disk — read variables from `process.env`
   * only.
   */
  skipDotEnvFile?: boolean;
  /** Project root directory. Defaults to `process.cwd()`. */
  root?: string;
  /** Path to the .env.tpl template file. */
  tplPath?: string;
  /** Output directory. Defaults to `<root>/public`. */
  outDir?: string;
  /** Output file name. Defaults to `env-config.js`. */
  outputFile?: string;
  /** NODE_ENV override. Defaults to `process.env.NODE_ENV`. */
  nodeEnv?: NodeEnv;
  /**
   * Patterns used to filter keys from `process.env` when populating values
   * from the running environment.  No patterns are included by default.
   *
   * Migration: callers that relied on the implicit `REACT_APP_` filter must
   * pass `[/^REACT_APP_/]` explicitly.
   */
  allowedEnvPatterns?: RegExp[];
}

interface Logger {
  log: (...args: unknown[]) => void;
}

function wait(ms = 1000): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function createEnvConfigJsFile(
  options: CreateEnvConfigJsFileOptions = {},
): Promise<void> {
  const {
    silent = false,
    skipDotEnvFile = false,
    root = process.cwd(),
    tplPath,
    outDir,
    outputFile = "env-config.js",
    nodeEnv = (process.env["NODE_ENV"] ?? "development") as NodeEnv,
    allowedEnvPatterns = [],
  } = options;

  const WAIT_TIME = 1000;

  const logger: Logger = {
    log: (...msgs) => {
      if (!silent) console.log(...msgs);
    },
  };
  const pause = async (ms?: number): Promise<void> => {
    if (!silent) await wait(ms);
  };

  const effectiveTplPath = tplPath ?? path.resolve(root, ".env.tpl");
  const effectiveOutDir = outDir ?? path.resolve(root, "public");

  logger.log("Setting up environment for client...");
  await pause(WAIT_TIME);

  if (skipDotEnvFile) {
    logger.log(`'--skip-file' flag is set. Will not check for '.env' files.\n`);
  }

  try {
    const tplContents = await readDotEnvFile(effectiveTplPath);

    let contents: Record<string, string>;

    if (skipDotEnvFile) {
      logger.log("Reading variables from environment...\n");
      await pause(WAIT_TIME);
      contents = await extractEnvironmentVariables(tplContents, {
        logger,
        allowedEnvPatterns,
      });
    } else {
      try {
        logger.log(
          `Looking for valid '${chalk.white.bold(".env")}' file...\n`,
        );
        await pause(WAIT_TIME);
        const dotEnvFile = await findDotEnvFile(root, nodeEnv);
        logger.log(
          `Found '${chalk.white.bold(dotEnvFile.relative)}'.\nReading contents...\n`,
        );
        await pause(WAIT_TIME);
        const rawContents = await readDotEnvFile(dotEnvFile.absolute, {
          shouldFilterEmpties: true,
        });
        logger.log("");
        contents = await extractEnvironmentVariables(tplContents, {
          envVars: rawContents,
          logger,
          allowedEnvPatterns,
        });
      } catch (e) {
        if (e instanceof Error) {
          console.error(chalk.red(e.message));
        }
        logger.log(chalk.white.bold("Reading variables from environment...\n"));
        await pause(WAIT_TIME);
        contents = await extractEnvironmentVariables(tplContents, {
          logger,
          allowedEnvPatterns,
        });
      }
    }

    logger.log("");

    await writeEnvConfigJsToPublicDir(contents, {
      outputFile,
      outDir: effectiveOutDir,
    });
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}
