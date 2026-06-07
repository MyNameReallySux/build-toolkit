import type { Configuration } from "webpack";

export type WebpackConfig = Configuration;

export interface BuildOptions {
  /** Absolute path to the project root. */
  root: string;
  /** Absolute path to the HTML template. */
  template?: string;
  /** Public URL prefix. Default: `"/"`. */
  publicPath?: string;
  /** Whether to emit source maps. Default: `true` in dev, `false` in prod. */
  sourceMaps?: boolean;
  /** Additional webpack config to merge in last. */
  extra?: WebpackConfig;
}

export interface DevOptions extends BuildOptions {
  /** Dev server port. Default: `3000`. */
  port?: number;
  /** Proxy target for API requests. */
  proxy?: Record<string, string>;
}
