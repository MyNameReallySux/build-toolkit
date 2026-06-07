import * as dotenv from "dotenv";
import { expand } from "dotenv-expand";
import type { EnvConfig, LoadEnvOptions } from "./types.js";

/**
 * Load one or more .env files, apply dotenv-expand interpolation, and return
 * the resolved key/value map.  Does **not** mutate `process.env`.
 *
 * This is the non-mutating counterpart to `readAndValidateEnvironment` — use
 * it when you want to inspect env values without side-effects.
 */
export function loadEnv(options: LoadEnvOptions = {}): EnvConfig {
  const files = [options.path ?? ".env", ...(options.overrideFiles ?? [])];

  const merged: EnvConfig = {};

  for (const file of files) {
    const result = dotenv.config({ path: file, processEnv: {} });
    if (result.error != null) continue;

    const expanded = expand({ parsed: result.parsed ?? {}, processEnv: {} });
    if (expanded.parsed != null) {
      Object.assign(merged, expanded.parsed);
    }
  }

  return merged;
}
