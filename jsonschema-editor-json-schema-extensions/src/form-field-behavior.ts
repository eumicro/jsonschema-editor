import type { SchemaNode } from "@jsonschema-editor/json-schema";
import { COMPUTED_ATTRIBUTE } from "./computed.js";
import { isFieldHidden, isFieldReadOnly } from "./field-flags.js";

function isComputedSchemaField(node: SchemaNode | undefined): boolean {
  const raw = node?.getCustomAttribute(COMPUTED_ATTRIBUTE);
  return raw !== undefined && raw !== null && typeof raw === "object";
}

/** Form runtime: explicit read-only, form-wide read-only, or a derived computed value. */
export function isSchemaFieldReadOnly(
  node: SchemaNode | undefined,
  formReadonly = false,
): boolean {
  if (formReadonly) return true;
  if (isFieldReadOnly(node)) return true;
  return isComputedSchemaField(node);
}

export function isSchemaFieldHidden(node: SchemaNode | undefined): boolean {
  return isFieldHidden(node);
}
