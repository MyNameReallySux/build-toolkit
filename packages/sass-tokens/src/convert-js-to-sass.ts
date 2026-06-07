/**
 * Converts a JavaScript value to its SCSS/Sass equivalent string representation.
 *
 * - null → `null`
 * - boolean / number → stringified as-is
 * - string → returned as-is (bare, no quotes — Sass treats unquoted strings as identifiers/values)
 * - Array → `(<v1>, <v2>, ...)` Sass list
 * - Object → `(\n  "key": value, ...\n)` Sass map
 *
 * Nil values inside arrays and map entries are skipped.
 */


/** Local type-guard helpers — no lodash dependency */
function isNil(v: unknown): v is null | undefined {
  return v == null;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}


/** Public types */
type ConvertablePrimitive = boolean | string | number | null;
type ConvertableCollection = ConvertableMap | ConvertableList;
export type ConvertableValue = ConvertablePrimitive | ConvertableCollection;

export interface ConvertableMap extends Record<string, ConvertableValue> {}
export interface ConvertableList extends Array<ConvertableValue> {}


/** Converter */
export function convertJsToSass(
  value: ConvertableValue,
  initialIndentLevel = 0,
): string {
  let indentLevel = initialIndentLevel;

  if (value === null) return "null";
  else if (typeof value === "boolean" || typeof value === "number")
    return value.toString();
  else if (typeof value === "string") return value;
  else if (Array.isArray(value)) {
    const sassVals: ConvertableValue[] = [];
    for (const v of value) {
      if (!isNil(v)) {
        sassVals.push(convertJsToSass(v as ConvertableValue, indentLevel));
      }
    }
    return `(${sassVals.join(", ")})`;
  } else if (isObject(value)) {
    indentLevel += 1;
    const indent = indentsToSpaces(indentLevel);

    const entries = Object.entries(value as ConvertableMap);
    const sassKeyValPairs: string[] = [];

    for (const [k, v] of entries) {
      const sassVal = convertJsToSass(v as ConvertableValue, indentLevel);
      if (!isNil(sassVal)) {
        sassKeyValPairs.push(`"${k}": ${sassVal}`);
      }
    }

    const result = `(\n${indent + sassKeyValPairs.join(",\n" + indent)}\n${indentsToSpaces(indentLevel - 1)})`;
    indentLevel -= 1;
    return result;
  } else {
    throw new Error(
      `Value of type '${typeof value}' could not be converted to a sass equivalent type.`,
    );
  }
}

function indentsToSpaces(indentCount: number): string {
  return Array(indentCount + 1).join("  ");
}
