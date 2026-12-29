import type { JsonSchemaObject } from "../types.js";
import {
  ComparisonCondition,
  PatternCondition,
  PresenceCondition,
  RangeCondition,
  type ComparisonOperator,
  type FieldCondition,
  type PresenceOperator,
  type RangeOperator,
} from "./condition.js";
import { isRecord, type FieldPath } from "./fragment.js";

export type RuleFieldType = "string" | "number" | "integer" | "boolean" | "null" | "array" | "object" | "untyped";

export const ALL_RULE_FIELD_TYPES: readonly RuleFieldType[] = [
  "string",
  "number",
  "integer",
  "boolean",
  "null",
  "array",
  "object",
  "untyped",
];

const SCALAR_TYPES: readonly RuleFieldType[] = ["string", "number", "integer", "boolean", "null", "untyped"];
const NUMERIC_TYPES: readonly RuleFieldType[] = ["number", "integer"];

/** Input control requested by a condition kind. Custom kinds may use their own identifier. */
export type ConditionInput = "value" | "values" | "number" | "count" | "text" | "none" | (string & {});

export interface ConditionRecognitionContext {
  readonly path: FieldPath;
  readonly requirePresence: boolean;
}

/**
 * Describes one condition kind: where it applies, how it is recognized and written,
 * and which input it needs.
 */
export interface ConditionKind {
  readonly id: string;
  readonly labelKey: string;
  readonly fieldTypes: readonly RuleFieldType[];
  readonly input: ConditionInput;
  /**
   * `field` kinds are written as the schema of the source field.
   * `parent` kinds are written as a standalone fragment on the parent object.
   */
  readonly placement: "field" | "parent";
  create(path: FieldPath, value: unknown, requirePresence?: boolean): FieldCondition;
  recognize(fragment: JsonSchemaObject, context: ConditionRecognitionContext): FieldCondition | undefined;
  /** For `parent` kinds: names of the fields the fragment may refer to. */
  locate?(fragment: JsonSchemaObject): readonly string[];
  write(condition: FieldCondition): JsonSchemaObject;
  /** Produces a value that satisfies the condition, used by the preview. */
  sample?(condition: FieldCondition): unknown;
}

export interface ConditionKindCatalog {
  list(): readonly ConditionKind[];
  get(id: string): ConditionKind | undefined;
  forFieldType(type: RuleFieldType): readonly ConditionKind[];
}

export class ConditionKindRegistry implements ConditionKindCatalog {
  private readonly kinds = new Map<string, ConditionKind>();

  register(kind: ConditionKind): this {
    if (!kind.id) throw new Error("A condition kind needs an id.");
    this.kinds.set(kind.id, kind);
    return this;
  }

  unregister(id: string): boolean {
    return this.kinds.delete(id);
  }

  list(): readonly ConditionKind[] {
    return [...this.kinds.values()];
  }

  get(id: string): ConditionKind | undefined {
    return this.kinds.get(id);
  }

  forFieldType(type: RuleFieldType): readonly ConditionKind[] {
    return this.list().filter((kind) => kind.fieldTypes.includes(type));
  }
}

export function onlyKey(fragment: JsonSchemaObject, key: string): boolean {
  const keys = Object.keys(fragment);
  return keys.length === 1 && keys[0] === key;
}

function negated(fragment: JsonSchemaObject): JsonSchemaObject | undefined {
  return onlyKey(fragment, "not") && isRecord(fragment.not) ? fragment.not : undefined;
}

function comparisonKind(
  id: ComparisonOperator,
  keyword: "const" | "enum",
  negate: boolean,
  fieldTypes: readonly RuleFieldType[],
): ConditionKind {
  return {
    id,
    labelKey: `rules.operators.${id}`,
    fieldTypes,
    input: keyword === "enum" ? "values" : "value",
    placement: "field",
    create: (path, value, requirePresence = true) => new ComparisonCondition(id, path, value, requirePresence),
    recognize: (fragment, context) => {
      const target = negate ? negated(fragment) : fragment;
      if (!target || !onlyKey(target, keyword)) return undefined;
      const value = target[keyword];
      if (keyword === "enum" && (!Array.isArray(value) || value.length === 0)) return undefined;
      return new ComparisonCondition(id, context.path, value, context.requirePresence);
    },
    write: (condition) => {
      const inner: JsonSchemaObject = { [keyword]: condition.value };
      return negate ? { not: inner } : inner;
    },
    sample: (condition) => {
      if (id === "equals") return condition.value;
      if (id === "oneOf") return (condition.value as unknown[])[0];
      const excluded = id === "notEquals" ? [condition.value] : (condition.value as unknown[]);
      const first = excluded[0];
      if (typeof first === "boolean") return !first;
      if (typeof first === "number") {
        let candidate = first + 1;
        while (excluded.includes(candidate)) candidate += 1;
        return candidate;
      }
      let candidate = `${String(first ?? "")}_`;
      while (excluded.includes(candidate)) candidate += "_";
      return candidate;
    },
  };
}

