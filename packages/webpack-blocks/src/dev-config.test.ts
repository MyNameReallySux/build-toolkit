import { describe, it, expect } from "vitest";
import { devConfig } from "./dev-config.js";

describe("devConfig", () => {
  it("sets mode to development", () => {
    const cfg = devConfig({ root: "/project" });
    expect(cfg.mode).toBe("development");
  });

  it("enables source maps by default", () => {
    const cfg = devConfig({ root: "/project" });
    expect(cfg.devtool).toBe("eval-source-map");
  });

  it("sets default port 3000 on devServer", () => {
    const cfg = devConfig({ root: "/project" }) as Record<string, unknown>;
    const ds = cfg["devServer"] as { port: number };
    expect(ds.port).toBe(3000);
  });

  it("respects custom port", () => {
    const cfg = devConfig({ root: "/project", port: 8080 }) as Record<
      string,
      unknown
    >;
    const ds = cfg["devServer"] as { port: number };
    expect(ds.port).toBe(8080);
  });

  it("merges extra config", () => {
    const cfg = devConfig({ root: "/project", extra: { cache: false } });
    expect(cfg.cache).toBe(false);
  });
});
