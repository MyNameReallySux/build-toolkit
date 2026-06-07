/**
 * Tests for the env-config writer (serializeEnvToJsAssignment / writeEnvConfigJsToPublicDir).
 * Covers HTML-entity escaping, U+2028/U+2029 stripping, and file output.
 */
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it, expect, afterEach } from "vitest";

import { serializeEnvToJsAssignment, writeEnvConfigJsToPublicDir } from "./writer.js";

// ─── serializeEnvToJsAssignment ───────────────────────────────────────────────

describe("serializeEnvToJsAssignment", () => {
  it("produces a window._env_ assignment by default", () => {
    const out = serializeEnvToJsAssignment({ FOO: "bar" });
    expect(out).toContain("window._env_");
    expect(out).toContain("\"FOO\"");
    expect(out).toContain("\"bar\"");
  });

  it("respects a custom global name", () => {
    const out = serializeEnvToJsAssignment({ X: "1" }, "MY_CONFIG");
    expect(out).toContain("window.MY_CONFIG");
    expect(out).not.toContain("window._env_");
  });

  it("escapes < to prevent </script> injection", () => {
    const out = serializeEnvToJsAssignment({ PAYLOAD: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(out).toContain("\\u003c");
  });

  it("escapes > in values", () => {
    const out = serializeEnvToJsAssignment({ VAL: "a>b" });
    expect(out).not.toContain("a>b");
    expect(out).toContain("\\u003e");
  });

  it("strips U+2028 LINE SEPARATOR characters", () => {
    // Build the string via code-point so the source file encoding cannot corrupt it
    const lineSep = String.fromCodePoint(0x2028);
    const val = `before${lineSep}after`;
    const out = serializeEnvToJsAssignment({ VAL: val });
    expect(out).not.toContain(lineSep);
  });

  it("strips U+2029 PARAGRAPH SEPARATOR characters", () => {
    const paraSep = String.fromCodePoint(0x2029);
    const val = `before${paraSep}after`;
    const out = serializeEnvToJsAssignment({ VAL: val });
    expect(out).not.toContain(paraSep);
  });

  it("JSON-escapes embedded double quotes", () => {
    const out = serializeEnvToJsAssignment({ Q: "say \"hello\"" });
    expect(out).toContain("\\\"hello\\\"");
  });

  it("produces valid JS for empty env", () => {
    const out = serializeEnvToJsAssignment({});
    expect(out).toMatch(/^window\._env_ = \{\s*\};$/);
  });
});

// ─── writeEnvConfigJsToPublicDir ─────────────────────────────────────────────

describe("writeEnvConfigJsToPublicDir", () => {
  const dirs: string[] = [];

  afterEach(() => {
    for (const d of dirs.splice(0)) {
      try {
        rmSync(d, { recursive: true, force: true });
      } catch {
        /* ignore */
      }
    }
  });

  function tmpDir(name: string): string {
    const d = join(tmpdir(), `build-toolkit-writer-test-${name}-${Date.now()}`);
    mkdirSync(d, { recursive: true });
    dirs.push(d);
    return d;
  }

  it("writes the env-config.js file to the given directory", async () => {
    const outDir = tmpDir("write");
    const { outputPath } = await writeEnvConfigJsToPublicDir(
      { KEY: "value" },
      { outDir, outputFile: "env-config.js" },
    );
    const contents = readFileSync(outputPath, "utf8");
    expect(contents).toContain("window._env_");
    expect(contents).toContain("\"KEY\"");
  });

  it("creates the output directory if it does not exist", async () => {
    const base = join(tmpdir(), `build-toolkit-writer-test-mkdir-${Date.now()}`);
    dirs.push(base);
    const outDir = join(base, "nested");
    const { outputPath } = await writeEnvConfigJsToPublicDir(
      { A: "b" },
      { outDir },
    );
    const contents = readFileSync(outputPath, "utf8");
    expect(contents).toBeTruthy();
  });

  it("returns the written path and contents", async () => {
    const outDir = tmpDir("return");
    const { outputPath, contents } = await writeEnvConfigJsToPublicDir(
      { Z: "99" },
      { outDir },
    );
    expect(outputPath).toContain("env-config.js");
    expect(contents).toContain("\"Z\"");
  });
});
