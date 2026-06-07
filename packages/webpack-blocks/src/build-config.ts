import { resolve } from "node:path";
import HtmlWebpackPlugin from "html-webpack-plugin";
import { merge } from "webpack-merge";
import type { BuildOptions, WebpackConfig } from "./types.js";

/**
 * Produce a production-mode webpack configuration.
 * Caller is responsible for adding loaders (ts-loader, css-loader, etc.).
 */
export function buildConfig(options: BuildOptions): WebpackConfig {
  const {
    root,
    template,
    publicPath = "/",
    sourceMaps = false,
    extra = {},
  } = options;

  const base: WebpackConfig = {
    mode: "production",
    context: root,
    output: {
      path: resolve(root, "dist"),
      filename: "static/js/[name].[contenthash:8].js",
      chunkFilename: "static/js/[name].[contenthash:8].chunk.js",
      publicPath,
      clean: true,
    },
    devtool: sourceMaps ? "source-map" : false,
    optimization: {
      splitChunks: {
        chunks: "all",
      },
      runtimeChunk: "single",
    },
    plugins: [
      ...(template != null
        ? [
            new HtmlWebpackPlugin({
              template,
              inject: true,
              minify: {
                removeComments: true,
                collapseWhitespace: true,
                removeRedundantAttributes: true,
                useShortDoctype: true,
                removeEmptyAttributes: true,
                removeStyleLinkTypeAttributes: true,
                keepClosingSlash: true,
                minifyJS: true,
                minifyCSS: true,
                minifyURLs: true,
              },
            }),
          ]
        : []),
    ],
    stats: "errors-warnings",
  };

  return merge(base, extra);
}
