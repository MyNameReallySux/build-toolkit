/**
 * Unit tests for the make* block factories.
 *
 * These tests verify that each factory returns an object with the expected
 * shape / field values. No full webpack compile is performed.
 */
import { describe, it, expect } from "vitest";
import type { RuleSetRule } from "webpack";

import {
  makeJavaScriptRules,
  makeCssRules,
  makeImageRule,
  makeSvgRule,
  makeGlslShaderRule,
  makeFontRule,
  makeBaseBlock,
  makeSassBlock,
  makeResolverBlock,
  makeHtmlWebpackPluginBlock,
  makeEnvironmentPluginBlock,
  makeNodeBlock,
  makeResolveLoadersBlock,
} from "./webpack-blocks.js";
import {
  makeLowMemoryBlock,
  makeFastBuildBlock,
  makeEsbuildMinificationBlock,
  makeProdOptimizationsBlock,
} from "./webpack-blocks.perf.js";
import { getCSSModuleLocalIdent } from "./webpack-blocks.utils.js";

describe("makeJavaScriptRules", () => {
  it("returns two rules", () => {
    const rules = makeJavaScriptRules();
    expect(rules).toHaveLength(2);
  });

  it("first rule excludes node_modules", () => {
    const [first] = makeJavaScriptRules() as RuleSetRule[];
    expect(String(first!.exclude)).toMatch(/node_modules/i);
  });

  it("second rule includes @visx and d3 modules", () => {
    const [, second] = makeJavaScriptRules() as RuleSetRule[];
    const include = second!.include as RegExp;
    expect(include.test("node_modules/@visx/scale/index.js")).toBe(true);
    expect(include.test("node_modules/d3-scale/index.js")).toBe(true);
    expect(include.test("node_modules/react/index.js")).toBe(false);
  });
});

describe("makeCssRules", () => {
  it("returns two rules", () => {
    const rules = makeCssRules({ cwd: "/project" });
    expect(rules).toHaveLength(2);
  });

  it("first rule targets plain CSS", () => {
    const [first] = makeCssRules({ cwd: "/project" }) as RuleSetRule[];
    expect(String(first!.test)).toContain(".css");
  });

  it("uses style-loader when shouldExtractCss is false", () => {
    const rules = makeCssRules({ cwd: "/project", shouldExtractCss: false });
    const [first] = rules as RuleSetRule[];
    const use = first!.use as any[];
    expect(use[0]).toBe("style-loader");
  });

  it("uses custom localIdentHashSalt", () => {
    const rules = makeCssRules({
      cwd: "/project",
      localIdentHashSalt: "my-salt",
    });
    const [, cssModuleRule] = rules as RuleSetRule[];
    const use = cssModuleRule!.use as any[];
    const cssLoader = use[1] as any;
    expect(cssLoader.options.modules.localIdentHashSalt).toBe("my-salt");
  });

  it("defaults localIdentHashSalt to \"app\"", () => {
    const rules = makeCssRules({ cwd: "/project" });
    const [, cssModuleRule] = rules as RuleSetRule[];
    const use = cssModuleRule!.use as any[];
    const cssLoader = use[1] as any;
    expect(cssLoader.options.modules.localIdentHashSalt).toBe("app");
  });
});

describe("makeImageRule", () => {
  it("returns asset/resource type", () => {
    const rule = makeImageRule();
    expect(rule.type).toBe("asset/resource");
  });

  it("matches png, jpg, jpeg, gif", () => {
    const { test: pattern } = makeImageRule();
    expect((pattern as RegExp).test("image.png")).toBe(true);
    expect((pattern as RegExp).test("image.jpg")).toBe(true);
    expect((pattern as RegExp).test("image.gif")).toBe(true);
  });
});

describe("makeSvgRule", () => {
  it("uses @svgr/webpack loader", () => {
    const rule = makeSvgRule();
    const use = rule.use as any[];
    expect(use[0]!.loader).toBe("@svgr/webpack");
  });
});

