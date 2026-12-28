import {
  IntegerSchema,
  NumberSchema,
  ObjectSchema,
  StringSchema,
  type SchemaNode,
} from "../../model/index.js";
import {
  getNodeAtPath,
  getPropertyParentPathInDocument,
  isDefRootPath,
} from "../schema-document.js";
import type { SchemaKeywordContext } from "./schema-keyword-strategy.js";

export function isStringNode(node: SchemaNode): node is StringSchema {
  return node instanceof StringSchema;
}

export function isNumericNode(node: SchemaNode): node is NumberSchema | IntegerSchema {
  return node instanceof NumberSchema || node instanceof IntegerSchema;
}

export function readOptionalNumber(value: number | undefined): number | undefined {
  return value ?? undefined;
}

export function writeOptionalNumber(value: unknown): number | undefined {
  return value === undefined || value === "" ? undefined : Number(value);
}

export function writeOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

export function propertyNameFromContext(context: SchemaKeywordContext): string | null {
  const path = context.path;
  if (!path) return null;
  if (isDefRootPath(path)) return path[1] ?? null;
  if (!path.length) return null;
  const last = path[path.length - 1];
  if (last === "items" || last === "allOf" || last === "anyOf" || last === "oneOf") return null;
  if (/^\d+$/.test(last)) return null;
  return last;
}

export function parentObjectFromContext(context: SchemaKeywordContext): ObjectSchema | null {
  if (!context.document || !context.path) return null;
  const parentPath = getPropertyParentPathInDocument(context.path);
  if (!parentPath) return null;
  try {
    const parent = getNodeAtPath(context.document, parentPath);
    return parent instanceof ObjectSchema ? parent : null;
  } catch {
    return null;
  }
}
