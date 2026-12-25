import { describe, expect, it } from "vitest";
import { UiRule } from "./model/ui-rule.js";
import { evaluateUiRule } from "./rule-eval.js";

describe("evaluateUiRule performance", () => {
  it("evaluates 50 domain-sized rule sets under 50ms", () => {
    const data = Object.fromEntries(
      Array.from({ length: 40 }, (_, index) => [`field${index}`, index % 2 === 0]),
    );
    const rules = Array.from({ length: 50 }, (_, index) => {
      return new UiRule("SHOW", `#/properties/field${index % 40}`, { const: true });
    });

    const started = performance.now();
    for (const rule of rules) {
      evaluateUiRule(rule, data);
    }
    expect(performance.now() - started).toBeLessThan(50);
  });
});
