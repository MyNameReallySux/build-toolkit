#!/usr/bin/env node
/**
 * webpack-dev — development webpack-dev-server CLI.
 *
 * Usage:
 *   webpack-dev [--config <path>] [--required-file <path>...] [passthrough args]
 *
 * --config         Path to webpack config file. Auto-discovers
 *                  webpack.config.{ts,js,mjs,cjs} from cwd if omitted.
 *                  TypeScript configs use `jiti` if available.
 * --required-file  Paths that must exist before the server starts. Can be
 *                  repeated. Equivalent to the old REQUIRED_FILES list.
 */
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);

/** Arg parsing */
const argv = process.argv.slice(2);
const passthrough: string[] = [];

let configArg: string | undefined;
const requiredFiles: string[] = [];

for (let i = 0; i < argv.length; i++) {
  const arg = argv[i]!;
  if (arg === "--config" && argv[i + 1] != null) {
    configArg = argv[++i];
  } else if (arg === "--required-file" && argv[i + 1] != null) {
    requiredFiles.push(argv[++i] as string);
  } else {
    passthrough.push(arg);
  }
}

// Required-file check
for (const filePath of requiredFiles) {
  if (!existsSync(filePath)) {
    console.error(
      `webpack-dev: required file '${filePath}' does not exist. Aborting.`,
    );
    process.exit(1);
  }
}

/** Config discovery (same logic as webpack-build) */
const CONFIG_CANDIDATES = [
  "webpack.config.ts",
  "webpack.config.js",
  "webpack.config.mjs",
  "webpack.config.cjs",
];

function resolveConfig(cwd: string, explicit?: string): string {
  if (explicit != null) {
    const abs = resolve(explicit);
    if (!existsSync(abs)) {
      console.error(`webpack-dev: config not found at '${abs}'.`);
      process.exit(1);
    }
    return abs;
  }

  for (const candidate of CONFIG_CANDIDATES) {
    const abs = join(cwd, candidate);
    if (existsSync(abs)) return abs;
  }

  console.error(
    `webpack-dev: no webpack config found in '${cwd}'. ` +
    `Tried: ${CONFIG_CANDIDATES.join(", ")}. ` +
    `Pass --config <path> to specify one explicitly.`,
  );
  process.exit(1);
}

/** Main */
const cwd = process.cwd();
const configPath = resolveConfig(cwd, configArg);

/** Resolve a module from the consumer project first, then from this package. */
function resolveFrom(specifier: string): string | undefined {
  try {
    return require.resolve(specifier, { paths: [cwd] });
  } catch {
    try {
      return require.resolve(specifier);
    } catch {
      return undefined;
    }
  }
}

const webpackBin = resolveFrom("webpack/bin/webpack.js");
if (webpackBin == null) {
  console.error(
    "webpack-dev: webpack is not installed. Add it as a peer dependency.",
  );
  process.exit(1);
}

const isTs = configPath.endsWith(".ts");
const nodeArgs: string[] = [];

if (isTs) {
  const jitiLoader = resolveFrom("jiti/register");
  if (jitiLoader != null) {
    // --import requires a URL, not a raw path (breaks on Windows otherwise).
    nodeArgs.push("--import", pathToFileURL(jitiLoader).href);
  } else {
    console.warn(
      "webpack-dev: TypeScript config detected but `jiti` is not installed. " +
      "Either install jiti (v2+) or pre-compile your config to JS.",
    );
  }
}

const env: NodeJS.ProcessEnv = {
  ...process.env,
  NODE_ENV: process.env["NODE_ENV"] ?? "development",
};

const result = spawnSync(
  process.execPath,
  [
    ...nodeArgs,
    webpackBin,
    "serve",
    "--mode",
    "development",
    "--config",
    configPath,
    ...passthrough,
  ],
  { stdio: "inherit", env },
);

process.exit(result.status ?? 1);
