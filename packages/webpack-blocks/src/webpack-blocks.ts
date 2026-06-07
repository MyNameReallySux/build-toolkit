import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import Webpack from "webpack";
import HtmlWebpackPlugin from "html-webpack-plugin";
import { TsconfigPathsPlugin } from "tsconfig-paths-webpack-plugin";
import MiniCssExtractPlugin from "mini-css-extract-plugin";
import type { Configuration as DevServerConfiguration } from "webpack-dev-server";
import { ensureSlash } from "@build-toolkit/env";

import { getCSSModuleLocalIdent } from "./webpack-blocks.utils.js";
import { EnvToWindowPlugin } from "./EnvToWindowPlugin.js";

const _filename: string = fileURLToPath(import.meta.url);
const _dirname: string = path.dirname(_filename);
const _defaultPublicPath: string = ensureSlash(
  process.env["PUBLIC_URL"] ?? "/",
  true,
);

/** Options for {@link makeJavaScriptRules}. */
export type MakeJavaScriptRulesOptions = {
  /**
   * Package name patterns inside `node_modules` that need transpiling
   * (e.g. ESM-only packages shipping modern syntax). Each entry is a regex
   * source fragment matched against the resource path.
   *
   * Defaults to `["@visx", "d3-.*"]`.
   */
  transpileModules?: string[];
};

/**
 * esbuild-loader rules for `.js/.jsx/.ts/.tsx` sources plus a transpile rule
 * for the `node_modules` packages listed in
 * {@link MakeJavaScriptRulesOptions.transpileModules}.
 */
export function makeJavaScriptRules(
  options: MakeJavaScriptRulesOptions = {},
): Webpack.RuleSetRule[] {
  const { transpileModules = ["@visx", "d3-.*"] } = options;
  // [\\/] — match both POSIX and Windows path separators.
  const nodeModulesTranspile = new RegExp(
    `node_modules[\\\\/](?:${transpileModules.join("|")})[\\\\/]`,
  );

  return [
    {
      test: /\.[jt]sx?$/,
      exclude: /node_modules/i,
      loader: "esbuild-loader",
    },
    {
      test: /\.m?js$/,
      include: nodeModulesTranspile,
      resolve: { fullySpecified: false },
      use: [
        {
          loader: "esbuild-loader",
          options: { loader: "js", target: "es2018" },
        },
      ],
    },
  ];
}

/** CSS rules */
export type MakeCssRulesOptions = {
  cwd: string;
  publicPath?: string;
  shouldExtractCss?: boolean;
  /** Salt for CSS-module hashing. Defaults to `'app'`. */
  localIdentHashSalt?: string;
};

export function makeCssRules(
  options: Partial<MakeCssRulesOptions> = {},
): Webpack.RuleSetRule[] {
  const {
    cwd = _dirname,
    publicPath = _defaultPublicPath,
    shouldExtractCss = false,
    localIdentHashSalt = "app",
  } = options;

  const styleLoader = shouldExtractCss
    ? { loader: MiniCssExtractPlugin.loader, options: { publicPath } }
    : "style-loader";

  return [
    {
      test: /\.css$/i,
      exclude: /\.module\.css$/i,
      use: [styleLoader, "css-loader"],
    },
    {
      test: /\.module\.css$/i,
      exclude: /node_modules/i,
      use: [
        styleLoader,
        {
          loader: "css-loader",
          options: {
            modules: {
              mode: "local",
              getLocalIdent: getCSSModuleLocalIdent,
              localIdentContext: path.resolve(cwd, "src"),
              localIdentHashSalt,
              // Keep the `import styles from "x.module.css"` contract on
              // css-loader v7+ (which flipped the default to named exports).
              namedExport: false,
              exportLocalsConvention: "as-is",
            },
          },
        },
      ],
    },
  ];
}

/** Image / font / shader rules */
export function makeImageRule(): Webpack.RuleSetRule {
  return {
    test: /\.(png|jpg|jpeg|gif)$/i,
    type: "asset/resource",
    generator: { filename: "assets/images/[name].[hash][ext][query]" },
  };
}

export function makeSvgRule(): Webpack.RuleSetRule {
  return {
    test: /\.svg$/i,
    issuer: /\.[jt]sx?$/,
    use: [
      {
        loader: "@svgr/webpack",
        options: { typescript: true, svgo: false },
      },
    ],
  };
}

export function makeGlslShaderRule(): Webpack.RuleSetRule {
  return {
    test: /\.(glsl|vert|frag)$/,
    loader: "ts-shader-loader",
  };
}