describe("makeGlslShaderRule", () => {
  it("uses ts-shader-loader", () => {
    const rule = makeGlslShaderRule();
    expect(rule.loader).toBe("ts-shader-loader");
  });

  it("matches .glsl, .vert, .frag", () => {
    const { test: pattern } = makeGlslShaderRule();
    expect((pattern as RegExp).test("shader.glsl")).toBe(true);
    expect((pattern as RegExp).test("shader.vert")).toBe(true);
    expect((pattern as RegExp).test("shader.frag")).toBe(true);
  });
});

describe("makeFontRule", () => {
  it("returns asset/resource type", () => {
    const rule = makeFontRule();
    expect(rule.type).toBe("asset/resource");
  });
});

describe("makeBaseBlock", () => {
  it("defaults to development mode", () => {
    const block = makeBaseBlock();
    expect(block.mode).toBe("development");
  });

  it("respects the mode option", () => {
    const block = makeBaseBlock({ mode: "production" });
    expect(block.mode).toBe("production");
  });

  it("includes rules for JS, CSS, images, SVG, GLSL, fonts", () => {
    const block = makeBaseBlock({ cwd: "/project" });
    const rules = block.module!.rules as RuleSetRule[];
    // 2 JS + 2 CSS + 1 image + 1 SVG + 1 GLSL + 1 font = 8
    expect(rules).toHaveLength(8);
  });

  it("uses publicPath from options", () => {
    const block = makeBaseBlock({ publicPath: "/sub/" });
    expect((block.output as any)!.publicPath).toBe("/sub/");
  });
});

describe("makeResolverBlock", () => {
  it("targets web", () => {
    const block = makeResolverBlock();
    expect(block.target).toBe("web");
  });

  it("includes standard extensions", () => {
    const block = makeResolverBlock();
    expect(block.resolve!.extensions).toContain(".tsx");
    expect(block.resolve!.extensions).toContain(".ts");
  });
});

describe("makeHtmlWebpackPluginBlock", () => {
  it("includes HtmlWebpackPlugin", () => {
    const block = makeHtmlWebpackPluginBlock({ title: "My App" });
    expect(block.plugins).toHaveLength(1);
  });

  it("injects the title", () => {
    const block = makeHtmlWebpackPluginBlock({ title: "Test App" });
    const plugin = block.plugins![0] as any;
    expect(plugin.options.title).toBe("Test App");
  });

  it("ensures trailing slash on publicPath", () => {
    const block = makeHtmlWebpackPluginBlock({
      title: "App",
      publicPath: "/app",
    });
    const plugin = block.plugins![0] as any;
    expect(plugin.options.publicPath).toBe("/app/");
  });

  it("does not explicitly minify by default (plugin uses its own default)", () => {
    const block = makeHtmlWebpackPluginBlock({ title: "App" });
    const plugin = block.plugins![0] as any;
    // When shouldMinify is not set, we do not pass a minify option;
    // HtmlWebpackPlugin defaults to "auto" (minify in production, skip in dev).
    expect(plugin.options.minify).not.toMatchObject({
      collapseWhitespace: true,
    });
  });

  it("minifies when shouldMinify is true", () => {
    const block = makeHtmlWebpackPluginBlock({
      title: "App",
      shouldMinify: true,
    });
    const plugin = block.plugins![0] as any;
    expect(plugin.options.minify).toBeTruthy();
  });
});

describe("makeNodeBlock", () => {
  it("sets __filename and __dirname to true", () => {
    const block = makeNodeBlock() as any;
    expect(block.node.__filename).toBe(true);
    expect(block.node.__dirname).toBe(true);
  });
});

describe("makeResolveLoadersBlock", () => {
  it("includes node_modules by default", () => {
    const block = makeResolveLoadersBlock();
    expect(block.resolveLoader!.modules).toContain("node_modules");
  });

  it("appends additional paths", () => {
    const block = makeResolveLoadersBlock(["/extra/loaders"]);
    expect(block.resolveLoader!.modules).toContain("/extra/loaders");
  });
});

