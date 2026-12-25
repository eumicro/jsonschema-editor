import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import { documentFromJSONWithExtensions } from "@jsonschema-editor/json-schema-extensions";
import { UiSchema } from "@jsonschema-editor/ui-schema/bridge";
import type { JsonSchemaObject } from "@jsonschema-editor/json-schema";
import type { UiSchemaObject } from "@jsonschema-editor/ui-schema";

export type JsonPane = "schema" | "ui" | "data";

export type JsonPaneApplyResult =
  | { ok: true; schema?: SchemaDocument; uiSchema?: UiSchema; formData?: Record<string, unknown> }
  | { ok: false };

function parseJson(text: string): unknown | undefined {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/** Parses a JSON pane edit. Invalid JSON leaves the current models unchanged. */
export function applyJsonPaneEdit(pane: JsonPane, text: string): JsonPaneApplyResult {
  const parsed = parseJson(text);
  if (parsed === undefined) return { ok: false };

  try {
    if (pane === "schema") {
      if (!isRecord(parsed)) return { ok: false };
      return { ok: true, schema: documentFromJSONWithExtensions(parsed as JsonSchemaObject) };
    }
    if (pane === "ui") {
      if (!isRecord(parsed)) return { ok: false };
      return { ok: true, uiSchema: UiSchema.fromJSON(parsed as UiSchemaObject) };
    }
    if (!isRecord(parsed)) return { ok: false };
    return { ok: true, formData: parsed };
  } catch {
    return { ok: false };
  }
}
