import { writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it, expect, afterEach } from "vitest";
import { loadEnv } from "./load-env.js";

const tmp = (name: string) =>
  join(tmpdir(), `build-toolkit-env-test-${name}`);

describe("loadEnv", () => {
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

  it("loads a simple .env file", () => {
    const p = write("simple.env", "FOO=bar\nBAZ=qux\n");
    const result = loadEnv({ path: p });
    expect(result).toEqual({ FOO: "bar", BAZ: "qux" });
  });

  it("expands variable references", () => {
    const p = write("expand.env", "BASE=hello\nDERIVED=${BASE}_world\n");
    const result = loadEnv({ path: p });
    expect(result["DERIVED"]).toBe("hello_world");
  });

  it("later override files win", () => {
    const base = write("base.env", "KEY=base\n");
    const override = write("override.env", "KEY=override\n");
    const result = loadEnv({ path: base, overrideFiles: [override] });
    expect(result["KEY"]).toBe("override");
  });

  it("returns empty object when file does not exist", () => {
    const result = loadEnv({ path: "/nonexistent/.env.missing" });
    expect(result).toEqual({});
  });

  it("does not mutate process.env", () => {
    const before = { ...process.env };
    const p = write("noleak.env", "UNIQUE_TEST_VAR_12345=leaked\n");
    loadEnv({ path: p });
    expect(process.env["UNIQUE_TEST_VAR_12345"]).toBeUndefined();
    expect(process.env).toEqual(before);
  });
});
