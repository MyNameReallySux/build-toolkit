// ─── Types ────────────────────────────────────────────────────────────────────
export type {
  StringOrNumber,
  Key,
  Id,
  PrimitiveValue,
  PrimitiveValueOrDate,
  EmptyString,
  Lambda,
  Pair,
  Entry,
  KeyValue,
  ObjectMap,
  DoubleObjectMap,
  Dictionary,
  DoubleDictionary,
  KeyedTypeMap,
  KeyedTypeDictionary,
  Optional,
  Without,
  PartialBy,
  Options,
  Changes,
  NonNullableFields,
  DeepPartial,
  DeepOptions,
  EnvConfig,
  LoadEnvOptions,
  ReadAndValidateEnvironmentOptions,
  GetClientEnvironmentOptions,
} from "./types.js";

// ─── Type guards ──────────────────────────────────────────────────────────────
export {
  isNull,
  isUndefined,
  isString,
  isEmptyString,
  isNumber,
  isBoolean,
  isObject,
  isArray,
  isFunction,
  isPresent,
  isDefined,
  isEntryDefined,
  isEntryDefinedAndHasValue,
  isNonNull,
  isValued,
} from "./type-guards.js";

// ─── Path / URL / dotenv utilities (synchronous) ──────────────────────────────
export {
  ensureSlash,
  removeEndingSlash,
  joinWithSlashes,
  joinUrls,
  filterBoolean,
  formatExtension,
  filterNodePath,
  getPublicUrl,
  getPublicPath,
  getServedPath,
  getNodeModulePaths,
  readDotenvFiles,
  extractProperty,
  extractPropertyIfExists,
  extractProperties,
  hasSourceControl,
  isInGitRepository,
  isInMercurialRepository,
  shouldIgnoreError,
  throwOnUnhandledErrors,
  verifyRequiredFilesExist,
  checkRequiredFiles,
} from "./functions.js";

// ─── Async dotenv helpers ─────────────────────────────────────────────────────
export {
  findDotEnvFile,
  readDotEnvFile,
  filterOutEmptyStrings,
  extractEnvironmentVariables,
} from "./dot-env.js";
export type { NodeEnv } from "./dot-env.js";

// ─── Env-config writer ────────────────────────────────────────────────────────
export {
  serializeEnvToJsAssignment,
  writeEnvConfigJsToPublicDir,
} from "./writer.js";
export type { WriteEnvConfigOptions } from "./writer.js";

// ─── Core env helpers ─────────────────────────────────────────────────────────
export {
  readAndValidateEnvironment,
  getClientEnvironment,
} from "./env.js";
export type { ClientEnvironment } from "./env.js";

// ─── Non-mutating env loader ──────────────────────────────────────────────────
export { loadEnv } from "./load-env.js";

// ─── CLI orchestrator ─────────────────────────────────────────────────────────
export { createEnvConfigJsFile } from "./cli.js";
export type { CreateEnvConfigJsFileOptions } from "./cli.js";
