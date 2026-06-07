import TerserPlugin from 'terser-webpack-plugin';
import Webpack from 'webpack';
import { EsbuildPlugin } from 'esbuild-loader';
import CssMinimizerPlugin from 'css-minimizer-webpack-plugin';


/** Low-memory build */
export function makeLowMemoryBlock(options: {
  filename: string;
}): Webpack.Configuration {
  return {
    parallelism: 2,
    devtool: false,
    cache: {
      type: 'filesystem',
      buildDependencies: { config: [options.filename] },
    },
    optimization: {
      minimize: true,
      minimizer: [
        new TerserPlugin({
          parallel: false,
          extractComments: false,
          terserOptions: {
            compress: {
              passes: 1,
              hoist_props: false,
              hoist_vars: false,
              booleans_as_integers: false,
            },
            mangle: true,
            keep_fnames: false,
          },
        }),
      ],
    },
    resolve: {
      symlinks: false,
      extensions: ['.tsx', '.ts', '.mjs', '.js', '.json'],
    },
    infrastructureLogging: { level: 'error' },
    performance: { hints: false },
  };
}


/** Fast (no-minify) build */
export function makeFastBuildBlock(options: {
  filename: string;
}): Webpack.Configuration {
  return {
    devtool: false,
    parallelism: 1,
    cache: {
      type: 'filesystem',
      buildDependencies: { config: [options.filename] },
    },
    optimization: {
      minimize: false,
    },
  };
}


/** ESBuild minification (replaces Terser) */
export function makeEsbuildMinificationBlock(): Webpack.Configuration {
  return {
    optimization: {
      minimize: true,
      minimizer: [
        new EsbuildPlugin({
          target: 'es2018',
          css: true,
          legalComments: 'none',
        }),
      ],
    },
  };
}


/**
 * Production optimisations
 *
 * Framework-generic cache groups.
 * Apps that need extra groups (icon libraries, 3D, charting, etc.) can pass
 * them via `extraCacheGroups`.
 */
const FRAMEWORK_CACHE_GROUPS: NonNullable<
  Exclude<
    NonNullable<Webpack.Configuration['optimization']>['splitChunks'],
    false | undefined
  >['cacheGroups']
> = {
  react: {
    test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
    name: 'react',
    priority: 80,
    reuseExistingChunk: true,
  },
  router: {
    test: /[\\/]node_modules[\\/](react-router|react-router-dom|history)[\\/]/,
    name: 'router',
    priority: 70,
    reuseExistingChunk: true,
  },
  redux: {
    test: /[\\/]node_modules[\\/](redux|react-redux|redux-saga|reselect)[\\/]/,
    name: 'redux',
    priority: 60,
    reuseExistingChunk: true,
  },
  vendor: {
    test: /[\\/]node_modules[\\/]/,
    name: 'vendor',
    priority: 0,
    reuseExistingChunk: true,
  },
};

export type OptionalCacheGroups = NonNullable<
  Exclude<
    NonNullable<Webpack.Configuration['optimization']>['splitChunks'],
    false | undefined
  >['cacheGroups']
>;

export type MakeProdOptimizationsBlockOptions = {
  filename: string;
  shouldOutputSourceMaps?: boolean;
  /**
   * Additional or override cache groups merged on top of the framework
   * defaults. Higher `priority` values always win.
   */
  extraCacheGroups?: OptionalCacheGroups;
};

export function makeProdOptimizationsBlock(
  options: MakeProdOptimizationsBlockOptions,
): Webpack.Configuration {
  const cacheGroups = {
    ...FRAMEWORK_CACHE_GROUPS,
    ...(options.extraCacheGroups ?? {}),
  };

  return {
    devtool: options.shouldOutputSourceMaps ? 'hidden-source-map' : false,

    cache: {
      type: 'filesystem',
      buildDependencies: { config: [options.filename] },
    },

    optimization: {
      minimize: true,
      minimizer: [
        new EsbuildPlugin({
          target: 'es2018',
          legalComments: 'none',
          css: true,
          pure: ['invariant', 'invariantDefined', 'warning'],
        }),
        new CssMinimizerPlugin(),
      ],
      splitChunks: {
        chunks: 'all',
        maxInitialRequests: 25,
        minSize: 0,
        enforceSizeThreshold: 120 * 1024,
        cacheGroups,
      },
      runtimeChunk: 'single',
      moduleIds: 'deterministic',
      chunkIds: 'deterministic',
      providedExports: true,
      removeAvailableModules: true,
      usedExports: true,
    },

    resolve: {
      symlinks: true,
      extensions: ['.tsx', '.ts', '.mjs', '.js', '.json'],
    },

    performance: { hints: false },
    parallelism: 2,

    snapshot: {
      immutablePaths: [/\/\.local\/share\/pnpm/],
    },
  };
}
