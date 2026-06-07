// ─── Primitive helpers ────────────────────────────────────────────────────────

export type StringOrNumber = string | number;
export type Key = string | number | symbol;
export type Id = number;

export type PrimitiveValue = string | number | boolean;
export type PrimitiveValueOrDate = string | number | boolean | Date;

export type EmptyString = "";
export type Lambda = (...args: unknown[]) => unknown;

// ─── Tuple / map ─────────────────────────────────────────────────────────────

export type Pair<T> = [T, T];
export type Entry<K = string, V = unknown> = [K, V];
export type KeyValue<K, V> = { key: K; value: V };
export type ObjectMap<T> = { [key: string]: T };
export type DoubleObjectMap<T> = ObjectMap<ObjectMap<T>>;

/** A partial string-keyed map — the canonical `Dictionary` used throughout this package. */
export type Dictionary<T> = Partial<ObjectMap<T>>;
export type DoubleDictionary<T> = Dictionary<Dictionary<T>>;
export type KeyedTypeMap<K extends string | number | symbol, T> = {
  [key in K]: T;
};
export type KeyedTypeDictionary<K extends string | number | symbol, T> = Partial<
  { [key in K]: T }
>;

// ─── Option helpers ───────────────────────────────────────────────────────────

export type Optional<T, U = undefined> = T | U;
export type Without<T, K> = { [L in Exclude<keyof T, K>]: T[L] };
export type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type Options<T> = Optional<Partial<T>>;

export type Changes<T, K extends string = "id"> = Partial<Without<T, K>> & {
  [key in K]: Id;
};
export type NonNullableFields<T> = {
  [P in keyof T]-?: NonNullableFields<NonNullable<T[P]>>;
};
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends Array<infer U>
    ? Array<DeepPartial<U>>
    : T[P] extends ReadonlyArray<infer U>
      ? ReadonlyArray<DeepPartial<U>>
      : DeepPartial<T[P]>;
};
export type DeepOptions<T> = Optional<DeepPartial<T>>;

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
  dotenvPath: string;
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
  publicUrl: string;
  allowedEnvKeys: string[];
  allowedEnvPatterns: RegExp[];
};
