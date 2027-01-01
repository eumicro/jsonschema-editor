import type { JsonSchemaObject, SchemaDocument } from "@jsonschema-editor/json-schema";
import { documentFromJSONWithExtensions } from "@jsonschema-editor/json-schema-extensions";
import { UiSchema } from "@jsonschema-editor/ui-schema/bridge";

export const EMPTY_SCHEMA_JSON = {
  type: "object",
  title: "Formular",
  properties: {},
} as const;

export function createEmptyDocument(): SchemaDocument {
  return documentFromJSONWithExtensions({
    type: "object",
    title: "Formular",
    properties: {},
  });
}

export function documentFromStored(schemaJson: unknown): SchemaDocument {
  if (schemaJson && typeof schemaJson === "object" && !Array.isArray(schemaJson)) {
    return documentFromJSONWithExtensions(schemaJson as JsonSchemaObject);
  }
  return createEmptyDocument();
}

export function createUiSchema(document: SchemaDocument): UiSchema {
  return UiSchema.generateForSchema(document.root);
}

export function uiSchemaFromStored(uiJson: unknown, document: SchemaDocument): UiSchema {
  if (uiJson && typeof uiJson === "object" && !Array.isArray(uiJson)) {
    return UiSchema.fromJSON(uiJson as Parameters<typeof UiSchema.fromJSON>[0]);
  }
  return createUiSchema(document);
}

export function schemaToJson(document: SchemaDocument): Record<string, unknown> {
  return document.toJSON() as Record<string, unknown>;
}

export function uiSchemaToJson(uiSchema: UiSchema): Record<string, unknown> {
  return uiSchema.toJSON() as Record<string, unknown>;
}
