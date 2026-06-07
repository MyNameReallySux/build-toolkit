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

/** JavaScript / TypeScript rules */
export function makeJavaScriptRules(): Webpack.RuleSetRule[] {
  /** Packages inside node_modules that need transpiling (e.g. ESM-only). */
  const TRANSPILE_MODULES = ["@visx", "d3-.*"];
  // [\\/] — match both POSIX and Windows path separators.
  const nodeModulesTranspile = new RegExp(
    `node_modules[\\\\/](?:${TRANSPILE_MODULES.join("|")})[\\\\/]`,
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

/** Base block */
export type MakeBaseBlockOptions = {
  mode: "development" | "production";
  outputPath: string;
  outputFilename: string;
  assetModuleFilename: string;
  cwd: string;
  publicPath: string;
  shouldExtractCss?: boolean;
  localIdentHashSalt?: string;
};

export function makeBaseBlock(
  options: Partial<MakeBaseBlockOptions> = {},
): Webpack.Configuration {
  const {
    mode = "development",
    outputPath = path.resolve(_dirname, "dist"),
    outputFilename = "assets/[name].js",
    assetModuleFilename = "assets/[name].[hash][ext][query]",
    cwd = _dirname,
    publicPath = _defaultPublicPath,
    shouldExtractCss = false,
    localIdentHashSalt = "app",
  } = options;

  return {
    mode,
    entry: { index: "./src/index.tsx" },
    output: {
      path: outputPath,
      filename: outputFilename,
      assetModuleFilename,
      clean: true,
      publicPath,
    },
    module: {
      rules: [
        ...makeJavaScriptRules(),
        ...makeCssRules({ cwd, publicPath, shouldExtractCss, localIdentHashSalt }),
        makeImageRule(),
        makeSvgRule(),
        makeGlslShaderRule(),
        makeFontRule(),
      ],
    },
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
    options: { sassOptions },
  };

  const cssModuleOptions = {
    mode: "local",
    getLocalIdent: getCSSModuleLocalIdent,
    localIdentContext: path.resolve(cwd, "src"),
    localIdentHashSalt,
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

/** EnvironmentPlugin block */
export type MakeEnvironmentPluginBlockOptions = {
  mode: "development" | "production";
  cwd: string;
};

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
