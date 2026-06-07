import * as fs from "node:fs";
import * as path from "node:path";
import * as childProcess from "node:child_process";

import * as dotenv from "dotenv";
import { expand } from "dotenv-expand";

import type { Optional } from "./types.js";
import type { ClientEnvironment } from "./env.js";
import { isDefined } from "./type-guards.js";

// ─── Path / URL helpers ───────────────────────────────────────────────────────

export function ensureSlash(inputPath: string, needsSlash: boolean): string {
  const hasSlash = inputPath.endsWith("/");
  if (hasSlash && !needsSlash) {
    return inputPath.substring(0, inputPath.length - 1);
  } else if (!hasSlash && needsSlash) {
    return `${inputPath}/`;
  }
  return inputPath;
}

export function removeEndingSlash(inputPath: string): string {
  return ensureSlash(inputPath, false);
}

export function joinWithSlashes(slash = "/") {
  return function (...pathList: string[]): string {
    return pathList.map(removeEndingSlash).join(slash);
  };
}

export function joinUrls(...pathList: string[]): string {
  return joinWithSlashes("/")(...pathList);
}

export function filterBoolean<T>(list: T[]): Exclude<T, false>[] {
  return list.filter(Boolean) as Exclude<T, false>[];
}

export function formatExtension(ext: string): string {
  return `.${ext}`;
}

export function filterNodePath(): void {
  const appDirectory = fs.realpathSync(process.cwd());
  process.env["NODE_PATH"] = (process.env["NODE_PATH"] ?? "")
    .split(path.delimiter)
    .filter((folder) => folder && !path.isAbsolute(folder))
    .map((folder) => path.resolve(appDirectory, folder))
    .join(path.delimiter);
}

export function getPublicUrl(): string {
  return isDefined(process.env["PUBLIC_URL"])
    ? removeEndingSlash(process.env["PUBLIC_URL"])
    : "";
}

export function getPublicPath(
  clientEnvironment: ClientEnvironment,
  pathToServe?: Optional<string>,
): string | undefined {
  if (clientEnvironment.isProduction) {
    return pathToServe ?? process.env["PUBLIC_URL"];
  } else if (clientEnvironment.isDevelopment) {
    return "/";
  }
  return undefined;
}

export function getServedPath(): string {
  const publicUrl = getPublicUrl();
  // WHATWG URL with a dummy base handles both absolute URLs and bare paths
  // (replaces the deprecated `url.parse`).
  const servedUrl = publicUrl
    ? new URL(publicUrl, "http://placeholder.invalid").pathname
    : "/";
  return ensureSlash(servedUrl, true);
}

export function getNodeModulePaths(): string[] {
  const nodeModulePaths = ["node_modules"];
  if (isDefined(process.env["NODE_PATH"])) {
    const nodePathParts = process.env["NODE_PATH"].split(path.delimiter);
    nodeModulePaths.push(...filterBoolean(nodePathParts));
  }
  return nodeModulePaths;
}

// ─── Dotenv reader ────────────────────────────────────────────────────────────

export function readDotenvFiles(dotenvFiles: string[]): void {
  for (const dotenvFile of dotenvFiles) {
    if (!fs.existsSync(dotenvFile)) continue;

    expand(
      dotenv.config({
        path: dotenvFile,
      }),
    );
  }
}

// ─── Misc utilities ───────────────────────────────────────────────────────────

export function extractProperty<
  Key extends keyof Obj,
  Type extends Obj[Key],
  Obj extends object,
>(object: Obj, key: Key): { [k in Key]: Type } {
  return { [key]: object[key] as Type } as { [k in Key]: Type };
}

export function extractPropertyIfExists<
  Key extends keyof Obj,
  Type extends Obj[Key],
  Obj extends object,
>(
  object: Obj,
  key: Key,
  ifMissing: unknown = {},
): { [k in Key]: Type } | unknown {
  if (key in object && isDefined(object[key])) {
    return extractProperty<Key, Type, Obj>(object, key);
  }
  return ifMissing;
}

export function extractProperties<Key extends keyof Obj, Obj extends object>(
  object: Obj,
  keys: Key[],
): Partial<Obj> {
  const result = keys.reduce(
    (map, key) => {
      const result = extractPropertyIfExists(object, key, false);
      if (result) {
        (map as Record<string, unknown>)[key as string] = (
          result as Record<string, unknown>
        )[key as string];
      }
      return map;
    },
    {} as Partial<Obj>,
  );
  return result;
}

// ─── Source-control detection ─────────────────────────────────────────────────

export function hasSourceControl(): boolean {
  return isInGitRepository() || isInMercurialRepository();
}

export function isInGitRepository(): boolean {
  try {
    childProcess.execSync("git rev-parse --is-inside-work-tree", {
      stdio: "ignore",
    });
    return true;
  } catch {
    // Not being in a git repo is an expected outcome, not an error.
    return false;
  }
}

export function isInMercurialRepository(): boolean {
  try {
    childProcess.execSync("hg --cwd . root", { stdio: "ignore" });
    return true;
  } catch {
    // Not being in a Mercurial repo is an expected outcome, not an error.
    return false;
  }
}

// ─── Error handling ───────────────────────────────────────────────────────────

/**
 * Returns true if `err` matches any of the provided ignore patterns.
 * No patterns are hard-coded — callers supply the list.
 */
export function shouldIgnoreError(
  err: NodeJS.ErrnoException,
  ignorePatterns: RegExp[] = [],
): boolean {
  for (const pattern of ignorePatterns) {
    if (pattern.test(err.stack ?? "")) {
      return true;
    }
  }
  return false;
}

/**
 * Attach an `unhandledRejection` listener that rethrows errors that don't
 * match `ignorePatterns`.
 */
export function throwOnUnhandledErrors(ignorePatterns: RegExp[] = []): void {
  const onUnhandledRejection: NodeJS.UnhandledRejectionListener = (reason) => {
    if (reason instanceof Error) {
      if (shouldIgnoreError(reason, ignorePatterns)) return;
    }
    throw reason;
  };

  process.on("unhandledRejection", onUnhandledRejection);
}

// ─── File helpers ─────────────────────────────────────────────────────────────

export function verifyRequiredFilesExist(requiredFilePaths: string[]): void {
  if (!checkRequiredFiles(requiredFilePaths)) {
    process.exit(1);
  }
}

export function checkRequiredFiles(requiredFilePaths: string[]): boolean {
  for (const filePath of requiredFilePaths) {
    if (!fs.existsSync(filePath)) {
      console.error(`Required file '${filePath}' does not exist.`);
      return false;
    }
  }
  return true;
}