describe("makeLowMemoryBlock", () => {
  it("sets parallelism to 2", () => {
    const block = makeLowMemoryBlock({ filename: "/cfg.js" });
    expect(block.parallelism).toBe(2);
  });

  it("disables devtool", () => {
    const block = makeLowMemoryBlock({ filename: "/cfg.js" });
    expect(block.devtool).toBe(false);
  });

  it("uses filesystem cache", () => {
    const block = makeLowMemoryBlock({ filename: "/cfg.js" });
    expect((block.cache as any)!.type).toBe("filesystem");
  });
});

describe("makeFastBuildBlock", () => {
  it("disables minimization", () => {
    const block = makeFastBuildBlock({ filename: "/cfg.js" });
    expect((block.optimization as any)!.minimize).toBe(false);
  });

  it("sets parallelism to 1", () => {
    const block = makeFastBuildBlock({ filename: "/cfg.js" });
    expect(block.parallelism).toBe(1);
  });
});

describe("makeEsbuildMinificationBlock", () => {
  it("enables minimize", () => {
    const block = makeEsbuildMinificationBlock();
    expect((block.optimization as any)!.minimize).toBe(true);
  });

  it("includes an EsbuildPlugin minimizer", () => {
    const block = makeEsbuildMinificationBlock();
    const minimizers = (block.optimization as any)!.minimizer;
    expect(minimizers).toHaveLength(1);
    expect(minimizers[0].constructor.name).toBe("EsbuildPlugin");
  });
});

describe("makeProdOptimizationsBlock", () => {
  it("disables source maps by default", () => {
    const block = makeProdOptimizationsBlock({ filename: "/cfg.js" });
    expect(block.devtool).toBe(false);
  });

  it("enables source maps when requested", () => {
    const block = makeProdOptimizationsBlock({
      filename: "/cfg.js",
      shouldOutputSourceMaps: true,
    });
    expect(block.devtool).toBe("hidden-source-map");
  });

  it("has framework cache groups (react, router, redux, vendor)", () => {
    const block = makeProdOptimizationsBlock({ filename: "/cfg.js" });
    const groups = (block.optimization as any)!.splitChunks.cacheGroups;
    expect(groups).toHaveProperty("react");
    expect(groups).toHaveProperty("router");
    expect(groups).toHaveProperty("redux");
    expect(groups).toHaveProperty("vendor");
  });

  it("does NOT include company-specific groups by default", () => {
    const block = makeProdOptimizationsBlock({ filename: "/cfg.js" });
    const groups = (block.optimization as any)!.splitChunks.cacheGroups;
    // No company-specific vendor groups by default
    for (const key of Object.keys(groups)) {
      expect(key).not.toMatch(/vendor-custom/i);
    }
  });

  it("merges extraCacheGroups", () => {
    const block = makeProdOptimizationsBlock({
      filename: "/cfg.js",
      extraCacheGroups: {
        fa: {
          test: /[\\/]node_modules[\\/]@fortawesome[\\/]/,
          name: "fa",
          priority: 40,
          reuseExistingChunk: true,
        },
      },
    });
    const groups = (block.optimization as any)!.splitChunks.cacheGroups;
    expect(groups).toHaveProperty("fa");
    expect(groups).toHaveProperty("react"); // framework group still present
  });
});

