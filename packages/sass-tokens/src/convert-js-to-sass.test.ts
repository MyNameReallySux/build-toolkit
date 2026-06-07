import { describe, it, expect } from "vitest";
import { convertJsToSass } from "./convert-js-to-sass.js";

describe("convertJsToSass", () => {
  it("converts null", () => {
    expect(convertJsToSass(null)).toBe("null");
  });

  it("converts booleans", () => {
    expect(convertJsToSass(true)).toBe("true");
    expect(convertJsToSass(false)).toBe("false");
  });

  it("converts numbers", () => {
    expect(convertJsToSass(42)).toBe("42");
    expect(convertJsToSass(0.5)).toBe("0.5");
  });

  it("converts strings", () => {
    expect(convertJsToSass("#f00")).toBe("#f00");
    expect(convertJsToSass("16px")).toBe("16px");
  });

  it("converts a flat array, skipping nil values", () => {
    const result = convertJsToSass(["a", "b", null, "c"]);
    // null is skipped
    expect(result).toBe("(a, b, c)");
  });

  it("converts a nested object to a Sass map", () => {
    const result = convertJsToSass({ primary: "#3d5afe", size: 16 });
    expect(result).toContain("\"primary\": #3d5afe");
    expect(result).toContain("\"size\": 16");
    // Wraps in parentheses (Sass map syntax)
    expect(result.startsWith("(")).toBe(true);
    expect(result.endsWith(")")).toBe(true);
  });

  it("handles deeply nested objects", () => {
    const result = convertJsToSass({ color: { primary: "#f00" } });
    expect(result).toContain("\"color\"");
    expect(result).toContain("\"primary\": #f00");
  });

  it("throws for unsupported types (symbol)", () => {
    // Force cast to trigger the unknown-type branch
    expect(() => convertJsToSass(Symbol("x") as unknown as string)).toThrow(
      /could not be converted/i,
    );
  });
});
