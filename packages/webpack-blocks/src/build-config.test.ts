import { describe, it, expect } from "vitest";
import { buildConfig } from "./build-config.js";

describe("buildConfig", () => {
  it("sets mode to production", () => {
    const cfg = buildConfig({ root: "/project" });
    expect(cfg.mode).toBe("production");
  });

  it("disables source maps by default", () => {
    const cfg = buildConfig({ root: "/project" });
    expect(cfg.devtool).toBe(false);
  });

  it("enables source maps when requested", () => {
    const cfg = buildConfig({ root: "/project", sourceMaps: true });
    expect(cfg.devtool).toBe("source-map");
  });

  it("merges extra config", () => {
    const cfg = buildConfig({
      root: "/project",
      extra: { bail: true },
    });
    expect(cfg.bail).toBe(true);
  });

  it("uses custom publicPath", () => {
    const cfg = buildConfig({ root: "/project", publicPath: "/app/" });
    expect((cfg.output as { publicPath: string }).publicPath).toBe("/app/");
  });
});
