# @build-toolkit/webpack-blocks

Composable webpack configuration blocks. Each `make*` factory returns a plain
`webpack.Configuration` fragment. Merge them with `webpack-merge` to build a
complete config — no magic, no hidden convention.

## Philosophy

Each block owns one concern. A `makeBaseBlock` knows about entry/output/loaders.
`makeSassBlock` adds Sass rules. `makeProdOptimizationsBlock` adds split-chunks
and minifiers. You pick what you need; unused blocks cost nothing.

The `buildConfig` / `devConfig` high-level helpers exist for projects that want
a quick sensible default without composing manually. They wrap the blocks
internally.

---

## Installation

```sh
pnpm add @build-toolkit/webpack-blocks webpack webpack-dev-server
# Loader peers (install what you actually use):
pnpm add -D esbuild-loader mini-css-extract-plugin css-minimizer-webpack-plugin \
            terser-webpack-plugin tsconfig-paths-webpack-plugin loader-utils
```

---

## Compose-by-merge example

```ts
// webpack.config.ts
import { merge } from 'webpack-merge';
import {
  makeBaseBlock,
  makeSassBlock,
  makeResolverBlock,
  makeHtmlWebpackPluginBlock,
  makeEnvironmentPluginBlock,
  makeResolveLoadersBlock,
  makeProdOptimizationsBlock,
} from '@build-toolkit/webpack-blocks';

const isProd = process.env.NODE_ENV === 'production';

export default merge(
  // ── Core rules (JS/TS, CSS, image, SVG, GLSL, fonts) ──────────────────
  makeBaseBlock({
    mode: isProd ? 'production' : 'development',
    outputPath: new URL('dist', import.meta.url).pathname,
    publicPath: process.env.PUBLIC_URL ?? '/',
    cwd: new URL('.', import.meta.url).pathname,
    shouldExtractCss: isProd,
    localIdentHashSalt: 'my-app',   // <-- replace with something unique
  }),

  // ── Sass + token support ───────────────────────────────────────────────
  makeSassBlock({
    cwd: new URL('.', import.meta.url).pathname,
    shouldExtractCss: isProd,
    localIdentHashSalt: 'my-app',
    // Pass your token importer if you have one:
    // customImporter: myTokenImporter,
    // tokenMap: buildTokenMap('./src/tokens'),
  }),

  // ── TypeScript path aliases ────────────────────────────────────────────
  makeResolverBlock({ tsConfigFilePath: './tsconfig.json' }),

  // ── index.html generation ─────────────────────────────────────────────
  makeHtmlWebpackPluginBlock({
    title: 'My Application',          // <-- required; no default
    templateFilename: './src/html/index.ejs',
    shouldMinify: isProd,
  }),

  // ── env-config.js for runtime env vars ────────────────────────────────
  makeEnvironmentPluginBlock({ mode: isProd ? 'production' : 'development' }),

  // ── Loader resolution (helpful for pnpm / monorepos) ──────────────────
  makeResolveLoadersBlock(),

  // ── Production-only optimisations ─────────────────────────────────────
  isProd
    ? makeProdOptimizationsBlock({
        filename: new URL('webpack.config.ts', import.meta.url).pathname,
        shouldOutputSourceMaps: false,
        // Add project-specific cache groups on top of the framework defaults:
        extraCacheGroups: {
          fa: {
            test: /[\\/]node_modules[\\/]@fortawesome[\\/]/,
            name: 'fa',
            priority: 40,
            reuseExistingChunk: true,
          },
          three: {
            test: /[\\/]node_modules[\\/]three[\\/]/,
            name: 'three',
            priority: 30,
            reuseExistingChunk: true,
          },
        },
      })
    : {},
);
```

---

## Block reference

| Factory | Purpose |
|---|---|
| `makeJavaScriptRules(opts?)` | esbuild-loader for TS/JS; `transpileModules` option for ESM-only packages (default `@visx` / `d3-*`) |
| `makeCssRules(opts)` | Plain CSS + CSS Modules with deterministic hash; `localIdentHashSalt` option (default `'app'`) |
| `makeImageRule()` | `asset/resource` for png/jpg/gif |
| `makeSvgRule()` | `@svgr/webpack` — SVG as React components |
| `makeGlslShaderRule()` | `ts-shader-loader` for GLSL/vert/frag |
| `makeFontRule()` | `asset/resource` for woff/woff2/eot/ttf/otf |
| `makeBaseBlock(opts)` | Combines all rule factories; configurable `entry` (default `./src/index.tsx`), `output`, `mode`, `transpileModules` |
| `makeSassBlock(opts)` | Sass + CSS Modules rules; optional `customImporter` + `tokenMap` → `DefinePlugin` |
| `makeResolverBlock(opts)` | `tsconfig-paths-webpack-plugin`, standard `extensions`, `path-browserify` fallback |
| `makeHtmlWebpackPluginBlock(opts)` | `html-webpack-plugin`; `title` is **required** |
| `makeEnvironmentPluginBlock(opts)` | Adds `EnvToWindowPlugin` in non-production; no-ops in production |
| `makeNodeBlock()` | Sets `node.__filename` / `node.__dirname` |
| `makeResolveLoadersBlock(paths?)` | `resolveLoader.modules` for monorepo / pnpm hoisting |
| `makeLowMemoryBlock(opts)` | Single-threaded Terser, filesystem cache, reduced parallelism |
| `makeFastBuildBlock(opts)` | Disables minification entirely — fastest cold build |
| `makeEsbuildMinificationBlock()` | Swaps Terser for esbuild minimizer |
| `makeProdOptimizationsBlock(opts)` | Full prod split-chunks, esbuild + CSS minimizers, deterministic IDs; `extraCacheGroups` param |

---

## CLI bins

```sh
# One-shot production build (auto-discovers webpack.config.{ts,js,mjs,cjs})
webpack-build

# With an explicit config
webpack-build --config path/to/webpack.config.ts

# Dev server
webpack-dev
webpack-dev --config path/to/webpack.config.ts --required-file src/index.tsx
```

Both bins drive the webpack / webpack-dev-server **Node API** directly —
`webpack-cli` is not required. TypeScript configs are loaded via `jiti` v2+
(`pnpm add -D jiti`); JS configs (`.js`/`.mjs`/`.cjs`) need no extra installs.
