export { buildConfig } from "./build-config.js";
export { devConfig } from "./dev-config.js";
export type { BuildOptions, DevOptions, WebpackConfig } from "./types.js";

// Block factories (compose-by-merge style)
export {
  makeJavaScriptRules,
  makeCssRules,
  makeImageRule,
  makeSvgRule,
  makeGlslShaderRule,
  makeFontRule,
  makeBaseBlock,
  makeSassBlock,
  makeResolverBlock,
  makeHtmlWebpackPluginBlock,
  makeEnvironmentPluginBlock,
  makeNodeBlock,
  makeResolveLoadersBlock,
} from "./webpack-blocks.js";
export type {
  MakeJavaScriptRulesOptions,
  MakeCssRulesOptions,
  MakeBaseBlockOptions,
  MakeSassBlockOptions,
  MakeResolverBlockOptions,
  MakeHtmlWebpackPluginBlockOptions,
  MakeEnvironmentPluginBlockOptions,
} from "./webpack-blocks.js";

// Performance / optimisation blocks
export {
  makeLowMemoryBlock,
  makeFastBuildBlock,
  makeEsbuildMinificationBlock,
  makeProdOptimizationsBlock,
} from "./webpack-blocks.perf.js";
export type {
  OptionalCacheGroups,
  MakeProdOptimizationsBlockOptions,
} from "./webpack-blocks.perf.js";

// Utilities
export {
  git,
  getPathToSymlinkedNodeModules,
  getCSSModuleLocalIdent,
  assertBuildRequirements,
} from "./webpack-blocks.utils.js";
export type { AssertBuildRequirementOptions } from "./webpack-blocks.utils.js";

// Env-to-window webpack plugin
export { EnvToWindowPlugin } from "./EnvToWindowPlugin.js";
export type { EnvToWindowPluginOptions } from "./EnvToWindowPlugin.js";