const RANGE_KEYWORDS: Record<RangeOperator, { keyword: string; types: readonly RuleFieldType[]; offset: number }> = {
  greaterThan: { keyword: "exclusiveMinimum", types: NUMERIC_TYPES, offset: 1 },
  atLeast: { keyword: "minimum", types: NUMERIC_TYPES, offset: 0 },
  lessThan: { keyword: "exclusiveMaximum", types: NUMERIC_TYPES, offset: -1 },
  atMost: { keyword: "maximum", types: NUMERIC_TYPES, offset: 0 },
  minLength: { keyword: "minLength", types: ["string"], offset: 0 },
  maxLength: { keyword: "maxLength", types: ["string"], offset: 0 },
  minItems: { keyword: "minItems", types: ["array"], offset: 0 },
  maxItems: { keyword: "maxItems", types: ["array"], offset: 0 },
};

function rangeKind(id: RangeOperator): ConditionKind {
  const { keyword, types, offset } = RANGE_KEYWORDS[id];
  const isCount = types !== NUMERIC_TYPES;
  return {
    id,
    labelKey: `rules.operators.${id}`,
    fieldTypes: types,
    input: isCount ? "count" : "number",
    placement: "field",
    create: (path, value, requirePresence = true) => new RangeCondition(id, path, value as number, requirePresence),
    recognize: (fragment, context) => {
      const value = fragment[keyword];
      if (!onlyKey(fragment, keyword) || typeof value !== "number") return undefined;
      if (isCount && (!Number.isInteger(value) || value < 0)) return undefined;
      return new RangeCondition(id, context.path, value, context.requirePresence);
    },
    write: (condition) => ({ [keyword]: condition.value }),
    sample: (condition) => {
      const value = condition.value as number;
      if (id === "minLength" || id === "maxLength") return "a".repeat(Math.min(value, 1000));
      if (id === "minItems" || id === "maxItems") return Array.from({ length: Math.min(value, 100) }, () => "");
      return value + offset;
    },
  };
}

const patternKind: ConditionKind = {
  id: "pattern",
  labelKey: "rules.operators.pattern",
  fieldTypes: ["string"],
  input: "text",
  placement: "field",
  create: (path, value, requirePresence = true) => new PatternCondition(path, value as string, requirePresence),
  recognize: (fragment, context) => {
    if (!onlyKey(fragment, "pattern") || typeof fragment.pattern !== "string") return undefined;
    try {
      return new PatternCondition(context.path, fragment.pattern, context.requirePresence);
    } catch {
      return undefined;
    }
  },
  write: (condition) => ({ pattern: condition.value as string }),
  sample: (condition) => String(condition.value).replace(/^\^|\$$/g, ""),
};

function presenceKind(id: PresenceOperator): ConditionKind {
  return {
    id,
    labelKey: `rules.operators.${id}`,
    fieldTypes: ALL_RULE_FIELD_TYPES,
    input: "none",
    placement: "parent",
    create: (path) => new PresenceCondition(id, path),
    recognize: (fragment, context) => {
      const name = context.path[context.path.length - 1];
      const target = id === "missing" ? negated(fragment) : fragment;
      if (!target || !onlyKey(target, "required")) return undefined;
      const required = target.required;
      if (!Array.isArray(required) || required.length !== 1 || required[0] !== name) return undefined;
      return new PresenceCondition(id, context.path);
    },
    locate: (fragment) => {
      const target = id === "missing" ? negated(fragment) : fragment;
      return Array.isArray(target?.required) ? target.required.filter((name) => typeof name === "string") : [];
    },
    write: (condition) => {
      const inner: JsonSchemaObject = { required: [condition.path[condition.path.length - 1]] };
      return id === "missing" ? { not: inner } : inner;
    },
  };
}

export function createBuiltInConditionKinds(): ConditionKind[] {
  return [
    comparisonKind("equals", "const", false, SCALAR_TYPES),
    comparisonKind("notEquals", "const", true, SCALAR_TYPES),
    comparisonKind("oneOf", "enum", false, ["string", "number", "integer", "untyped"]),
    comparisonKind("noneOf", "enum", true, ["string", "number", "integer", "untyped"]),
    ...(Object.keys(RANGE_KEYWORDS) as RangeOperator[]).map(rangeKind),
    patternKind,
    presenceKind("present"),
    presenceKind("missing"),
  ];
}

export function createConditionKindRegistry(): ConditionKindRegistry {
  const registry = new ConditionKindRegistry();
  for (const kind of createBuiltInConditionKinds()) registry.register(kind);
  return registry;
}

export const globalConditionKindRegistry = createConditionKindRegistry();

export function registerConditionKind(kind: ConditionKind): void {
  globalConditionKindRegistry.register(kind);
}
