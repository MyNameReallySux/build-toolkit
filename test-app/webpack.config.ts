/**
 * test-app webpack config — composed entirely from @build-toolkit/webpack-blocks
 * factories. Exercised end-to-end by the `webpack-build` CLI in the e2e test.
 */
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import type { Configuration } from "webpack";
import { merge } from "webpack-merge";
import {
  makeBaseBlock,
  makeSassBlock,
  makeResolverBlock,
  makeHtmlWebpackPluginBlock,
  makeEnvironmentPluginBlock,
  makeResolveLoadersBlock,
  makeProdOptimizationsBlock,
  EnvToWindowPlugin,
} from "@build-toolkit/webpack-blocks";
import { createTokenImporter } from "@build-toolkit/sass-tokens";

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === "production";
const mode = isProd ? ("production" as const) : ("development" as const);

const config: Configuration = merge(
  // Core rules (JS/TS, CSS, images, SVG, GLSL, fonts) + entry/output
  makeBaseBlock({
    mode,
    entry: { index: "./src/index.ts" },
    outputPath: path.resolve(appRoot, "dist"),
    cwd: appRoot,
    publicPath: "/",
    shouldExtractCss: isProd,
    localIdentHashSalt: "test-app",
  }),

  // Sass + YAML design tokens via the @build-toolkit/sass-tokens importer
  makeSassBlock({
    cwd: appRoot,
    shouldExtractCss: isProd,
    localIdentHashSalt: "test-app",
    customImporter: createTokenImporter(),
    tokenMap: { brand: "test-app" },
  }),

  // tsconfig path aliases
  makeResolverBlock({ tsConfigFilePath: path.resolve(appRoot, "tsconfig.json") }),

  // index.html
  makeHtmlWebpackPluginBlock({
    title: "build-toolkit test app",
    shouldMinify: isProd,
  }),

  // env-config.js — dev: regenerate on every compile
  makeEnvironmentPluginBlock({ mode }),
  // prod: run the plugin explicitly so the e2e build also emits env-config.js
  isProd ? { plugins: [EnvToWindowPlugin({ mode })] } : {},

  makeResolveLoadersBlock(),

  isProd
    ? makeProdOptimizationsBlock({
        filename: fileURLToPath(import.meta.url),
        shouldOutputSourceMaps: false,
      })
    : {},
);

export default config;
