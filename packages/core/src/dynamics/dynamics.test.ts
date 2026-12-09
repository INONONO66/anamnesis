import { describe, expect, test } from "bun:test";
import { retention, initialStability } from "./retention.ts";
import { attributeOutcome, normalizedRrf } from "./ranking.ts";
import { countBudget, validateBudget } from "./budget.ts";

describe("retention", () => {
  test("power-law and initialization", () => {
    expect(retention(1, 1)).toBeCloseTo(0.9, 12);
    expect(initialStability(0)).toBe(1);
    expect(initialStability(0.5)).toBe(1.5);
  });
});

describe("ranking", () => {
  test("outcome weights normalize without a second cap", () => {
    const weights = attributeOutcome([{ sources: ["E1"] }, { sources: ["E1", "E2"] }]);
    expect(weights.get("E1")).toBeCloseTo(5 / 6);
    expect(weights.get("E2")).toBeCloseTo(1 / 6);
    expect([...weights.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(attributeOutcome([{ sources: ["E1"] }]).get("E1")).toBe(1);
  });
  test("RRF redistributes absent lists", () => {
    expect(normalizedRrf({ vector: [{ id: "x" }] }, "x")).toBeCloseTo(1 / 61);
    expect(normalizedRrf({ vector: [{ id: "x" }], bm25: [] }, "x")).toBeCloseTo(1 / 61);
  });
});

describe("budget", () => {
  test("exact units and surrogate rejection", () => {
    expect(countBudget("A\né🙂", "utf8_bytes")).toBe(8);
    expect(countBudget("A\né🙂", "unicode_scalars")).toBe(4);
    expect(() => countBudget("\ud800", "utf8_bytes")).toThrow();
    expect(() => validateBudget({ unit: "tokens", limit: 1 })).toThrow();
  });
});
