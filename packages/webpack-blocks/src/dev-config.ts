import { resolve } from "node:path";
import HtmlWebpackPlugin from "html-webpack-plugin";
import { merge } from "webpack-merge";
import type { DevOptions, WebpackConfig } from "./types.js";

/**
 * Produce a development-mode webpack configuration suitable for
 * webpack-dev-server. The `devServer` field is populated but webpack itself
 * ignores it — only webpack-dev-server reads it.
 */
export function devConfig(options: DevOptions): WebpackConfig {
  const {
    root,
    template,
    publicPath = "/",
    sourceMaps = true,
    port = 3000,
    host,
    open = false,
    proxy = {},
    extra = {},
  } = options;

  const proxyEntries = Object.entries(proxy).map(([context, target]) => ({
    context: [context],
    target,
    changeOrigin: true,
  }));

  const base: WebpackConfig = {
    mode: "development",
    context: root,
    output: {
      path: resolve(root, "dist"),
      filename: "static/js/[name].bundle.js",
      publicPath,
    },
    devtool: sourceMaps ? "eval-source-map" : false,
    plugins: [
      ...(template != null
        ? [new HtmlWebpackPlugin({ template, inject: true })]
        : []),
    ],
    devServer: {
      port,
      ...(host != null ? { host } : {}),
      open,
      hot: true,
      historyApiFallback: true,
      proxy: proxyEntries,
      client: {
        overlay: { errors: true, warnings: false },
      },
    },
    stats: "minimal",
  };

  return merge(base, extra);
}
