import { cloneJsonCompatible } from "../clone-value.js";
import type { JsonSchemaObject } from "../types.js";

/** A JSON Schema fragment as stored inside `if`, `then` or `else`. */
export type SchemaFragment = JsonSchemaObject | boolean;

/** Raw storage form of one conditional rule. */
export interface RuleFragment {
  if?: SchemaFragment;
  then?: SchemaFragment;
  else?: SchemaFragment;
  title?: string;
  description?: string;
  $comment?: string;
}

export type RuleFragmentKey = "if" | "then" | "else";

/** Property path relative to the rule host. */
export type FieldPath = readonly string[];

export const RULE_FRAGMENT_KEYS: readonly RuleFragmentKey[] = ["if", "then", "else"];
export const RULE_ANNOTATION_KEYS = ["title", "description", "$comment"] as const;

const RULE_ENTRY_KEYS = new Set<string>([...RULE_FRAGMENT_KEYS, ...RULE_ANNOTATION_KEYS]);

export function isRecord(value: unknown): value is JsonSchemaObject {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function isSchemaFragment(value: unknown): value is SchemaFragment {
  return typeof value === "boolean" || isRecord(value);
}

/** True when `value` is an `allOf` entry that only carries one conditional rule. */
export function isRuleEntry(value: unknown): value is RuleFragment {
  if (!isRecord(value) || !isSchemaFragment(value.if)) return false;
  for (const [key, entry] of Object.entries(value)) {
    if (!RULE_ENTRY_KEYS.has(key)) return false;
    if (key === "then" || key === "else") {
      if (!isSchemaFragment(entry)) return false;
    } else if (key !== "if" && typeof entry !== "string") {
      return false;
    }
  }
  return true;
}

/** Reads the `if`/`then`/`else` keywords that sit directly on a schema. */
export function readDirectRuleFragment(json: JsonSchemaObject): RuleFragment | undefined {
  const fragment: RuleFragment = {};
  let found = false;
  for (const key of RULE_FRAGMENT_KEYS) {
    const value: unknown = json[key];
    if (isSchemaFragment(value)) {
      fragment[key] = cloneJsonCompatible(value);
      found = true;
    }
  }
  return found ? fragment : undefined;
}

export function writeDirectRuleFragment(json: JsonSchemaObject, fragment: RuleFragment): void {
  for (const key of RULE_FRAGMENT_KEYS) {
    const value = fragment[key];
    if (value !== undefined) {
      json[key] = cloneJsonCompatible(value) as JsonSchemaObject;
    }
  }
}

export function jsonEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((item, index) => jsonEqual(item, right[index]))
    );
  }
  if (!isRecord(left) || !isRecord(right)) return false;
  const leftKeys = Object.keys(left).filter((key) => left[key] !== undefined);
  const rightKeys = Object.keys(right).filter((key) => right[key] !== undefined);
  return (
    leftKeys.length === rightKeys.length &&
    leftKeys.every((key) => Object.hasOwn(right, key) && jsonEqual(left[key], right[key]))
  );
}

export function fieldPathKey(path: FieldPath): string {
  return JSON.stringify(path);
}

