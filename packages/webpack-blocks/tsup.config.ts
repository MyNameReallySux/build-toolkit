import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    "index": "src/index.ts",
    "bin/webpack-build": "src/bin/webpack-build.ts",
    "bin/webpack-dev": "src/bin/webpack-dev.ts",
  },
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "node20",
  external: [
    "webpack",
    "webpack-dev-server",
    // Optional loader peers — consumers install what they need
    "esbuild-loader",
    "mini-css-extract-plugin",
    "css-minimizer-webpack-plugin",
    "terser-webpack-plugin",
    "tsconfig-paths-webpack-plugin",
    "loader-utils",
    "@svgr/webpack",
    "ts-shader-loader",
    "style-loader",
    "css-loader",
    "sass-loader",
    "path-browserify",
  ],
});
