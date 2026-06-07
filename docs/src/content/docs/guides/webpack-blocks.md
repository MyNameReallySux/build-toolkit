---
title: Webpack Blocks
description: Composable webpack configuration fragments merged with webpack-merge.
---

Every factory in `@build-toolkit/webpack-blocks` returns a plain
`webpack.Configuration` fragment. You compose exactly the blocks you need
with [`webpack-merge`](https://github.com/survivejs/webpack-merge) — no
hidden convention, no megaconfig.

## Composition example

```ts
// webpack.config.ts
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { merge } from "webpack-merge";
import {
  makeBaseBlock,
  makeSassBlock,
  makeResolverBlock,
  makeHtmlWebpackPluginBlock,
  makeEnvironmentPluginBlock,
  makeResolveLoadersBlock,
  makeProdOptimizationsBlock,
} from "@build-toolkit/webpack-blocks";
import { createTokenImporter } from "@build-toolkit/sass-tokens";

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === "production";
const mode = isProd ? ("production" as const) : ("development" as const);

export default merge(
  makeBaseBlock({
    mode,
    entry: { index: "./src/index.ts" },
    cwd: appRoot,
    publicPath: "/",
    shouldExtractCss: isProd,
    localIdentHashSalt: "my-app",
  }),
  makeSassBlock({
    cwd: appRoot,
    shouldExtractCss: isProd,
    customImporter: createTokenImporter(),
  }),
  makeResolverBlock({ tsConfigFilePath: "./tsconfig.json" }),
  makeHtmlWebpackPluginBlock({ title: "My App", shouldMinify: isProd }),
  makeEnvironmentPluginBlock({ mode }),
  makeResolveLoadersBlock(),
  isProd
    ? makeProdOptimizationsBlock({ filename: fileURLToPath(import.meta.url) })
    : {},
);
```

## Block catalogue

| Factory | Concern |
|---|---|
| `makeJavaScriptRules(opts?)` | esbuild-loader for TS/JS; `transpileModules` for ESM-only packages |
| `makeCssRules(opts)` | Plain CSS + CSS modules with deterministic, cross-platform hashing |
| `makeImageRule()` / `makeFontRule()` | `asset/resource` with stable asset paths |
| `makeSvgRule()` | SVG as React components via `@svgr/webpack` |
| `makeGlslShaderRule()` | GLSL/vert/frag via `ts-shader-loader` |
| `makeBaseBlock(opts)` | Entry, output, and all the rules above in one block |
| `makeSassBlock(opts)` | Sass + CSS modules; YAML token importer + `TOKENS` DefinePlugin |
| `makeResolverBlock(opts)` | tsconfig path aliases, extension list, browser field order |
| `makeHtmlWebpackPluginBlock(opts)` | `index.html` generation (`title` is required) |
| `makeEnvironmentPluginBlock(opts)` | Dev-time `env-config.js` regeneration |
| `makeNodeBlock()` | `__filename` / `__dirname` shims |
| `makeResolveLoadersBlock(paths?)` | Loader resolution for pnpm / monorepos |
| `makeLowMemoryBlock(opts)` | CI-friendly: single-threaded minify, FS cache |
| `makeFastBuildBlock(opts)` | No minification — fastest cold build |
| `makeEsbuildMinificationBlock()` | Swap Terser for esbuild minification |
| `makeProdOptimizationsBlock(opts)` | Split chunks, esbuild + CSS minimizers, deterministic IDs |

See the [API reference](/api/webpack-blocks/readme/) for every option.

## CSS modules

Both `makeCssRules` and `makeSassBlock` scope `*.module.css` /
`*.module.s[ac]ss` class names with a deterministic hash that is stable
across operating systems, salted by `localIdentHashSalt` — set a unique salt
per app to avoid collisions in micro-frontend setups. The classic
`import styles from "./x.module.scss"` default-import contract is preserved
through css-loader v7.

## The CLIs

```sh
webpack-build [--config <path>] [--pkg <path>]
webpack-dev   [--config <path>] [--required-file <path>...]
```

Both auto-discover `webpack.config.{ts,js,mjs,cjs}`, load TypeScript configs
through `jiti` (v2+), and drive the webpack / webpack-dev-server **Node API**
directly — `webpack-cli` is not required. `NODE_ENV` defaults to
`production` / `development` respectively.

## Production split-chunks

`makeProdOptimizationsBlock` ships framework-generic cache groups (react,
router, redux, vendor). Extend with your own:

```ts
makeProdOptimizationsBlock({
  filename: fileURLToPath(import.meta.url),
  extraCacheGroups: {
    three: {
      test: /[\\/]node_modules[\\/]three[\\/]/,
      name: "three",
      priority: 30,
      reuseExistingChunk: true,
    },
  },
});
```
