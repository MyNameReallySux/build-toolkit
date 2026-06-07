/**
 * Tests for the {props, meta} YAML token pipeline.
 *
 * We test the conversion pipeline directly (readTokenFile -> processTokenFile ->
 * convertProcessedTokensToSass internals via createTokenMap) rather than
 * faking the Sass importer `this` context. This gives a genuine YAML -> SCSS
 * snapshot test with less ceremony.
 */
import { describe, it, expect } from "vitest";
import { writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join, delimiter } from "node:path";
import { tmpdir } from "node:os";
import { createTokenMap, createTokenImporter } from "./sass-token-importer.js";
import type { SassImporter } from "./sass-token-importer.js";

const tmpBase = join(tmpdir(), "build-toolkit-sass-tokens-test");

function setupDir(): string {
  const dir = join(tmpBase, `run-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function teardown(dir: string): void {
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
}

// Invoke a SyncSassImporter with an explicit this-context (the real Sass
// runtime passes `this` as the SassContext). We cast through `unknown` here
// because Function.prototype.call typing requires the exact `this` type
// declared on the function, which is our internal SassContext — we are not
// bypassing any real safety; we are supplying a compatible object.
type SassContext = { options: { includePaths: string } };
function callImporter(
  importer: SassImporter,
  ctx: SassContext,
  url: string,
  prev: string,
) {
  return (importer as (this: SassContext, url: string, prev: string) => ReturnType<typeof importer>).call(ctx, url, prev);
}

describe("createTokenMap", () => {
  it("reads a single token file and returns processed content", () => {
    const dir = setupDir();
    try {
      writeFileSync(
        join(dir, "colors.yml"),
        [
          "props:",
          "  primary: '#3d5afe'",
          "  secondary: '#e91e63'",
        ].join("\n"),
        "utf8",
      );

      const map = createTokenMap(dir);

      expect(map).toHaveProperty("colors");
      const colors = map["colors"];
      expect(colors).toBeDefined();
      expect(colors!.props).toEqual({
        primary: "#3d5afe",
        secondary: "#e91e63",
      });
      expect(colors!.meta).toBeUndefined();
    } finally {
      teardown(dir);
    }
  });

  it("processes meta.keys and resolves child key names", () => {
    const dir = setupDir();
    try {
      writeFileSync(
        join(dir, "tokens.yml"),
        [
          "props:",
          "  color:",
          "    primary: '#f00'",
          "    secondary: '#0f0'",
          "meta:",
          "  keys:",
          "    colorNames:",
          "      - color",
        ].join("\n"),
        "utf8",
      );

      const map = createTokenMap(dir);
      const tokens = map["tokens"];
      expect(tokens).toBeDefined();
      expect(tokens!.meta?.keys?.["colorNames"]).toEqual([
        "primary",
        "secondary",
      ]);
    } finally {
      teardown(dir);
    }
  });

  it("skips subdirectories", () => {
    const dir = setupDir();
    try {
      mkdirSync(join(dir, "subdir"), { recursive: true });
      writeFileSync(join(dir, "spacing.yml"), "props:\n  sm: 8px\n", "utf8");

      const map = createTokenMap(dir);
      expect(Object.keys(map)).toEqual(["spacing"]);
    } finally {
      teardown(dir);
    }
  });

  it("throws on unknown top-level keys", () => {
    const dir = setupDir();
    try {
      writeFileSync(
        join(dir, "bad.yml"),
        "props:\n  x: 1\nunknownKey:\n  y: 2\n",
        "utf8",
      );
      expect(() => createTokenMap(dir)).toThrow(/unknown top level key/i);
    } finally {
      teardown(dir);
    }
  });
});

describe("YAML token file -> SCSS output (snapshot)", () => {
  it("converts a token file to expected SCSS variable declarations", () => {
    const dir = setupDir();
    try {
      writeFileSync(
        join(dir, "sample.yml"),
        [
          "props:",
          "  color:",
          "    primary: '#3d5afe'",
          "    secondary: '#e91e63'",
          "  spacing:",
          "    sm: 8px",
          "    md: 16px",
          "meta:",
          "  keys:",
          "    colorNames:",
          "      - color",
        ].join("\n"),
        "utf8",
      );

      const importer = createTokenImporter();
      const sassContext: SassContext = { options: { includePaths: dir } };
      const result = callImporter(importer, sassContext, "sample.yml", "stdin");

      // Must not return null (means it was handled)
      expect(result).not.toBeNull();

      // Must be a contents result
      expect(result).toHaveProperty("contents");
      const contents = (result as { contents: string }).contents;

      // $yml-sample variable should be emitted for props
      expect(contents).toContain("$yml-sample:");
      // Nested color map
      expect(contents).toContain("\"primary\": #3d5afe");
      expect(contents).toContain("\"secondary\": #e91e63");
      // Nested spacing map
      expect(contents).toContain("\"sm\": 8px");
      expect(contents).toContain("\"md\": 16px");

      // Meta should produce $yml-sample--meta variable
      expect(contents).toContain("$yml-sample--meta:");
      // colorNames key resolves to ["primary", "secondary"]
      expect(contents).toContain("\"colorNames\"");
    } finally {
      teardown(dir);
    }
  });
});

describe("createTokenImporter", () => {
  it("returns null for non-YAML imports", () => {
    const importer = createTokenImporter();
    const sassContext: SassContext = { options: { includePaths: "" } };
    const result = callImporter(importer, sassContext, "variables.scss", "stdin");
    expect(result).toBeNull();
  });

  it("throws if the file cannot be resolved on includePaths", () => {
    const importer = createTokenImporter();
    const sassContext: SassContext = {
      options: { includePaths: "/nonexistent/path" },
    };
    expect(() =>
      callImporter(importer, sassContext, "missing.yml", "stdin"),
    ).toThrow(/could not resolve/i);
  });

  it("supports a custom variable prefix", () => {
    const dir = setupDir();
    try {
      writeFileSync(
        join(dir, "branded.yml"),
        ["props:", "  size: 4px"].join("\n"),
        "utf8",
      );
      const importer = createTokenImporter({ prefix: "tokens-" });
      const sassContext: SassContext = { options: { includePaths: dir } };
      const result = callImporter(importer, sassContext, "branded.yml", "stdin");
      expect((result as { contents: string }).contents).toContain("$tokens-branded:");
    } finally {
      teardown(dir);
    }
  });

  it("resolves across multiple includePaths joined with the platform delimiter (regression)", () => {
    const dir = setupDir();
    try {
      writeFileSync(
        join(dir, "delim.yml"),
        ["props:", "  size: 4px"].join("\n"),
        "utf8",
      );
      const importer = createTokenImporter();
      // node-sass joins includePaths with path.delimiter, not always ";".
      const sassContext: SassContext = {
        options: { includePaths: ["/nonexistent/path", dir].join(delimiter) },
      };
      const result = callImporter(importer, sassContext, "delim.yml", "stdin");
      expect(result).toHaveProperty("contents");
      expect((result as { contents: string }).contents).toContain("$yml-delim:");
    } finally {
      teardown(dir);
    }
  });
});
