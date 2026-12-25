import { getValueAtPath, parseScope } from "@jsonschema-editor/json-schema";
import type { UiRule, UiRuleEffect } from "./model/ui-rule.js";

export interface UiRuleState {
  visible: boolean;
  enabled: boolean;
}

function jsonType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b) return false;
  if (a === null || b === null) return a === b;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => deepEqual(item, b[index]));
  }
  if (typeof a === "object" && typeof b === "object") {
    const left = a as Record<string, unknown>;
    const right = b as Record<string, unknown>;
    const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
    for (const key of keys) {
      if (!deepEqual(left[key], right[key])) return false;
    }
    return true;
  }
  return false;
}

/** Evaluates a JSON Schema subset used by UI Schema rule conditions. */
export function matchesConditionSchema(
  value: unknown,
  schema: Record<string, unknown>,
): boolean {
  if ("const" in schema && !deepEqual(value, schema.const)) return false;

  if (Array.isArray(schema.enum) && !schema.enum.some((entry) => deepEqual(value, entry))) {
    return false;
  }

  if (typeof schema.type === "string" && jsonType(value) !== schema.type) {
    if (!(schema.type === "integer" && typeof value === "number" && Number.isInteger(value))) {
      return false;
    }
  }

  if (typeof value === "number") {
    if (typeof schema.minimum === "number" && value < schema.minimum) return false;
    if (typeof schema.maximum === "number" && value > schema.maximum) return false;
    if (typeof schema.exclusiveMinimum === "number" && value <= schema.exclusiveMinimum) {
      return false;
    }
    if (typeof schema.exclusiveMaximum === "number" && value >= schema.exclusiveMaximum) {
      return false;
    }
  }

  if (typeof value === "string") {
    if (typeof schema.minLength === "number" && value.length < schema.minLength) return false;
    if (typeof schema.maxLength === "number" && value.length > schema.maxLength) return false;
    if (typeof schema.pattern === "string") {
      try {
        if (!new RegExp(schema.pattern).test(value)) return false;
      } catch {
        return false;
      }
    }
  }

  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    if (Array.isArray(schema.required)) {
      for (const key of schema.required) {
        if (typeof key === "string" && !(key in record)) return false;
      }
    }
    if (schema.properties && typeof schema.properties === "object") {
      for (const [key, child] of Object.entries(schema.properties as Record<string, unknown>)) {
        if (child && typeof child === "object" && key in record) {
          if (!matchesConditionSchema(record[key], child as Record<string, unknown>)) {
            return false;
          }
        }
      }
    }
  }

  return true;
}

export function evaluateUiRule(
  rule: UiRule | undefined,
  data: Record<string, unknown>,
): UiRuleState {
  if (!rule) return { visible: true, enabled: true };

  const path = parseScope(rule.conditionScope);
  const value = path.length === 0 ? data : getValueAtPath(data, path);
  const matched = matchesConditionSchema(value, rule.conditionSchema);
  return applyEffect(rule.effect, matched);
}

function applyEffect(effect: UiRuleEffect, matched: boolean): UiRuleState {
  switch (effect) {
    case "SHOW":
      return { visible: matched, enabled: true };
    case "HIDE":
      return { visible: !matched, enabled: true };
    case "ENABLE":
      return { visible: true, enabled: matched };
    case "DISABLE":
      return { visible: true, enabled: !matched };
  }
}
