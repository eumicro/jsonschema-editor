import type { SchemaDocument, SchemaNode } from "@jsonschema-editor/json-schema";
import {
  addDefinition as addDefinitionShared,
  addObjectPropertyToDocument as addObjectPropertyToDocumentShared,
  getDocumentKindLabel as getDocumentKindLabelShared,
  setArrayItemsInDocument as setArrayItemsInDocumentShared,
  setPropertyKindInDocument as setPropertyKindInDocumentShared,
  type SchemaEditorExtensions,
  type SchemaPath,
} from "@jsonschema-editor/json-schema";
import {
  getSchemaTypeExtension,
  resolveSchemaTypeExtensionId,
} from "../registry/schema-type-extension-registry.js";

export { DEFS_SEGMENT } from "@jsonschema-editor/json-schema";
export {
  addCompositionBranchRef,
  addCompositionBranchToDocument,
  addObjectPropertyRef,
  applyFieldAttributeToDescendants,
  canAddToDefsContainer,
  canDeleteDocumentNode,
  collectDescendantPaths,
  getDocumentNodeLabel,
  getNodeAtPath,
  getPropertyParentPathInDocument,
  isDefRootPath,
  isDefsContainerPath,
  isValidDocumentPath,
  listDocumentChildren,
  removeDefinition,
  removeNodeAtPath,
  renameDefinition,
  renamePropertyInDocument,
  setArrayItemsRefInDocument,
  setPropertyRefInDocument,
  setPropertyRequiredInDocument,
  suggestDefName,
  tryGetNodeAtPath,
  updateNodeAtPath,
} from "@jsonschema-editor/json-schema";

const schemaEditorExtensions: SchemaEditorExtensions = {
  has: (kind) => getSchemaTypeExtension(kind) !== undefined,
  create: (kind) => getSchemaTypeExtension(kind)?.create(),
  resolveId: resolveSchemaTypeExtensionId,
  label: (id) => getSchemaTypeExtension(id)?.label,
};

export function addDefinition(
  document: SchemaDocument,
  kind = "object",
  requestedName?: string,
): SchemaDocument {
  return addDefinitionShared(document, kind, requestedName, schemaEditorExtensions);
}

export function addObjectPropertyToDocument(
  document: SchemaDocument,
  objectPath: SchemaPath,
  kind = "string",
  requestedName?: string,
): SchemaDocument {
  return addObjectPropertyToDocumentShared(
    document,
    objectPath,
    kind,
    requestedName,
    schemaEditorExtensions,
  );
}

export function setPropertyKindInDocument(
  document: SchemaDocument,
  propertyPath: SchemaPath,
  kind: string,
): SchemaDocument {
  return setPropertyKindInDocumentShared(document, propertyPath, kind, schemaEditorExtensions);
}

export function setArrayItemsInDocument(
  document: SchemaDocument,
  arrayPath: SchemaPath,
  kind: string,
): SchemaDocument {
  return setArrayItemsInDocumentShared(document, arrayPath, kind, schemaEditorExtensions);
}

export function getDocumentKindLabel(node: SchemaNode): string {
  return getDocumentKindLabelShared(node, schemaEditorExtensions);
}
