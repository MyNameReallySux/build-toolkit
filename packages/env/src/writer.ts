import * as fs from "node:fs/promises";
import * as path from "node:path";
import chalk from "chalk";

import type { Dictionary } from "./types.js";

// ─── Shared env-writer ────────────────────────────────────────────────────────

// U+2028 (LINE SEPARATOR) and U+2029 (PARAGRAPH SEPARATOR) are valid in JSON
// string values but cause syntax errors when the JS is embedded in an inline
// <script> block.  We strip them by building the RegExp from code-point
// escapes so that source-file encoding issues can't silently turn them into
// "match nothing" patterns.
const LINE_SEPARATOR_RE = new RegExp(
  `[${String.fromCodePoint(0x2028)}${String.fromCodePoint(0x2029)}]`,
  "g",
);

/**
 * Serialise an env map to a JS snippet that assigns to `window.<globalName>`.
 *
 * Escaping strategy (safe for inline `<script>` use):
 *  - `<`  -> JS unicode escape for U+003C  (prevents `</script>` injection)
 *  - `>`  -> JS unicode escape for U+003E
 *  - U+2028 / U+2029 line-terminators are stripped
 */
export function serializeEnvToJsAssignment(
  contents: Dictionary<string>,
  globalName = "_env_",
): string {
  const safeJson = JSON.stringify(contents, null, 2)
    .replaceAll(/</g, "\\u003c")
    .replaceAll(/>/g, "\\u003e")
    .replaceAll(LINE_SEPARATOR_RE, "");

  return `window.${globalName} = ${safeJson};`;
}

export type WriteEnvConfigOptions = {
  /** Output file name. Defaults to `env-config.js`. */
  outputFile?: string;
  /** Directory to write into. Defaults to `<cwd>/public`. */
  outDir?: string;
  /** Global variable name. Defaults to `_env_`. */
  globalName?: string;
};

/**
 * Write the serialised env config to `<outDir>/<outputFile>`.
 * Creates `outDir` if it does not exist.
 *
 * Returns the written path and the file contents.
 */
export async function writeEnvConfigJsToPublicDir(
  envVars: Dictionary<string>,
  options: WriteEnvConfigOptions = {},
): Promise<{ outputPath: string; contents: string }> {
  const {
    outputFile = "env-config.js",
    outDir = path.join(process.cwd(), "public"),
    globalName = "_env_",
  } = options;

  const contents = serializeEnvToJsAssignment(envVars, globalName);

  const outputPath = path.join(outDir, outputFile);
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(outputPath, contents, { encoding: "utf-8" });

  console.log(
    chalk.green("v"),
    chalk.magenta.bold("[env-config]"),
    chalk.white("Wrote") +
    " " +
    chalk.bold.white(outputPath) +
    " " +
    chalk.white("with") +
    " " +
    chalk.bold.white(String(Object.keys(envVars).length)) +
    " " +
    chalk.white("variables."),
  );

  return { outputPath, contents };
}