export function parseFieldPathKey(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(key);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function sameFieldPath(left: FieldPath, right: FieldPath): boolean {
  return left.length === right.length && left.every((segment, index) => segment === right[index]);
}

export function normalizeFieldPath(path: FieldPath): string[] {
  if (!Array.isArray(path) || path.length === 0 || path.some((segment) => typeof segment !== "string" || !segment)) {
    throw new Error("A field path needs at least one non-empty segment.");
  }
  return [...path];
}

/** Renames `path` when it addresses `target` or one of its descendants. */
export function renameFieldPath(path: FieldPath, target: FieldPath, newName: string): string[] {
  const next = [...path];
  if (target.length > 0 && next.length >= target.length && target.every((segment, index) => next[index] === segment)) {
    next[target.length - 1] = newName;
  }
  return next;
}

/** Mutable builder for object-shaped fragments addressed by field paths. */
export class FragmentBuilder {
  private readonly root: JsonSchemaObject = {};

  objectAt(path: FieldPath): JsonSchemaObject {
    let current = this.root;
    for (const segment of path) {
      const properties = this.propertiesOf(current);
      const existing = properties[segment];
      if (isRecord(existing)) {
        current = existing;
      } else {
        const created: JsonSchemaObject = {};
        setOwn(properties, segment, created);
        current = created;
      }
    }
    return current;
  }

  setProperty(path: FieldPath, fragment: SchemaFragment): void {
    const parent = this.objectAt(path.slice(0, -1));
    setOwn(this.propertiesOf(parent), path[path.length - 1], fragment as JsonSchemaObject);
  }

  addRequired(path: FieldPath): void {
    const parent = this.objectAt(path.slice(0, -1));
    const name = path[path.length - 1];
    parent.required ??= [];
    if (!parent.required.includes(name)) parent.required.push(name);
  }

  merge(path: FieldPath, fragment: JsonSchemaObject): void {
    const target = this.objectAt(path);
    for (const [key, value] of Object.entries(fragment)) {
      setOwn(target, key, cloneJsonCompatible(value));
    }
  }

  build(): JsonSchemaObject {
    return this.root;
  }

  private propertiesOf(object: JsonSchemaObject): Record<string, JsonSchemaObject> {
    object.properties ??= {};
    return object.properties;
  }
}

export function setOwn(target: object, key: string, value: unknown): void {
  Object.defineProperty(target, key, { value, writable: true, enumerable: true, configurable: true });
}

/** Rewrites references to a renamed field inside a raw fragment. */
export function renameFieldInFragment(fragment: SchemaFragment, target: FieldPath, newName: string): SchemaFragment {
  if (!isRecord(fragment) || target.length === 0) return fragment;
  const next = cloneJsonCompatible(fragment);
  renameIn(next, target, newName);
  return next;
}

function renameIn(object: JsonSchemaObject, target: FieldPath, newName: string): void {
  const [head, ...tail] = target;
  const properties = isRecord(object.properties) ? object.properties : undefined;
  if (tail.length === 0) {
    if (properties && Object.hasOwn(properties, head)) {
      const renamed: Record<string, JsonSchemaObject> = {};
      for (const [key, value] of Object.entries(properties)) {
        setOwn(renamed, key === head ? newName : key, value);
      }
      object.properties = renamed;
    }
    if (Array.isArray(object.required)) {
      object.required = object.required.map((name) => (name === head ? newName : name));
    }
  } else if (properties && isRecord(properties[head])) {
    renameIn(properties[head], tail, newName);
  }
  for (const key of ["allOf", "anyOf", "oneOf"] as const) {
    const list = object[key];
    if (Array.isArray(list)) {
      for (const entry of list) if (isRecord(entry)) renameIn(entry, target, newName);
    }
  }
  for (const key of ["not", "if", "then", "else"]) {
    const entry = object[key];
    if (isRecord(entry)) renameIn(entry, target, newName);
  }
}

/** Collects the property paths a raw fragment refers to. */
export function collectFragmentPaths(fragment: SchemaFragment | undefined, base: FieldPath = []): string[][] {
  if (!isRecord(fragment)) return [];
  const found = new Map<string, string[]>();
  const add = (path: string[]) => found.set(fieldPathKey(path), path);
  if (Array.isArray(fragment.required)) {
    for (const name of fragment.required) if (typeof name === "string") add([...base, name]);
  }
  if (isRecord(fragment.properties)) {
    for (const [name, child] of Object.entries(fragment.properties)) {
      const path = [...base, name];
      const nested = isRecord(child) ? collectFragmentPaths(child, path) : [];
      const ownKeys = isRecord(child) ? Object.keys(child).filter((key) => key !== "properties" && key !== "required") : [];
      if (nested.length === 0 || ownKeys.length > 0) add(path);
      for (const entry of nested) add(entry);
    }
  }
  for (const key of ["allOf", "anyOf", "oneOf"] as const) {
    const list = fragment[key];
    if (Array.isArray(list)) {
      for (const entry of list) for (const path of collectFragmentPaths(entry, base)) add(path);
    }
  }
  for (const key of ["not", "if", "then", "else"]) {
    const entry = fragment[key];
    if (isRecord(entry)) for (const path of collectFragmentPaths(entry, base)) add(path);
  }
  return [...found.values()];
}
