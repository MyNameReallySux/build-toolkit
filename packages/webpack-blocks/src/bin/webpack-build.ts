#!/usr/bin/env node
/**
 * webpack-build — production webpack build CLI.
 *
 * Usage:
 *   webpack-build [--config <path>] [--pkg <path>] [--low-mem] [--fast] [--esbuild] [--source-maps]
 *
 * --config  Path to webpack config file. If omitted, auto-discovers
 *           webpack.config.{ts,js,mjs,cjs} from cwd. TypeScript configs are
 *           executed via `jiti` if available; otherwise the file must be
 *           pre-compiled to JS.
 * --pkg     Path to package.json. Defaults to <cwd>/package.json. Used for
 *           the build-complete log line.
 */
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);

/** Arg parsing */
const argv = process.argv.slice(2);
const passthrough: string[] = [];

let configArg: string | undefined;
let pkgArg: string | undefined;

for (let i = 0; i < argv.length; i++) {
  const arg = argv[i]!;
  if (arg === "--config" && argv[i + 1] != null) {
    configArg = argv[++i];
  } else if (arg === "--pkg" && argv[i + 1] != null) {
    pkgArg = argv[++i];
  } else {
    passthrough.push(arg);
  }
}

/** Config discovery */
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
      console.error(`webpack-build: config not found at '${abs}'.`);
      process.exit(1);
    }
    return abs;
  }

  for (const candidate of CONFIG_CANDIDATES) {
    const abs = join(cwd, candidate);
    if (existsSync(abs)) return abs;
  }

  console.error(
    `webpack-build: no webpack config found in '${cwd}'. ` +
    `Tried: ${CONFIG_CANDIDATES.join(", ")}. ` +
    `Pass --config <path> to specify one explicitly.`,
  );
  process.exit(1);
}

/** Package.json name/version for the completion banner */
function readPkg(pkgPath: string): { name?: string; version?: string } {
  try {
    return JSON.parse(readFileSync(pkgPath, "utf8")) as {
      name?: string;
      version?: string;
    };
  } catch {
    return {};
  }
}

/** Main */
const cwd = process.cwd();
const configPath = resolveConfig(cwd, configArg);
const pkgPath = pkgArg ?? join(cwd, "package.json");
const pkg = readPkg(pkgPath);

const isTs = configPath.endsWith(".ts");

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
  console.error("webpack-build: webpack is not installed.");
  process.exit(1);
}

const nodeArgs: string[] = [];

// If the config is TypeScript, try to use jiti (v2+) as a loader.
if (isTs) {
  const jitiLoader = resolveFrom("jiti/register");
  if (jitiLoader != null) {
    // --import requires a URL, not a raw path (breaks on Windows otherwise).
    nodeArgs.push("--import", pathToFileURL(jitiLoader).href);
  } else {
    console.warn(
      "webpack-build: TypeScript config detected but `jiti` is not installed. " +
      "Either install jiti (v2+) or pre-compile your config to JS.",
    );
  }
}

const env: NodeJS.ProcessEnv = {
  ...process.env,
  NODE_ENV: process.env["NODE_ENV"] ?? "production",
};

if (pkg.name != null || pkg.version != null) {
  console.log(
    `Building ${pkg.name ?? "(unknown)"}@${pkg.version ?? "(unknown)"}...`,
  );
}

const result = spawnSync(
  process.execPath,
  [
    ...nodeArgs,
    webpackBin,
    "--mode",
    "production",
    "--config",
    configPath,
    ...passthrough,
  ],
  { stdio: "inherit", env },
);

process.exit(result.status ?? 1);
