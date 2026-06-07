/**
 * Tests for env parsing + filtering helpers.
 * Covers: readDotEnvFile, filterOutEmptyStrings, getClientEnvironment key/pattern filtering,
 * and extractEnvironmentVariables resolution order.
 */
import { writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, delimiter } from "node:path";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";

import { readDotEnvFile, filterOutEmptyStrings, extractEnvironmentVariables } from "./dot-env.js";
import { getClientEnvironment } from "./env.js";
import { isEntryDefinedAndHasValue } from "./type-guards.js";
import { getNodeModulePaths, getServedPath } from "./functions.js";

const tmp = (name: string) =>
  join(tmpdir(), `build-toolkit-env-parse-${name}`);

// ─── readDotEnvFile ───────────────────────────────────────────────────────────

describe("readDotEnvFile", () => {
  const files: string[] = [];

  afterEach(() => {
    for (const f of files.splice(0)) {
      try {
        unlinkSync(f);
      } catch {
        /* ignore */
      }
    }
  });

  function write(name: string, content: string): string {
    const p = tmp(name);
    writeFileSync(p, content, "utf8");
    files.push(p);
    return p;
  }

  it("parses a basic .env file", async () => {
    const p = write("basic.env", "ALPHA=one\nBETA=two\n");
    const result = await readDotEnvFile(p);
    expect(result).toEqual({ ALPHA: "one", BETA: "two" });
  });

  it("returns all keys when shouldFilterEmpties is false (default)", async () => {
    const p = write("empties.env", "FULL=yes\nEMPTY=\n");
    const result = await readDotEnvFile(p);
    expect("EMPTY" in result).toBe(true);
  });

  it("removes empty values when shouldFilterEmpties is true", async () => {
    const p = write("filter-empty.env", "FULL=yes\nEMPTY=\n");
    const result = await readDotEnvFile(p, { shouldFilterEmpties: true });
    expect("FULL" in result).toBe(true);
    expect("EMPTY" in result).toBe(false);
  });
});

// ─── filterOutEmptyStrings ────────────────────────────────────────────────────

describe("filterOutEmptyStrings", () => {
  it("removes empty-string values", () => {
    const result = filterOutEmptyStrings({ A: "hello", B: "" });
    expect(result).toEqual({ A: "hello" });
  });

  it("removes whitespace-only values", () => {
    const result = filterOutEmptyStrings({ A: "hello", B: "   " });
    expect(result).toEqual({ A: "hello" });
  });

  it("removes quoted-empty values ('')", () => {
    const result = filterOutEmptyStrings({ A: "real", B: "''" });
    expect(result).toEqual({ A: "real" });
  });

  it("removes quoted-empty values (\"\")", () => {
    const result = filterOutEmptyStrings({ A: "real", B: "\"\"" });
    expect(result).toEqual({ A: "real" });
  });

  it("keeps values that have content", () => {
    const result = filterOutEmptyStrings({ FOO: "bar", BAZ: "0" });
    expect(result).toEqual({ FOO: "bar", BAZ: "0" });
  });
});

// ─── getClientEnvironment — key and pattern filtering ─────────────────────────

describe("getClientEnvironment", () => {
  const snapshot = { ...process.env };

  beforeEach(() => {
    // Set some test keys
    process.env["MY_APP_HOST"] = "http://localhost:3000";
    process.env["MY_APP_PORT"] = "3000";
    process.env["INTERNAL_SECRET"] = "shh";
    process.env["NODE_ENV"] = "test";
  });

  afterEach(() => {
    // Restore
    for (const key of Object.keys(process.env)) {
      if (!(key in snapshot)) delete process.env[key];
    }
    Object.assign(process.env, snapshot);
    vi.restoreAllMocks();
  });

  it("returns no custom keys when no patterns or allowedEnvKeys provided", () => {
    const { raw } = getClientEnvironment({ allowedEnvPatterns: [] });
    expect("MY_APP_HOST" in raw).toBe(false);
    expect("INTERNAL_SECRET" in raw).toBe(false);
    // NODE_ENV and PUBLIC_URL are always included
    expect("NODE_ENV" in raw).toBe(true);
  });

  it("includes keys matching allowedEnvPatterns", () => {
    const { raw } = getClientEnvironment({
      allowedEnvPatterns: [/^MY_APP_/],
    });
    expect("MY_APP_HOST" in raw).toBe(true);
    expect("MY_APP_PORT" in raw).toBe(true);
    expect("INTERNAL_SECRET" in raw).toBe(false);
  });

  it("includes explicitly-named allowedEnvKeys", () => {
    const { raw } = getClientEnvironment({
      allowedEnvPatterns: [],
      allowedEnvKeys: ["INTERNAL_SECRET"],
    });
    expect("INTERNAL_SECRET" in raw).toBe(true);
    expect("MY_APP_HOST" in raw).toBe(false);
  });

  it("combines pattern and key lists", () => {
    const { raw } = getClientEnvironment({
      allowedEnvPatterns: [/^MY_APP_/],
      allowedEnvKeys: ["INTERNAL_SECRET"],
    });
    expect("MY_APP_HOST" in raw).toBe(true);
    expect("INTERNAL_SECRET" in raw).toBe(true);
  });

  it("provides isProduction / isDevelopment flags", () => {
    process.env["NODE_ENV"] = "production";
    const env = getClientEnvironment({ allowedEnvPatterns: [] });
    expect(env.isProduction).toBe(true);
    expect(env.isDevelopment).toBe(false);
  });

  it("stringified values are JSON-encoded strings", () => {
    process.env["MY_APP_HOST"] = "http://localhost:3000";
    const { stringified } = getClientEnvironment({
      allowedEnvPatterns: [/^MY_APP_/],
    });
    const val = stringified["process.env"]["MY_APP_HOST"];
    expect(val).toBe("\"http://localhost:3000\"");
  });

  it("does not include REACT_APP_ keys without an explicit pattern (migration check)", () => {
    process.env["REACT_APP_FEATURE"] = "on";
    const { raw } = getClientEnvironment({ allowedEnvPatterns: [] });
    expect("REACT_APP_FEATURE" in raw).toBe(false);
  });

  it("REACT_APP_ keys ARE included when the caller supplies the pattern explicitly", () => {
    process.env["REACT_APP_FEATURE"] = "on";
    const { raw } = getClientEnvironment({
      allowedEnvPatterns: [/^REACT_APP_/],
    });
    expect("REACT_APP_FEATURE" in raw).toBe(true);
  });
});

