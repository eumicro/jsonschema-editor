import {
  listArrayItemTypeOptions as listArrayItemTypeOptionsShared,
  listExtensionTypeOptions as listExtensionTypeOptionsShared,
  listObjectPropertyTypeOptions as listObjectPropertyTypeOptionsShared,
  listSchemaChangeTypeOptions as listSchemaChangeTypeOptionsShared,
  type SchemaEditorTypeOption,
} from "@jsonschema-editor/json-schema";
import { listSchemaTypeExtensions } from "../registry/schema-type-extension-registry.js";

export type { SchemaEditorTypeOption };
export {
  COMPOSITE_SCHEMA_KINDS,
  PRIMITIVE_SCHEMA_KINDS,
  STRING_FORMAT_SCHEMA_KINDS,
} from "@jsonschema-editor/json-schema";

export function listExtensionTypeOptions(): SchemaEditorTypeOption[] {
  return listExtensionTypeOptionsShared(listSchemaTypeExtensions());
}

export function listObjectPropertyTypeOptions(): SchemaEditorTypeOption[] {
  return listObjectPropertyTypeOptionsShared(listSchemaTypeExtensions());
}

export function listSchemaChangeTypeOptions(): SchemaEditorTypeOption[] {
  return listSchemaChangeTypeOptionsShared(listSchemaTypeExtensions());
}

export function listArrayItemTypeOptions(): SchemaEditorTypeOption[] {
  return listArrayItemTypeOptionsShared(listSchemaTypeExtensions());
}
