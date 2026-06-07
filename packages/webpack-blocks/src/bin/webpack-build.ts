#!/usr/bin/env node
/**
 * webpack-build — production webpack build CLI.
 *
 * Usage:
 *   webpack-build [--config <path>] [--pkg <path>]
 *
 * --config  Path to webpack config file. If omitted, auto-discovers
 *           webpack.config.{ts,js,mjs,cjs} from cwd. TypeScript configs are
 *           loaded via `jiti` (v2+), which must be installed in the project.
 * --pkg     Path to package.json. Defaults to <cwd>/package.json. Used for
 *           the build-complete log line.
 *
 * Drives the webpack Node API directly (no webpack-cli) so TypeScript
 * configs work without ts-node/babel/swc register hooks.
 */
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import type webpackType from "webpack";

const require = createRequire(import.meta.url);

/** Arg parsing */
const argv = process.argv.slice(2);

let configArg: string | undefined;
let pkgArg: string | undefined;

for (let i = 0; i < argv.length; i++) {
  const arg = argv[i]!;
  if (arg === "--config" && argv[i + 1] != null) {
    configArg = argv[++i];
  } else if (arg === "--pkg" && argv[i + 1] != null) {
    pkgArg = argv[++i];
  } else {
    console.warn(`webpack-build: ignoring unknown argument '${arg}'.`);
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

/** Resolve a module from the consumer project first, then from this package. */
function resolveFrom(specifier: string): string | undefined {
  try {
    return require.resolve(specifier, { paths: [process.cwd()] });
  } catch {
    try {
      return require.resolve(specifier);
    } catch {
      return undefined;
    }
  }
}

/** Load the webpack config — TS via jiti, JS via dynamic import. */
async function loadConfig(configPath: string): Promise<webpackType.Configuration> {
  if (/\.[cm]?ts$/i.test(configPath)) {
    const jitiPath = resolveFrom("jiti");
    if (jitiPath == null) {
      console.error(
        "webpack-build: TypeScript config detected but `jiti` is not installed. " +
        "Install jiti (v2+) or pre-compile your config to JS.",
      );
      process.exit(1);
    }
    const { createJiti } = (await import(pathToFileURL(jitiPath).href)) as {
      createJiti: (id: string) => { import: (id: string, opts: { default: true }) => Promise<unknown> };
    };
    const jiti = createJiti(pathToFileURL(join(process.cwd(), "_jiti_.js")).href);
    return (await jiti.import(configPath, { default: true })) as webpackType.Configuration;
  }

  const mod = (await import(pathToFileURL(configPath).href)) as {
    default?: webpackType.Configuration;
  };
  return (mod.default ?? mod) as webpackType.Configuration;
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
process.env["NODE_ENV"] = process.env["NODE_ENV"] ?? "production";

const cwd = process.cwd();
const configPath = resolveConfig(cwd, configArg);
const pkgPath = pkgArg ?? join(cwd, "package.json");
const pkg = readPkg(pkgPath);

const webpackPath = resolveFrom("webpack");
if (webpackPath == null) {
  console.error("webpack-build: webpack is not installed.");
  process.exit(1);
}

const { default: webpack } = (await import(pathToFileURL(webpackPath).href)) as {
  default: typeof webpackType;
};

const config = await loadConfig(configPath);
config.mode = config.mode ?? "production";

if (pkg.name != null || pkg.version != null) {
  console.log(
    `Building ${pkg.name ?? "(unknown)"}@${pkg.version ?? "(unknown)"}...`,
  );
}

const compiler = webpack(config);

compiler.run((err, stats) => {
  compiler.close((closeErr) => {
    if (closeErr != null) console.error(closeErr);
  });

  if (err != null) {
    console.error(err.stack ?? err.message);
    process.exitCode = 1;
    return;
  }

  if (stats != null) {
    console.log(
      stats.toString(config.stats ?? { colors: true, preset: "errors-warnings" }),
    );
    if (stats.hasErrors()) {
      process.exitCode = 1;
      return;
    }
  }

  console.log(`Built ${pkg.name ?? "(unknown)"} successfully.`);
});
