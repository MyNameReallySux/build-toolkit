/**
 * Async dotenv helpers originally housed in webpack-blocks.env.ts.
 * These belong here (pure Node / dotenv utilities, no webpack coupling).
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";
import * as dotenv from "dotenv";
import chalk from "chalk";

import { getClientEnvironment } from "./env.js";
import type { ClientEnvironment } from "./env.js";

export type NodeEnv = "production" | "development";

// ─── Internal helpers ─────────────────────────────────────────────────────────

interface Logger {
  log: (...args: unknown[]) => void;
}

function truncate(value: string, max = 50): string {
  return value.length > max ? `${value.substring(0, max - 3)}...` : value;
}

async function readFilesFromDirectory(root: string): Promise<string[]> {
  try {
    return await fs.readdir(root);
  } catch (err) {
    throw new Error(`Failed to read directory ${root}: ${String(err)}`, {
      cause: err,
    });
  }
}

async function findDotEnvPriorityFileName(
  root: string,
  environment: NodeEnv,
): Promise<string> {
  const priorityOrder = [
    `.env.${environment}.local`,
    `.env.${environment}`,
    `.env.local`,
    `.env`,
  ];

  const fileNames = await readFilesFromDirectory(root);
  const found = priorityOrder.find((name) => fileNames.includes(name));
  if (found == null) {
    throw new Error(
      `A '.env' file could not be found. Expected one of: ${priorityOrder.join(", ")}`,
    );
  }

  return path.resolve(root, found);
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Find the highest-priority .env file for the given environment.
 * Returns absolute and relative paths.
 */
export async function findDotEnvFile(
  root: string,
  environment: NodeEnv,
): Promise<{ absolute: string; relative: string }> {
  try {
    const absolute = await findDotEnvPriorityFileName(root, environment);
    const relative = path.relative(root, absolute);
    return { absolute, relative };
  } catch (err) {
    throw new Error(`Failed to find .env file in ${root}: ${String(err)}`, {
      cause: err,
    });
  }
}

/**
 * Read and parse a .env file.  Optionally logs each key/value and filters
 * empty-string values.
 */
export async function readDotEnvFile(
  filePath: string,
  options: Partial<{
    logger: Logger;
    shouldFilterEmpties: boolean;
  }> = {},
): Promise<Record<string, string>> {
  const { logger, shouldFilterEmpties = false } = options;

  const contents = await fs.readFile(filePath, "utf8");
  const parsed = dotenv.parse(contents) as Record<string, string>;

  if (logger != null) {
    for (const [key, value] of Object.entries(parsed)) {
      logger.log(
        chalk.bgCyan.black("READ"),
        ":",
        chalk.yellow(`${`${truncate(key, 75)}:`.padEnd(75)}\t`),
        truncate(chalk.whiteBright(value)),
      );
    }
  }

  if (shouldFilterEmpties) {
    return filterOutEmptyStrings(parsed, logger != null ? { logger } : {});
  }

  return parsed;
}

/** Remove keys whose values are empty strings or quoted-empty (`''`, `""`) */
export function filterOutEmptyStrings(
  obj: Record<string, string>,
  options: Partial<{ logger: Logger }> = {},
): Record<string, string> {
  const { logger } = options;
  return Object.fromEntries(
    Object.entries(obj).reduce<[string, string][]>((list, [key, value]) => {
      if (
        !value ||
        value.trim().length === 0 ||
        value.trim() === `''` ||
        value.trim() === `""`
      ) {
        logger?.log(
          `${chalk.italic("Removed empty string ")}${chalk.bold(key)}${chalk.italic(" from env")}.`,
        );
        return list;
      }
      list.push([key, value]);
      return list;
    }, []),
  );
}

// ─── Private helpers for extractEnvironmentVariables ─────────────────────────

function checkClientEnvHasValue<Key extends string>(
  key: Key,
  client: ClientEnvironment,
): client is ClientEnvironment & { raw: { [k in Key]: string } } {
  return (
    key in client.raw &&
    typeof client.raw[key] === "string" &&
    (client.raw[key]?.length ?? 0) > 0
  );
}