export function makeFontRule(): Webpack.RuleSetRule {
  return {
    test: /\.(woff|woff2|eot|ttf|otf)$/i,
    type: "asset/resource",
    generator: { filename: "assets/fonts/[name][ext][query]" },
  };
}

/** Options for {@link makeBaseBlock}. */
export type MakeBaseBlockOptions = {
  mode: "development" | "production";
  /** Webpack `entry`. Defaults to `{ index: "./src/index.tsx" }`. */
  entry: Webpack.Configuration["entry"];
  outputPath: string;
  outputFilename: string;
  assetModuleFilename: string;
  cwd: string;
  publicPath: string;
  shouldExtractCss?: boolean;
  localIdentHashSalt?: string;
  /** Forwarded to {@link makeJavaScriptRules}. */
  transpileModules?: string[];
};

/**
 * The core block: entry, output, and the standard rule set
 * (JS/TS, CSS, images, SVG, GLSL, fonts).
 */
export function makeBaseBlock(
  options: Partial<MakeBaseBlockOptions> = {},
): Webpack.Configuration {
  const {
    mode = "development",
    entry = { index: "./src/index.tsx" },
    outputPath = path.resolve(_dirname, "dist"),
    outputFilename = "assets/[name].js",
    assetModuleFilename = "assets/[name].[hash][ext][query]",
    cwd = _dirname,
    publicPath = _defaultPublicPath,
    shouldExtractCss = false,
    localIdentHashSalt = "app",
    transpileModules,
  } = options;

  return {
    mode,
    entry,
    output: {
      path: outputPath,
      filename: outputFilename,
      assetModuleFilename,
      clean: true,
      publicPath,
    },
    module: {
      rules: [
        ...makeJavaScriptRules(
          transpileModules != null ? { transpileModules } : {},
        ),
        ...makeCssRules({ cwd, publicPath, shouldExtractCss, localIdentHashSalt }),
        makeImageRule(),
        makeSvgRule(),
        makeGlslShaderRule(),
        makeFontRule(),
      ],
    },
    // The MiniCssExtractPlugin *loader* (added by makeCssRules/makeSassBlock)
    // requires the plugin instance to be registered exactly once.
    plugins: shouldExtractCss
      ? [new MiniCssExtractPlugin({ filename: "assets/[name].css" })]
      : [],
  };
}

/** Sass block */
export type MakeSassBlockOptions = {
  nodeModulesPath: string;
  sassPath: string;
  tokensPath: string;
  cwd: string;
  publicPath: string;
  shouldExtractCss?: boolean;
  localIdentHashSalt?: string;
  /**
   * A sass-importer compatible with `sass-loader`'s `sassOptions.importer`.
   * When omitted, no custom importer is registered.
   */
  customImporter?: unknown;
  /**
   * sass-loader `api` option. Legacy importer functions (like the one from
   * `@build-toolkit/sass-tokens`) only work with the `"legacy"` API, so this
   * defaults to `"legacy"` whenever `customImporter` is provided; otherwise
   * the loader's own default is used.
   */
  api?: "legacy" | "modern" | "modern-compiler";
  /**
   * Arbitrary token map to expose as the `TOKENS` global via DefinePlugin.
   * When omitted, no DefinePlugin is added.
   */
  tokenMap?: Record<string, unknown>;
};

export function makeSassBlock(
  options: Partial<MakeSassBlockOptions> = {},
): Webpack.Configuration {
  const {
    nodeModulesPath = "./node_modules",
    sassPath = "./src/sass",
    tokensPath = "./src/tokens",
    cwd = _dirname,
    publicPath = _defaultPublicPath,
    shouldExtractCss = false,
    localIdentHashSalt = "app",
    customImporter,
    api = customImporter != null ? "legacy" : undefined,
    tokenMap,
  } = options;

  const styleLoader = shouldExtractCss
    ? { loader: MiniCssExtractPlugin.loader, options: { publicPath } }
    : "style-loader";

  const sassOptions: Record<string, unknown> = {
    includePaths: [nodeModulesPath, sassPath, tokensPath],
  };
  if (customImporter != null) {
    sassOptions["importer"] = [customImporter];
  }

  const sassLoaderEntry = {
    loader: "sass-loader",
    options: {
      sassOptions,
      ...(api != null ? { api } : {}),
    },
  };

  const cssModuleOptions = {
    mode: "local",
    getLocalIdent: getCSSModuleLocalIdent,
    localIdentContext: path.resolve(cwd, "src"),
    localIdentHashSalt,
    // Keep the `import styles from "x.module.scss"` contract on
    // css-loader v7+ (which flipped the default to named exports).
    namedExport: false,
    exportLocalsConvention: "as-is" as const,
  };

  const plugins: Webpack.WebpackPluginInstance[] = [];
  if (tokenMap != null) {
    plugins.push(
      new Webpack.DefinePlugin({
        TOKENS: JSON.stringify(tokenMap),
      }),
    );
  }

  return {
    module: {
      rules: [
        {
          test: /\.s[ac]ss$/i,
          exclude: /\.module\.s[ac]ss/i,
          use: [styleLoader, "css-loader", sassLoaderEntry],
        },
        {
          test: /\.module\.s[ac]ss$/i,
          exclude: /node_modules/i,
          use: [
            styleLoader,
            {
              loader: "css-loader",
              options: { modules: cssModuleOptions },
            },
            sassLoaderEntry,
          ],
        },
      ],
    },
    plugins,
  };
}

