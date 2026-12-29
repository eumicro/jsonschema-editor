import { ALL_RULE_FIELD_TYPES, type RuleFieldType } from "./condition-kinds.js";
import {
  AnnotationEffect,
  ConstraintEffect,
  ForbiddenEffect,
  RequiredEffect,
  type AnnotationKeyword,
  type Effect,
} from "./effect.js";
import type { FieldPath } from "./fragment.js";

export type EffectGroup = "validation" | "presentation";

/**
 * Describes one effect kind.
 * `parent` effects add the field to `required`, `forbid` sets the field schema to `false`,
 * and `field` effects set one keyword on the field schema.
 */
export interface EffectKind {
  readonly id: string;
  readonly labelKey: string;
  readonly fieldTypes: readonly RuleFieldType[];
  readonly group: EffectGroup;
  readonly control: string;
  readonly placement: "field" | "parent" | "forbid";
  create(path: FieldPath, value: unknown): Effect;
  accepts(value: unknown): boolean;
  defaultValue?(): unknown;
}

export interface EffectKindCatalog {
  list(): readonly EffectKind[];
  get(id: string): EffectKind | undefined;
  forFieldType(type: RuleFieldType): readonly EffectKind[];
}

export class EffectKindRegistry implements EffectKindCatalog {
  private readonly kinds = new Map<string, EffectKind>();

  register(kind: EffectKind): this {
    if (!kind.id) throw new Error("An effect kind needs an id.");
    this.kinds.set(kind.id, kind);
    return this;
  }

  unregister(id: string): boolean {
    return this.kinds.delete(id);
  }

  list(): readonly EffectKind[] {
    return [...this.kinds.values()];
  }

  get(id: string): EffectKind | undefined {
    return this.kinds.get(id);
  }

  forFieldType(type: RuleFieldType): readonly EffectKind[] {
    return this.list().filter((kind) => kind.fieldTypes.includes(type));
  }
}

const isNumber = (value: unknown) => typeof value === "number" && Number.isFinite(value);
const isCount = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 0;
const isText = (value: unknown) => typeof value === "string" && value.length > 0;
const isPattern = (value: unknown) => {
  if (!isText(value)) return false;
  try {
    new RegExp(value as string);
    return true;
  } catch {
    return false;
  }
};

function constraint(
  id: string,
  fieldTypes: readonly RuleFieldType[],
  control: string,
  accepts: (value: unknown) => boolean,
  defaultValue: () => unknown,
): EffectKind {
  return {
    id,
    labelKey: `schemaAttributes.${id}`,
    fieldTypes,
    group: "validation",
    control,
    placement: "field",
    accepts,
    defaultValue,
    create: (path, value) => {
      if (!accepts(value)) throw new Error(`Invalid value for ${id}.`);
      return new ConstraintEffect(id, path, value);
    },
  };
}

function annotation(id: AnnotationKeyword, control: string): EffectKind {
  return {
    id,
    labelKey: `schemaAttributes.${id}`,
    fieldTypes: ALL_RULE_FIELD_TYPES,
    group: "presentation",
    control,
    placement: "field",
    accepts: (value) => typeof value === "string",
    defaultValue: () => "",
    create: (path, value) => new AnnotationEffect(id, path, value as string),
  };
}

export function createBuiltInEffectKinds(): EffectKind[] {
  const numeric: readonly RuleFieldType[] = ["number", "integer"];
  const text: readonly RuleFieldType[] = ["string"];
  const list: readonly RuleFieldType[] = ["array"];
  const object: readonly RuleFieldType[] = ["object"];
  return [
    {
      id: "required",
      labelKey: "schemaAttributes.required",
      fieldTypes: ALL_RULE_FIELD_TYPES,
      group: "validation",
      control: "none",
      placement: "parent",
      accepts: () => true,
      defaultValue: () => true,
      create: (path) => new RequiredEffect(path),
    },
    constraint("enum", ALL_RULE_FIELD_TYPES, "enum", (value) => Array.isArray(value) && value.length > 0, () => []),
    constraint("const", ALL_RULE_FIELD_TYPES, "json", (value) => value !== undefined, () => ""),
    constraint("minimum", numeric, "number", isNumber, () => 0),
    constraint("maximum", numeric, "number", isNumber, () => 0),
    constraint("exclusiveMinimum", numeric, "number", isNumber, () => 0),
    constraint("exclusiveMaximum", numeric, "number", isNumber, () => 0),
    constraint("multipleOf", numeric, "number", (value) => isNumber(value) && (value as number) > 0, () => 1),
    constraint("minLength", text, "number", isCount, () => 0),
    constraint("maxLength", text, "number", isCount, () => 0),
    constraint("pattern", text, "string", isPattern, () => ""),
    constraint("format", text, "format", isText, () => ""),
    constraint("minItems", list, "number", isCount, () => 0),
    constraint("maxItems", list, "number", isCount, () => 0),
    constraint("uniqueItems", list, "boolean", (value) => typeof value === "boolean", () => true),
    constraint("minProperties", object, "number", isCount, () => 0),
    constraint("maxProperties", object, "number", isCount, () => 0),
    {
      id: "forbidden",
      labelKey: "rules.effects.forbidden",
      fieldTypes: ALL_RULE_FIELD_TYPES,
      group: "validation",
      control: "none",
      placement: "forbid",
      accepts: () => true,
      defaultValue: () => false,
      create: (path) => new ForbiddenEffect(path),
    },
    annotation("title", "string"),
    annotation("description", "description"),
  ];
}

export function createEffectKindRegistry(): EffectKindRegistry {
  const registry = new EffectKindRegistry();
  for (const kind of createBuiltInEffectKinds()) registry.register(kind);
  return registry;
}

export const globalEffectKindRegistry = createEffectKindRegistry();

export function registerEffectKind(kind: EffectKind): void {
  globalEffectKindRegistry.register(kind);
}
