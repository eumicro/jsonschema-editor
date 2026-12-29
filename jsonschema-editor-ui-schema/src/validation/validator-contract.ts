import type { SchemaFragment } from "@jsonschema-editor/json-schema";

export interface SchemaValidationError {
  readonly keyword: string;
  readonly instancePath: string;
  readonly schemaPath: string;
  readonly params: Record<string, unknown>;
  readonly message?: string;
}

export interface SchemaValidationResult {
  readonly valid: boolean;
  readonly errors: readonly SchemaValidationError[];
}

/** Checks a value against a JSON Schema fragment. */
export interface SchemaValidator {
  validate(schema: SchemaFragment, value: unknown): SchemaValidationResult;
  /** Prepares a fragment for repeated checks. Throws when the fragment cannot be used. */
  prepare?(schema: SchemaFragment): void;
}

export function prepareSchema(validator: SchemaValidator, schema: SchemaFragment): void {
  if (validator.prepare) validator.prepare(schema);
  else validator.validate(schema, undefined);
}
