#!/usr/bin/env node
/**
 * gen-env-config CLI
 *
 * Usage:
 *   gen-env-config [--silent] [--skip-file]
 *
 * Options:
 *   --silent      Suppress all output
 *   --skip-file   Don't look for a .env file; read values from process.env only
 *
 * The template file is expected at <cwd>/.env.tpl and output goes to
 * <cwd>/public/env-config.js (same contract as the original setupEnv.ts).
 */

import { createEnvConfigJsFile } from "../cli.js";

const args = process.argv.slice(2);

const silent = args.includes("--silent");
const skipFile = args.includes("--skip-file");

await createEnvConfigJsFile({
  silent,
  skipDotEnvFile: skipFile,
});