describe("getCSSModuleLocalIdent", () => {
  it("returns localName unchanged for non-module files", () => {
    const ctx = {
      resourcePath: "/project/src/styles/global.scss",
      rootContext: "/project/src",
    } as any;
    const result = getCSSModuleLocalIdent(ctx, "", "myClass", {});
    expect(result).toBe("myClass");
  });

  it("generates a hashed class name for .module.scss files", () => {
    const ctx = {
      resourcePath: "/project/src/components/Button.module.scss",
      rootContext: "/project/src",
    } as any;
    const result = getCSSModuleLocalIdent(ctx, "[name]__[local]", "root", {});
    // Derives the component name from the file stem…
    expect(result).toMatch(/^Button_root__/);
    // …and is not just the plain localName.
    expect(result).not.toBe("root");
  });

  it("generates a hashed class name for .module.css files (regression)", () => {
    const ctx = {
      resourcePath: "/project/src/components/Button.module.css",
      rootContext: "/project/src",
    } as any;
    const result = getCSSModuleLocalIdent(ctx, "[name]__[local]", "root", {});
    expect(result).toContain("root");
    expect(result).not.toBe("root");
  });

  it("produces the same class name for the same project-relative path (regression)", () => {
    // The output must depend only on the path relative to rootContext, not on
    // the absolute prefix or the machine — two checkouts in different
    // directories must scope a class identically.
    const ctxA = {
      resourcePath: "/home/ci/build/src/components/Button.module.scss",
      rootContext: "/home/ci/build/src",
    } as any;
    const ctxB = {
      resourcePath: "/Users/dev/project/src/components/Button.module.scss",
      rootContext: "/Users/dev/project/src",
    } as any;
    const a = getCSSModuleLocalIdent(ctxA, "[name]__[local]", "root", {});
    const b = getCSSModuleLocalIdent(ctxB, "[name]__[local]", "root", {});
    expect(a).toBe(b);
    expect(a).toMatch(/^Button_root__/);
  });
});

describe("makeJavaScriptRules transpileModules option", () => {
  it("builds the include regex from custom module patterns", () => {
    const [, transpileRule] = makeJavaScriptRules({
      transpileModules: ["my-esm-pkg"],
    });
    const include = String(transpileRule!.include);
    expect(include).toContain("my-esm-pkg");
    expect(include).not.toContain("@visx");
  });

  it("matches Windows-style paths (regression)", () => {
    const [, transpileRule] = makeJavaScriptRules();
    const include = transpileRule!.include as RegExp;
    expect(include.test("C:\\proj\\node_modules\\@visx\\scale\\esm\\index.js")).toBe(true);
    expect(include.test("/proj/node_modules/d3-array/src/index.js")).toBe(true);
  });
});

describe("makeBaseBlock entry option", () => {
  it("defaults to ./src/index.tsx", () => {
    const block = makeBaseBlock();
    expect(block.entry).toEqual({ index: "./src/index.tsx" });
  });

  it("accepts a custom entry", () => {
    const block = makeBaseBlock({ entry: { main: "./src/main.ts" } });
    expect(block.entry).toEqual({ main: "./src/main.ts" });
  });
});

describe("makeSassBlock tokenMap (regression)", () => {
  it("defines TOKENS as valid JSON even with empty-string values", () => {
    const tokenMap = { color: "", nested: { label: "", ok: "yes" } };
    const block = makeSassBlock({ tokenMap });
    const definePlugin = (block.plugins as any[]).find(
      (p) => p?.definitions?.TOKENS != null,
    );
    expect(definePlugin).toBeDefined();
    // The previous `.replaceAll(/""/gi, '"')` corrupted empty strings.
    const roundTripped = JSON.parse(definePlugin.definitions.TOKENS);
    expect(roundTripped).toEqual(tokenMap);
  });
});

describe("makeEnvironmentPluginBlock", () => {
  it("returns no plugins in production mode", () => {
    const block = makeEnvironmentPluginBlock({ mode: "production" });
    expect((block.plugins as any[]).filter(Boolean)).toHaveLength(0);
  });

  it("returns one plugin in development mode", () => {
    const block = makeEnvironmentPluginBlock({ mode: "development" });
    const filtered = (block.plugins as any[]).filter(Boolean);
    expect(filtered).toHaveLength(1);
  });
});
