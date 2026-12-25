import { describe, expect, it } from "vitest";
import { UiRule } from "./model/ui-rule.js";
import { evaluateUiRule, matchesConditionSchema } from "./rule-eval.js";

describe("matchesConditionSchema", () => {
  it("matches const and enum", () => {
    expect(matchesConditionSchema(true, { const: true })).toBe(true);
    expect(matchesConditionSchema("a", { enum: ["a", "b"] })).toBe(true);
    expect(matchesConditionSchema("c", { enum: ["a", "b"] })).toBe(false);
  });

  it("matches type, range, length, pattern, and nested properties", () => {
    expect(matchesConditionSchema(null, { type: "null" })).toBe(true);
    expect(matchesConditionSchema([1], { type: "array" })).toBe(true);
    expect(matchesConditionSchema(2, { type: "integer" })).toBe(true);
    expect(matchesConditionSchema(2.5, { type: "integer" })).toBe(false);
    expect(matchesConditionSchema("x", { type: "number" })).toBe(false);
    expect(matchesConditionSchema(1, { minimum: 2 })).toBe(false);
    expect(matchesConditionSchema(3, { maximum: 2 })).toBe(false);
    expect(matchesConditionSchema(2, { exclusiveMinimum: 2 })).toBe(false);
    expect(matchesConditionSchema(2, { exclusiveMaximum: 2 })).toBe(false);
    expect(matchesConditionSchema("ab", { minLength: 3 })).toBe(false);
    expect(matchesConditionSchema("abcd", { maxLength: 3 })).toBe(false);
    expect(matchesConditionSchema("ab", { pattern: "^a" })).toBe(true);
    expect(matchesConditionSchema("ab", { pattern: "[" })).toBe(false);
    expect(matchesConditionSchema({ name: "Ada" }, { required: ["age"] })).toBe(false);
    expect(
      matchesConditionSchema({ name: "Ada" }, { properties: { name: { const: "Ada" } } }),
    ).toBe(true);
    expect(
      matchesConditionSchema({ name: "Bob" }, { properties: { name: { const: "Ada" } } }),
    ).toBe(false);
    expect(matchesConditionSchema({ a: [1] }, { const: { a: [1] } })).toBe(true);
    expect(matchesConditionSchema({ a: 1 }, { const: { a: 2 } })).toBe(false);
  });
});

describe("evaluateUiRule", () => {
  const data = { enabled: true, role: "admin" };

  it("SHOW hides when the condition fails", () => {
    const rule = new UiRule("SHOW", "#/properties/enabled", { const: true });
    expect(evaluateUiRule(rule, data)).toEqual({ visible: true, enabled: true });
    expect(evaluateUiRule(rule, { enabled: false })).toEqual({ visible: false, enabled: true });
  });

  it("DISABLE disables when the condition matches", () => {
    const rule = new UiRule("DISABLE", "#/properties/role", { const: "guest" });
    expect(evaluateUiRule(rule, data).enabled).toBe(true);
    expect(evaluateUiRule(rule, { role: "guest" }).enabled).toBe(false);
  });

  it("HIDE and ENABLE follow the condition", () => {
    expect(evaluateUiRule(undefined, data)).toEqual({ visible: true, enabled: true });
    const hide = new UiRule("HIDE", "#", { type: "object" });
    expect(evaluateUiRule(hide, data).visible).toBe(false);
    const enable = new UiRule("ENABLE", "#/properties/enabled", { const: true });
    expect(evaluateUiRule(enable, data).enabled).toBe(true);
    expect(evaluateUiRule(enable, { enabled: false }).enabled).toBe(false);
  });
});
