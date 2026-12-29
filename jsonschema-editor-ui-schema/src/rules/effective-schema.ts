import {
  ArraySchema,
  NumericSchema,
  ObjectSchema,
  StringSchema,
  cloneJsonCompatible,
  jsonEqual,
  type JsonSchemaObject,
  type SchemaNode,
} from "@jsonschema-editor/json-schema";

const LOWER_BOUNDS = ["minimum", "exclusiveMinimum", "minLength", "minItems", "minProperties"] as const;
const UPPER_BOUNDS = ["maximum", "exclusiveMaximum", "maxLength", "maxItems", "maxProperties"] as const;
const OVERRIDES = ["pattern", "format", "multipleOf", "title", "description", "uniqueItems"] as const;
const FLAGS = ["x-hidden", "x-read-only"] as const;

/** Keywords collected for one field from all active branches. */
export interface FieldEffects {
  required: boolean;
  forbidden: boolean;
  keywords: JsonSchemaObject;
}

export function createFieldEffects(): FieldEffects {
  return { required: false, forbidden: false, keywords: {} };
}

function intersect(left: readonly unknown[], right: readonly unknown[]): unknown[] {
  return left.filter((value) => right.some((other) => jsonEqual(value, other)));
}

/** Merges the keywords of one more active branch into the collected effects. */
export function mergeFieldKeywords(target: JsonSchemaObject, source: JsonSchemaObject): void {
  for (const key of LOWER_BOUNDS) {
    const value = source[key];
    if (typeof value === "number") target[key] = Math.max(value, (target[key] as number | undefined) ?? value);
  }
  for (const key of UPPER_BOUNDS) {
    const value = source[key];
    if (typeof value === "number") target[key] = Math.min(value, (target[key] as number | undefined) ?? value);
  }
  for (const key of [...OVERRIDES, ...FLAGS]) {
    if (source[key] !== undefined) (target as Record<string, unknown>)[key] = source[key];
  }
  if (Array.isArray(source.enum)) {
    target.enum = Array.isArray(target.enum) ? intersect(target.enum, source.enum) : [...source.enum];
  }
  if (Object.hasOwn(source, "const")) target.const = cloneJsonCompatible(source.const);
  if (Array.isArray(source.required)) {
    target.required = [...new Set([...(target.required ?? []), ...source.required])];
  }
}

/** Builds the display copy of a field schema from its base and the active effects. */
export class EffectiveSchemaBuilder {
  build(base: SchemaNode, keywords: JsonSchemaObject): SchemaNode {
    if (Object.keys(keywords).length === 0) return base;
    const copy = base.clone();
    const target = copy as unknown as Record<string, number | undefined>;

    for (const key of LOWER_BOUNDS) {
      const value = keywords[key];
      if (typeof value === "number" && supports(copy, key)) target[key] = Math.max(value, target[key] ?? value);
    }
    for (const key of UPPER_BOUNDS) {
      const value = keywords[key];
      if (typeof value === "number" && supports(copy, key)) target[key] = Math.min(value, target[key] ?? value);
    }
    if (copy instanceof StringSchema) {
      if (typeof keywords.pattern === "string") copy.pattern = keywords.pattern;
      if (typeof keywords.format === "string") copy.format = keywords.format;
    }
    if (copy instanceof NumericSchema && typeof keywords.multipleOf === "number") copy.multipleOf = keywords.multipleOf;
    if (copy instanceof ArraySchema && typeof keywords.uniqueItems === "boolean") copy.uniqueItems = keywords.uniqueItems;
    if (copy instanceof ObjectSchema && Array.isArray(keywords.required)) {
      for (const name of keywords.required) if (copy.getProperty(name)) copy.setPropertyRequired(name, true);
    }
    if (typeof keywords.title === "string") copy.title = keywords.title;
    if (typeof keywords.description === "string") copy.description = keywords.description;
    if (Array.isArray(keywords.enum)) {
      copy.enumValues = copy.enumValues ? intersect(copy.enumValues, keywords.enum) : [...keywords.enum];
    }
    if (Object.hasOwn(keywords, "const")) copy.constValue = cloneJsonCompatible(keywords.const);
    for (const flag of FLAGS) {
      const value = keywords[flag];
      if (value === true) copy.setCustomAttribute(flag, true);
      else if (value === false) copy.deleteCustomAttribute(flag);
    }
    return copy;
  }
}

function supports(node: SchemaNode, key: string): boolean {
  if (key.endsWith("Length")) return node instanceof StringSchema;
  if (key.endsWith("Items")) return node instanceof ArraySchema;
  if (key.endsWith("Properties")) return node instanceof ObjectSchema;
  return node instanceof NumericSchema;
}
