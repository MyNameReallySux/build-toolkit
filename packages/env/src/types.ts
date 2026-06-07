// ─── General helpers ──────────────────────────────────────────────────────────

/** The empty-string literal type. */
export type EmptyString = "";

/** A `[key, value]` tuple, as produced by `Object.entries`. */
export type Entry<K = string, V = unknown> = [K, V];

/** A string-keyed map with values of type `T` (every key present). */
export type ObjectMap<T> = { [key: string]: T };

/**
 * A partial string-keyed map — the canonical `Dictionary` used throughout
 * this package. Unlike {@link ObjectMap}, any key access may be `undefined`.
 */
export type Dictionary<T> = Partial<ObjectMap<T>>;

/** `T`, or a fallback type `U` (defaults to `undefined`). */
export type Optional<T, U = undefined> = T | U;

/** An optional, partial options object — the common signature for `options` parameters. */
export type Options<T> = Optional<Partial<T>>;

// ─── Env-specific ─────────────────────────────────────────────────────────────

/** Flat string-to-string map produced by env readers. */
export type EnvConfig = Record<string, string>;

/** Options for the non-mutating `loadEnv` helper. */
export interface LoadEnvOptions {
  /** Path to the base .env file. Defaults to `.env`. */
  path?: string;
  /** Additional .env files layered on top (later entries win). */
  overrideFiles?: string[];
}

/** Options for `readAndValidateEnvironment`. */
export type ReadAndValidateEnvironmentOptions = {
  /** Base path of the .env file family. Defaults to `<cwd>/.env`. */
  dotenvPath: string;
  /**
   * Extra dotenv file names loaded **before** (i.e. taking precedence over)
   * the standard `.env.<NODE_ENV>[.local]` family. The literal `.env`
   * segment in each name is substituted with `dotenvPath`.
   */
  dotenvFiles: string[];
};

/**
 * Options for `getClientEnvironment`.
 *
 * `allowedEnvPatterns` is **required** — there is no built-in prefix anymore
 * (the old `REACT_APP_` default has been removed). Pass the patterns your
 * project uses, e.g. `[/^MY_APP_/]`.
 *
 * Migration: callers that relied on the implicit `REACT_APP_` filter must now
 * pass `allowedEnvPatterns: [/^REACT_APP_/]` explicitly.
 */
export type GetClientEnvironmentOptions = {
  /** Public URL prefix exposed as `PUBLIC_URL`. Defaults to `"/"`. */
  publicUrl: string;
  /** Exact env-var names to always include (e.g. `["SENTRY_DSN"]`). */
  allowedEnvKeys: string[];
  /** Patterns matched against env-var names (e.g. `[/^MY_APP_/]`). */
  allowedEnvPatterns: RegExp[];
};
