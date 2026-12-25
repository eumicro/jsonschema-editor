import type { SchemaNode } from "@jsonschema-editor/json-schema";
import {
  addObjectProperty as addObjectPropertyShared,
  createSchemaByKind as createSchemaByKindShared,
  getArrayItemsKind as getArrayItemsKindShared,
  getSchemaKindLabel as getSchemaKindLabelShared,
  resolveSchemaDisplayKind as resolveSchemaDisplayKindShared,
  setArrayItems as setArrayItemsShared,
  setPropertyKind as setPropertyKindShared,
  type ArraySchema,
  type SchemaEditorExtensions,
  type SchemaPath,
} from "@jsonschema-editor/json-schema";
import {
  getSchemaTypeExtension,
  resolveSchemaTypeExtensionId,
} from "../registry/schema-type-extension-registry.js";

export type { SchemaPath };
export {
  buildSchemaScope,
  getArrayAtPath,
  getPropertyParentPath,
  getSchemaAtPath,
  getSchemaLabel,
  listSchemaChildren,
  parseTupleBranchPath,
  removeSchemaAtPath,
  renameObjectProperty,
  replaceNodeAtPath,
  resolveArrayPathForItems,
  schemaPathKey,
  setPropertyRequired,
  suggestPropertyName,
  updateSchemaAtPath,
  addCompositionBranch,
} from "@jsonschema-editor/json-schema";

const schemaEditorExtensions: SchemaEditorExtensions = {
  has: (kind) => getSchemaTypeExtension(kind) !== undefined,
  create: (kind) => getSchemaTypeExtension(kind)?.create(),
  resolveId: resolveSchemaTypeExtensionId,
  label: (id) => getSchemaTypeExtension(id)?.label,
};

export function resolveSchemaDisplayKind(node: SchemaNode): string {
  return resolveSchemaDisplayKindShared(node, schemaEditorExtensions);
}

export function getSchemaKindLabel(node: SchemaNode): string {
  return getSchemaKindLabelShared(node, schemaEditorExtensions);
}

export function createSchemaByKind(kind: string): SchemaNode {
  return createSchemaByKindShared(kind, schemaEditorExtensions);
}

export function addObjectProperty(
  root: SchemaNode,
  objectPath: SchemaPath,
  kind = "string",
  requestedName?: string,
): SchemaNode {
  return addObjectPropertyShared(root, objectPath, kind, requestedName, schemaEditorExtensions);
}

export function setPropertyKind(
  root: SchemaNode,
  propertyPath: SchemaPath,
  kind: string,
): SchemaNode {
  return setPropertyKindShared(root, propertyPath, kind, schemaEditorExtensions);
}

export function setArrayItems(root: SchemaNode, arrayPath: SchemaPath, kind: string): SchemaNode {
  return setArrayItemsShared(root, arrayPath, kind, schemaEditorExtensions);
}

export function getArrayItemsKind(array: ArraySchema): string | undefined {
  return getArrayItemsKindShared(array, schemaEditorExtensions);
}