// ─── extractEnvironmentVariables — resolution order ───────────────────────────

describe("extractEnvironmentVariables", () => {
  const snapshot = { ...process.env };

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in snapshot)) delete process.env[key];
    }
    Object.assign(process.env, snapshot);
  });

  it("resolves value from process.env first (client-env hit)", async () => {
    process.env["MY_KEY"] = "from-process-env";
    const tpl = { MY_KEY: "" };
    const result = await extractEnvironmentVariables(tpl, {
      allowedEnvPatterns: [/^MY_KEY$/],
      envVars: { MY_KEY: "from-file" },
    });
    // process.env takes priority
    expect(result["MY_KEY"]).toBe("from-process-env");
  });

  it("falls back to envVars when key is not in process.env", async () => {
    delete process.env["ANOTHER_KEY"];
    const tpl = { ANOTHER_KEY: "" };
    const result = await extractEnvironmentVariables(tpl, {
      allowedEnvPatterns: [],
      envVars: { ANOTHER_KEY: "from-file" },
    });
    expect(result["ANOTHER_KEY"]).toBe("from-file");
  });

  it("emits an empty string slot when key is not in process.env or envVars", async () => {
    delete process.env["MISSING_KEY"];
    const tpl = { MISSING_KEY: "" };
    const result = await extractEnvironmentVariables(tpl, {
      allowedEnvPatterns: [],
    });
    // slot is present so runtime injection has a target
    expect("MISSING_KEY" in result).toBe(true);
    expect(result["MISSING_KEY"]).toBe("");
  });

  it("only emits keys declared in the template map", async () => {
    process.env["EXTRA_KEY"] = "extra";
    const tpl = { DECLARED: "" };
    const result = await extractEnvironmentVariables(tpl, {
      allowedEnvPatterns: [/^EXTRA_KEY$/],
    });
    expect("EXTRA_KEY" in result).toBe(false);
    expect("DECLARED" in result).toBe(true);
  });
});

// ─── Regression tests for review fixes ───────────────────────────────────────

describe("isEntryDefinedAndHasValue (regression)", () => {
  it("matches only entries whose value equals the target", () => {
    const hasOne = isEntryDefinedAndHasValue("one");
    expect(hasOne(["a", "one"])).toBe(true);
    expect(hasOne(["a", "two"])).toBe(false);
  });

  it("rejects entries with undefined key or value", () => {
    const hasUndefined = isEntryDefinedAndHasValue<string | undefined>(undefined);
    // Previously `isDefined(entry)` was checked (always true for a tuple),
    // so an [undefined, undefined] entry incorrectly passed.
    expect(hasUndefined([undefined, undefined])).toBe(false);
  });
});

describe("getNodeModulePaths (regression)", () => {
  const original = process.env["NODE_PATH"];

  afterEach(() => {
    if (original === undefined) delete process.env["NODE_PATH"];
    else process.env["NODE_PATH"] = original;
  });

  it("includes NODE_PATH entries (concat result was previously discarded)", () => {
    process.env["NODE_PATH"] = ["/alpha", "/beta"].join(delimiter);
    const paths = getNodeModulePaths();
    expect(paths).toEqual(["node_modules", "/alpha", "/beta"]);
  });

  it("returns just node_modules when NODE_PATH is unset", () => {
    delete process.env["NODE_PATH"];
    expect(getNodeModulePaths()).toEqual(["node_modules"]);
  });
});

describe("getServedPath", () => {
  const original = process.env["PUBLIC_URL"];

  afterEach(() => {
    if (original === undefined) delete process.env["PUBLIC_URL"];
    else process.env["PUBLIC_URL"] = original;
  });

  it("extracts the pathname from an absolute public URL", () => {
    process.env["PUBLIC_URL"] = "https://cdn.example.com/app";
    expect(getServedPath()).toBe("/app/");
  });

  it("handles a bare path public URL", () => {
    process.env["PUBLIC_URL"] = "/my-app";
    expect(getServedPath()).toBe("/my-app/");
  });

  it("defaults to / when PUBLIC_URL is unset", () => {
    delete process.env["PUBLIC_URL"];
    expect(getServedPath()).toBe("/");
  });
});
