#!/usr/bin/env node
/**
 * webpack-dev — development webpack-dev-server CLI.
 *
 * Usage:
 *   webpack-dev [--config <path>] [--required-file <path>...]
 *
 * --config         Path to webpack config file. Auto-discovers
 *                  webpack.config.{ts,js,mjs,cjs} from cwd if omitted.
 *                  TypeScript configs are loaded via `jiti` (v2+).
 * --required-file  Paths that must exist before the server starts. Can be
 *                  repeated.
 *
 * Drives the webpack-dev-server Node API directly (no webpack-cli) so
 * TypeScript configs work without ts-node/babel/swc register hooks.
 */
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import type webpackType from "webpack";
import type WebpackDevServerType from "webpack-dev-server";

const require = createRequire(import.meta.url);

/** Arg parsing */
const argv = process.argv.slice(2);

let configArg: string | undefined;
const requiredFiles: string[] = [];

for (let i = 0; i < argv.length; i++) {
  const arg = argv[i]!;
  if (arg === "--config" && argv[i + 1] != null) {
    configArg = argv[++i];
  } else if (arg === "--required-file" && argv[i + 1] != null) {
    requiredFiles.push(argv[++i] as string);
  } else {
    console.warn(`webpack-dev: ignoring unknown argument '${arg}'.`);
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
        "webpack-dev: TypeScript config detected but `jiti` is not installed. " +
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

/** Main */
process.env["NODE_ENV"] = process.env["NODE_ENV"] ?? "development";

const cwd = process.cwd();
const configPath = resolveConfig(cwd, configArg);

const webpackPath = resolveFrom("webpack");
if (webpackPath == null) {
  console.error(
    "webpack-dev: webpack is not installed. Add it as a peer dependency.",
  );
  process.exit(1);
}

const devServerPath = resolveFrom("webpack-dev-server");
if (devServerPath == null) {
  console.error(
    "webpack-dev: webpack-dev-server is not installed. " +
    "Add it as a dev dependency.",
  );
  process.exit(1);
}

const { default: webpack } = (await import(pathToFileURL(webpackPath).href)) as {
  default: typeof webpackType;
};
const { default: WebpackDevServer } = (await import(
  pathToFileURL(devServerPath).href,
)) as { default: typeof WebpackDevServerType };

const config = await loadConfig(configPath);
config.mode = config.mode ?? "development";

const compiler = webpack(config);
const devServerOptions = (config as {
  devServer?: WebpackDevServerType.Configuration;
}).devServer ?? {};
const server = new WebpackDevServer(devServerOptions, compiler);

const stop = async (): Promise<void> => {
  await server.stop();
  process.exit(0);
};
process.on("SIGINT", () => void stop());
process.on("SIGTERM", () => void stop());

await server.start();
