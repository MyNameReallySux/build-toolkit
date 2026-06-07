import * as path from "node:path";

import type { Dictionary, Options, GetClientEnvironmentOptions, ReadAndValidateEnvironmentOptions } from "./types.js";
import { filterBoolean, filterNodePath, readDotenvFiles, getPublicUrl } from "./functions.js";

/** All options for `getClientEnvironment` except `allowedEnvPatterns`, which is required. */
type OptionalGetClientEnvOptions = Partial<Omit<GetClientEnvironmentOptions, "allowedEnvPatterns">>;

/** Callers must supply `allowedEnvPatterns`; all other fields are optional. */
type GetClientEnvironmentArgs = Pick<GetClientEnvironmentOptions, "allowedEnvPatterns"> & OptionalGetClientEnvOptions;

const defaultGetClientEnvOptions: Required<OptionalGetClientEnvOptions> = {
  publicUrl: "/",
  allowedEnvKeys: [],
};

const defaultReadAndValidateOptions: ReadAndValidateEnvironmentOptions = {
  dotenvPath: path.resolve(process.cwd(), ".env"),
  dotenvFiles: [],
};

/**
 * Load .env files for the current `NODE_ENV` and sanitise `NODE_PATH`.
 * Mutates `process.env` (intentional — subsequent `getClientEnvironment`
 * calls will see the loaded values).
 */
export function readAndValidateEnvironment(
  partialOptions: Options<ReadAndValidateEnvironmentOptions> = {},
): void {
  const options = { ...defaultReadAndValidateOptions, ...partialOptions };
  const NODE_ENV = process.env["NODE_ENV"];

  if (NODE_ENV == null) {
    throw new Error(
      "The NODE_ENV environment variable is required but was not specified.",
    );
  }

  const dotenvFiles = filterBoolean([
    ...options.dotenvFiles.map((d) => d.replace(".env", options.dotenvPath)),
    `${options.dotenvPath}.${NODE_ENV}.local`,
    `${options.dotenvPath}.${NODE_ENV}`,
    NODE_ENV !== "test" && `${options.dotenvPath}.local`,
    options.dotenvPath,
  ]);

  readDotenvFiles(dotenvFiles);
  filterNodePath();
}

// ─── getClientEnvironment ─────────────────────────────────────────────────────

function buildEnvFilter(
  patterns: RegExp[],
  allowedEnvKeys: string[],
): (key: string) => boolean {
  return (key: string) =>
    patterns.some((p) => p.test(key)) || allowedEnvKeys.includes(key);
}

function getRawEnvironment(
  options: GetClientEnvironmentOptions,
): Dictionary<string | undefined> {
  const filterKey = buildEnvFilter(
    [...options.allowedEnvPatterns],
    options.allowedEnvKeys,
  );

  const raw = Object.entries(process.env).reduce<Dictionary<string | undefined>>(
    (acc, [key, value]) => {
      if (filterKey(key)) acc[key] = value;
      return acc;
    },
    {
      NODE_ENV: process.env["NODE_ENV"] ?? "development",
      PUBLIC_URL: getPublicUrl(),
    },
  );

  return raw;
}

function convertToStringified(
  raw: Dictionary<string | undefined>,
): { "process.env": Dictionary<string> } {
  const stringified = Object.entries(raw).reduce<Dictionary<string>>(
    (acc, [key, value]) => {
      acc[key] = JSON.stringify(value);
      return acc;
    },
    {
      NODE_ENV: JSON.stringify(process.env["NODE_ENV"] ?? "development"),
      PUBLIC_URL: JSON.stringify(getPublicUrl()),
    },
  );

  return { "process.env": stringified };
}

export type ClientEnvironment = {
  raw: Dictionary<string | undefined>;
  stringified: { "process.env": Dictionary<string> };
  isProduction: boolean;
  isDevelopment: boolean;
};

/**
 * Filter `process.env` to keys matching `allowedEnvPatterns` or
 * `allowedEnvKeys` and return both raw and JSON-stringified forms.
 *
 * `allowedEnvPatterns` is **required** — the old implicit `REACT_APP_`
 * default has been removed.  Callers must supply the patterns their project
 * uses, e.g. `[/^MY_APP_/]`.
 *
 * Migration: code that relied on the implicit `REACT_APP_` filter must now
 * pass `allowedEnvPatterns: [/^REACT_APP_/]` explicitly.
 */
export function getClientEnvironment(
  options: GetClientEnvironmentArgs,
): ClientEnvironment {
  const merged: GetClientEnvironmentOptions = {
    ...defaultGetClientEnvOptions,
    ...options,
    allowedEnvKeys: options.allowedEnvKeys ?? [],
  };
  const raw = getRawEnvironment(merged);
  const stringified = convertToStringified(raw);

  return {
    raw,
    stringified,
    isProduction: process.env["NODE_ENV"] === "production",
    isDevelopment: process.env["NODE_ENV"] === "development",
  };
}

export default getClientEnvironment;
