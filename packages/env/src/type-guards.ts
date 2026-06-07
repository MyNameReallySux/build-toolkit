import type { Optional, Entry, EmptyString } from "./types.js";

export const isNull = (value: unknown): value is null => value === null;

export const isUndefined = (value: unknown): value is undefined =>
  value === undefined || typeof value === "undefined";

export const isString = (value: unknown): value is string =>
  typeof value === "string";

export const isEmptyString = (value: unknown): value is EmptyString =>
  isString(value) && value === "";

export const isNumber = (value: unknown): value is number =>
  typeof value === "number" && !isNaN(value);

export const isBoolean = (value: unknown): value is boolean =>
  typeof value === "boolean";

export const isObject = (value: unknown): value is object =>
  typeof value === "object" && !isNull(value);

export const isArray = <T = unknown>(value: unknown): value is T[] =>
  Array.isArray(value);

export const isFunction = (
  value: unknown,
): value is (...args: unknown[]) => unknown =>
  isDefined(value) && {}.toString.call(value) === "[object Function]";

export function isPresent<T = unknown>(
  o: Optional<T, false | undefined>,
): o is T {
  return o !== false;
}

export function isDefined<T = unknown>(o: Optional<T, undefined>): o is T {
  return o !== undefined;
}

export function isEntryDefined<V = unknown>(
  entry: Entry<unknown, V>,
): entry is Entry<NonNullable<string>, NonNullable<V>> {
  return (entry as unknown[]).every(isDefined);
}

export function isEntryDefinedAndHasValue<V = unknown>(value: V) {
  return function (
    entry: Entry<unknown, Optional<V>>,
  ): entry is Entry<NonNullable<string>, V> {
    return isEntryDefined(entry) && entry[1] === value;
  };
}

export function isNonNull<T = unknown>(o: Optional<T, null>): o is T {
  return o !== null;
}

export function isValued<T = unknown>(
  o: Optional<T, undefined | null>,
): o is T {
  return o !== undefined && o !== null;
}
