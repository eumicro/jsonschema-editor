import type { SchemaNode } from "../model/node.js";
import type { JsonSchemaObject, JsonSchemaType } from "../types.js";
import { isRecord, type SchemaFragment } from "./fragment.js";
import type { Rule } from "./rule.js";

type NodeFactory = (json: JsonSchemaObject) => SchemaNode;

let nodeFactory: NodeFactory | undefined;

/** Binds the schema factory used to materialize branch-only fields. */
export function bindConditionalPropertyFactory(factory: NodeFactory): void {
  nodeFactory = factory;
}

/** Finds fields that appear only inside `then`/`else` branches. */
export function collectConditionalProperties(
  rules: readonly Rule[],
  isDefined: (name: string) => boolean,
): ReadonlyMap<string, SchemaNode> {
  const fragments = new Map<string, JsonSchemaObject>();
  for (const rule of rules) {
    const json = rule.toJSON();
    if (json.if === undefined) continue;
    collect(json.then, fragments, isDefined);
    collect(json.else, fragments, isDefined);
  }
  const result = new Map<string, SchemaNode>();
  if (!nodeFactory) return result;
  for (const [name, fragment] of fragments) {
    result.set(name, nodeFactory(withInferredType(fragment)));
  }
  return result;
}

function collect(fragment: SchemaFragment | undefined, into: Map<string, JsonSchemaObject>, isDefined: (name: string) => boolean): void {
  if (!isRecord(fragment)) return;
  if (isRecord(fragment.properties)) {
    for (const [name, child] of Object.entries(fragment.properties)) {
      if (isDefined(name) || !isRecord(child)) continue;
      into.set(name, { ...into.get(name), ...child });
    }
  }
  if (Array.isArray(fragment.allOf)) {
    for (const entry of fragment.allOf) collect(entry, into, isDefined);
  }
  collect(fragment.then, into, isDefined);
  collect(fragment.else, into, isDefined);
}

function typeOfValue(value: unknown): JsonSchemaType | undefined {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  switch (typeof value) {
    case "string":
      return "string";
    case "number":
      return "number";
    case "boolean":
      return "boolean";
    case "object":
      return "object";
    default:
      return undefined;
  }
}

function withInferredType(fragment: JsonSchemaObject): JsonSchemaObject {
  if (fragment.type !== undefined || fragment.$ref || fragment.properties || fragment.items) return fragment;
  if (fragment.oneOf || fragment.anyOf || fragment.allOf) return fragment;
  const sample = Array.isArray(fragment.enum) ? fragment.enum[0] : fragment.const;
  let type = typeOfValue(sample);
  if (!type) {
    if (["minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf"].some((key) => key in fragment)) type = "number";
    else if (["minItems", "maxItems", "uniqueItems"].some((key) => key in fragment)) type = "array";
    else if (["minProperties", "maxProperties"].some((key) => key in fragment)) type = "object";
    else type = "string";
  }
  return { ...fragment, type };
}
