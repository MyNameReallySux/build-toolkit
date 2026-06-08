import * as path from "node:path";
import * as fs from "node:fs";
import * as makeChildProcess from "node:child_process";

import * as loaderUtils from "loader-utils";
import type * as Webpack from "webpack";

/** Git helper */
export function git(command: string): string {
  return makeChildProcess.execSync(`git ${command}`, { encoding: "utf8" }).trim();
}

/**
 * Symlinked node_modules helper
 *
 * Resolve the `node_modules` directory inside a symlinked package so that
 * loaders can find transitive deps when using pnpm / Yarn PnP.
 */
export function getPathToSymlinkedNodeModules(
  nodeModulesPath: string,
  symlinkedPackage: string,
): string {
  return path.resolve(
    fs.realpathSync(path.resolve(nodeModulesPath, symlinkedPackage)),
    "node_modules",
  );
}

/** CSS Modules class-name generator */
export function getCSSModuleLocalIdent(
  context: Webpack.LoaderContext<{}>,
  _localIdentName: string,
  localName: string,
  _options: {},
): string {
  // Normalize separators up-front so every derived value (the file name and
  // the hash input) is identical on Windows and POSIX — `loader-utils`'
  // `interpolateName`/`[name]` parses paths with the *host* platform's rules,
  // which would otherwise make the output non-deterministic across machines.
  const relativePath = path
    .relative(context.rootContext, context.resourcePath)
    .replaceAll("\\", "/");
  const fileBaseName = relativePath.split("/").pop() ?? relativePath;

  // Hash every CSS-module flavor (.module.css / .module.scss / .module.sass),
  // not just SCSS — otherwise plain CSS modules get unscoped class names.
  if (/\.module\.(css|s[ac]ss)$/.test(fileBaseName)) {
    // Strip the `.module.<ext>` tail to get the bare component name.
    const name = fileBaseName.replace(/\.module\.(css|s[ac]ss)$/, "");
    const hash = loaderUtils.getHashDigest(
      `${relativePath}${localName}` as unknown as Buffer,
      "md5",
      "base64",
      5,
    );

    // Sanitize to a valid CSS identifier (no dots).
    return `${name}_${localName}__${hash}`.replace(/\./g, "_");
  }

  return localName;
}

/** Build pre-flight checks */
export type AssertBuildRequirementOptions = {
  requiredFiles?: string[];
};

/**
 * Verify that every path in `requiredFiles` exists; exit with code 1 if any
 * is missing.
 */
export function assertBuildRequirements(
  options: AssertBuildRequirementOptions = {},
): void {
  const { requiredFiles = [] } = options;

  for (const filePath of requiredFiles) {
    if (!fs.existsSync(filePath)) {
      console.error(`Required file '${filePath}' does not exist.`);
      process.exit(1);
    }
  }
}
