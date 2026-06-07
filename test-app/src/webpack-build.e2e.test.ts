/**
 * E2E smoke test for the `webpack-build` CLI.
 *
 * Runs a real production webpack build of this app (config composed from
 * @build-toolkit/webpack-blocks) and asserts the emitted artifacts.
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect, beforeAll } from "vitest";

const require = createRequire(import.meta.url);
const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(appRoot, "dist");
const publicDir = path.join(appRoot, "public");

// Resolve the actual bin script of the workspace package (the .bin shims are
// platform-specific; the JS entry point is not).
const webpackBlocksPkg = require.resolve(
  "@build-toolkit/webpack-blocks/package.json",
);
const webpackBuildBin = path.join(
  path.dirname(webpackBlocksPkg),
  "dist",
  "bin",
  "webpack-build.js",
);

let buildResult: ReturnType<typeof spawnSync>;

beforeAll(() => {
  rmSync(distDir, { recursive: true, force: true });
  rmSync(path.join(publicDir, "env-config.js"), { force: true });

  buildResult = spawnSync(process.execPath, [webpackBuildBin], {
    cwd: appRoot,
    encoding: "utf8",
    env: { ...process.env, NODE_ENV: "production" },
    timeout: 180_000,
  });
}, 200_000);

describe("webpack-build CLI", () => {
  it("exits 0", () => {
    const detail = `status=${buildResult.status}\nstdout:\n${buildResult.stdout}\nstderr:\n${buildResult.stderr}`;
    expect(buildResult.status, detail).toBe(0);
  });

  it("emits index.html with the configured title and env-config script tag", () => {
    const htmlPath = path.join(distDir, "index.html");
    expect(existsSync(htmlPath)).toBe(true);
    const html = readFileSync(htmlPath, "utf8");
    expect(html).toContain("build-toolkit test app");
    expect(html).toContain("env-config.js");
  });

  it("emits JS bundles", () => {
    const assets = readdirSync(path.join(distDir, "assets"));
    expect(assets.some((f) => f.endsWith(".js"))).toBe(true);
  });

  it("emits extracted, minified CSS containing token values", () => {
    const assets = readdirSync(path.join(distDir, "assets"));
    const cssFiles = assets.filter((f) => f.endsWith(".css"));
    expect(cssFiles.length).toBeGreaterThan(0);
    const css = cssFiles
      .map((f) => readFileSync(path.join(distDir, "assets", f), "utf8"))
      .join("\n");
    // Values from src/tokens/app.tokens.yml, resolved by the sass-tokens importer.
    expect(css).toContain("#3d5afe");
    expect(css).toContain("16px");
  });

  it("scopes CSS-module class names", () => {
    const assets = readdirSync(path.join(distDir, "assets"));
    const css = assets
      .filter((f) => f.endsWith(".css"))
      .map((f) => readFileSync(path.join(distDir, "assets", f), "utf8"))
      .join("\n");
    // getCSSModuleLocalIdent emits `<file>_<local>__<hash>`-style names.
    expect(css).toMatch(/styles_app__/);
  });

  it("writes public/env-config.js from .env.tpl + .env", () => {
    const envConfigPath = path.join(publicDir, "env-config.js");
    expect(existsSync(envConfigPath)).toBe(true);
    const contents = readFileSync(envConfigPath, "utf8");
    expect(contents).toContain("window._env_");
    expect(contents).toContain("TEST_APP_API_URL");
    expect(contents).toContain("https://api.example.com");
    expect(contents).toContain("TEST_APP_FEATURE_FLAG");
  });

  it("inlines the TOKENS DefinePlugin map into the bundle", () => {
    const assets = readdirSync(path.join(distDir, "assets"));
    const js = assets
      .filter((f) => f.endsWith(".js"))
      .map((f) => readFileSync(path.join(distDir, "assets", f), "utf8"))
      .join("\n");
    expect(js).toContain("Hello from");
    expect(js).toContain("test-app"); // TOKENS.brand value
  });
});
