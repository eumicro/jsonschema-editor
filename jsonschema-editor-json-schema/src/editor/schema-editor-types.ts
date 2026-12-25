import {
  ARRAY_ITEM_TYPE_KINDS,
  OBJECT_PROPERTY_KINDS,
} from "./schema-type-kinds.js";

export interface SchemaEditorTypeOption {
  id: string;
  label: string;
}

export interface SchemaEditorExtensionOption {
  id: string;
  label?: string;
}

function toOption(id: string, label?: string): SchemaEditorTypeOption {
  return { id, label: label ?? id };
}

export function listExtensionTypeOptions(
  extensions: readonly SchemaEditorExtensionOption[] = [],
): SchemaEditorTypeOption[] {
  return extensions.map((extension) => toOption(extension.id, extension.label));
}

export function listObjectPropertyTypeOptions(
  extensions: readonly SchemaEditorExtensionOption[] = [],
): SchemaEditorTypeOption[] {
  return [
    ...OBJECT_PROPERTY_KINDS.map((id) => toOption(id)),
    ...listExtensionTypeOptions(extensions),
  ];
}

export function listSchemaChangeTypeOptions(
  extensions: readonly SchemaEditorExtensionOption[] = [],
): SchemaEditorTypeOption[] {
  return listObjectPropertyTypeOptions(extensions);
}

export function listArrayItemTypeOptions(
  extensions: readonly SchemaEditorExtensionOption[] = [],
): SchemaEditorTypeOption[] {
  return [
    ...ARRAY_ITEM_TYPE_KINDS.map((id) => toOption(id)),
    ...listExtensionTypeOptions(extensions),
  ];
}