/** Resolver block */
export type MakeResolverBlockOptions = {
  tsConfigFilePath: string;
};

export function makeResolverBlock(
  options: Partial<MakeResolverBlockOptions> = {},
): Webpack.Configuration {
  const { tsConfigFilePath = "./tsconfig.json" } = options;

  return {
    target: "web",
    resolve: {
      extensions: [".js", ".ts", ".jsx", ".tsx", ".json"],
      mainFields: ["browser", "module", "main"],
      plugins: [new TsconfigPathsPlugin({ configFile: tsConfigFilePath })],
      fallback: {
        path: (() => {
          try {
            // This file ships as ESM — `require` only exists via createRequire.
            return createRequire(import.meta.url).resolve("path-browserify");
          } catch {
            return false; // webpack will skip the fallback when false
          }
        })(),
      },
    },
  };
}

/** HtmlWebpackPlugin block */
export type MakeHtmlWebpackPluginBlockOptions = {
  /** Page <title>. Required — no hardcoded default. */
  title: string;
  templateFilename: string;
  publicPath: string;
  shouldMinify?: boolean;
};

export function makeHtmlWebpackPluginBlock(
  options: Partial<MakeHtmlWebpackPluginBlockOptions> & { title: string },
): Webpack.Configuration {
  const {
    title,
    templateFilename = "./src/html/index.ejs",
    publicPath = _defaultPublicPath,
    shouldMinify = false,
  } = options;

  const sanitizedPublicPath = ensureSlash(publicPath, true);

  return {
    plugins: [
      new HtmlWebpackPlugin({
        inject: "body",
        scriptLoading: "defer",
        chunks: ["index"],
        title,
        filename: "index.html",
        template: templateFilename,
        publicPath: sanitizedPublicPath,
        ...(shouldMinify
          ? {
              minify: {
                collapseWhitespace: true,
                removeComments: true,
                removeRedundantAttributes: true,
                useShortDoctype: true,
                removeEmptyAttributes: true,
                removeStyleLinkTypeAttributes: true,
                keepClosingSlash: true,
                minifyCSS: true,
                minifyJS: true,
              },
            }
          : {}),
      }),
    ],
  };
}

/** Options for {@link makeEnvironmentPluginBlock}. */
export type MakeEnvironmentPluginBlockOptions = {
  mode: "development" | "production";
};

/**
 * Adds {@link EnvToWindowPlugin} in non-production builds so `env-config.js`
 * regenerates on every dev compile. No-ops in production — run the
 * `gen-env-config` CLI (from `@build-toolkit/env`) at deploy time instead.
 */
export function makeEnvironmentPluginBlock(
  options: Partial<MakeEnvironmentPluginBlockOptions> = {},
): Webpack.Configuration {
  const { mode = "development" } = options;

  return {
    plugins: [
      mode !== "production" &&
      EnvToWindowPlugin({ mode, outputFile: "env-config.js" }),
    ].filter(Boolean) as Webpack.WebpackPluginInstance[],
  };
}

/** Node globals block */
export function makeNodeBlock(): DevServerConfiguration & Webpack.Configuration {
  return {
    node: {
      __filename: true,
      __dirname: true,
    },
  };
}

/** ResolveLoaders block */
export function makeResolveLoadersBlock(
  additionalModulePaths: string[] = [],
): Webpack.Configuration {
  return {
    resolveLoader: {
      modules: ["node_modules", ...additionalModulePaths],
      symlinks: true,
    },
  };
}
