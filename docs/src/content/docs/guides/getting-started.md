---
title: Getting Started
description: Install the build-toolkit packages and run your first webpack build.
---

`build-toolkit` is a monorepo of three npm packages that work alone or together:

| Package | Purpose |
|---|---|
| `@build-toolkit/webpack-blocks` | Composable webpack config fragments + `webpack-build` / `webpack-dev` CLIs |
| `@build-toolkit/env` | Dotenv loading, client-env filtering, `window._env_` runtime injection |
| `@build-toolkit/sass-tokens` | YAML design tokens as SCSS maps via a Sass importer |

## Installation

```sh
# The webpack toolkit (peer deps: install the loaders you actually use)
pnpm add -D @build-toolkit/webpack-blocks webpack webpack-dev-server jiti \
            esbuild-loader style-loader css-loader

# Env helpers
pnpm add @build-toolkit/env

# Sass tokens (needs sass + sass-loader if used through webpack)
pnpm add -D @build-toolkit/sass-tokens sass sass-loader
```

:::note
`jiti` is only needed if your `webpack.config` is TypeScript. Plain
`.js` / `.mjs` / `.cjs` configs work without it.
:::

## Your first config

Create `webpack.config.ts` in your project root:

```ts
// webpack.config.ts
import { merge } from "webpack-merge";
import {
  makeBaseBlock,
  makeHtmlWebpackPluginBlock,
} from "@build-toolkit/webpack-blocks";

const isProd = process.env.NODE_ENV === "production";

export default merge(
  makeBaseBlock({
    mode: isProd ? "production" : "development",
    entry: { index: "./src/index.ts" },
    cwd: process.cwd(),
    publicPath: "/",
    shouldExtractCss: isProd,
  }),
  makeHtmlWebpackPluginBlock({
    title: "My App",
    templateFilename: "./src/html/index.ejs",
  }),
);
```

Then build and serve:

```sh
# Production build → dist/
pnpm exec webpack-build

# Dev server with HMR
pnpm exec webpack-dev
```

The CLIs auto-discover `webpack.config.{ts,js,mjs,cjs}` from the current
directory and drive the webpack Node API directly — `webpack-cli` is not
required.

## Next steps

- [Webpack Blocks](/guides/webpack-blocks/) — the full block catalogue and composition patterns
- [Env & Runtime Config](/guides/env/) — `window._env_` injection so env changes don't require rebuilds
- [Sass Design Tokens](/guides/sass-tokens/) — YAML tokens as SCSS maps

## Working example

The repository's [`test-app`](https://github.com/MyNameReallySux/build-toolkit/tree/main/test-app)
is a complete, continuously-tested project wired up with all three packages —
use it as a reference implementation.