function checkEnvVarsHasKey<Key extends string>(
  key: Key,
  envVars?: Record<string, string | undefined>,
): envVars is Record<string, string> & { [k in Key]: string } {
  return (
    envVars !== undefined &&
    key in envVars &&
    typeof envVars[key] === "string" &&
    (envVars[key]?.length ?? 0) > 0
  );
}

function collectFromClientEnv(
  out: Record<string, string>,
  key: string,
  value: string,
  logger?: Logger,
): void {
  out[key] = value;
  const label = `${truncate(key, 75)}:`.padEnd(75);
  logger?.log(
    `${chalk.bgMagenta.black.bold("FROM ENV")}:`.padEnd(12),
    chalk.whiteBright(`${label}\t`),
    truncate(chalk.whiteBright(value)),
  );
}

function collectFromEnvVars(
  out: Record<string, string>,
  key: string,
  value: string,
  logger?: Logger,
): void {
  out[key] = value;
  const truncatedLabel = `${truncate(key, 75)}:`.padEnd(75);
  const label = `${key}:`.padEnd(75);

  if (!value.length || value === `''` || value === `""`) {
    logger?.log(
      `${chalk.bgYellow.black.bold("NOT SET")}:`.padEnd(12),
      chalk.whiteBright(`${label}\t`),
      chalk.italic(
        `value was an empty string or useless quotes. ${String(value)}`,
      ),
    );
    return;
  }

  logger?.log(
    `${chalk.bgCyan.black.bold("FROM FILE")}:`.padEnd(12),
    chalk.whiteBright(`${truncatedLabel}\t`),
    truncate(chalk.whiteBright(value)),
  );
}

function collectUndefined(
  out: Record<string, string>,
  key: string,
  logger?: Logger,
): void {
  // Emit key with '' so every tpl-declared key appears in the output even if
  // not configured in the current environment.
  out[key] = "";
  logger?.log(
    `${chalk.bgYellow.black.bold("NOT SET")}:`.padEnd(12),
    chalk.whiteBright(`${key.padEnd(75)}\t`),
    chalk.italic("value was not set..."),
  );
}

function logSkipped(
  parsedEnvVars: Record<string, string>,
  options: Partial<{
    envVars: Record<string, string | undefined>;
    logger: Logger;
  }> = {},
): void {
  const { logger, envVars } = options;
  if (envVars == null) return;
  for (const key of Object.keys(envVars)) {
    if (!(key in parsedEnvVars)) {
      logger?.log(
        `${chalk.bgRed.black.bold("SKIPPED")}:`.padEnd(12),
        chalk.whiteBright(`${`${key}`.padEnd(75)}\t`),
        chalk.italic("not in env.tpl file..."),
      );
    }
  }
}

/**
 * Build the output env map from a template key-set (`allowedKeysMap`).
 *
 * Resolution order per key:
 *  1. Currently-loaded `process.env` (via `getClientEnvironment`)
 *  2. Values supplied in `envVars` (e.g. parsed from a .env file)
 *  3. Empty string (key is emitted so runtime env-var injection has a slot)
 */
export async function extractEnvironmentVariables(
  allowedKeysMap: Record<string, string>,
  options: Partial<{
    envVars: Record<string, string | undefined>;
    logger: Logger;
    allowedEnvPatterns: RegExp[];
  }> = {},
): Promise<Record<string, string>> {
  const { envVars, logger, allowedEnvPatterns = [] } = options;

  const client = getClientEnvironment({ allowedEnvPatterns, allowedEnvKeys: [] });
  const out: Record<string, string> = {};

  for (const key of Object.keys(allowedKeysMap)) {
    if (checkClientEnvHasValue(key, client)) {
      collectFromClientEnv(out, key, client.raw[key] as string, logger);
      continue;
    }

    if (checkEnvVarsHasKey(key, envVars)) {
      collectFromEnvVars(out, key, envVars[key]?.trim() ?? "", logger);
      continue;
    }

    collectUndefined(out, key, logger);
  }

  logSkipped(out, {
    ...(logger != null ? { logger } : {}),
    ...(envVars != null ? { envVars } : {}),
  });

  return out;
}
