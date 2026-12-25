import { describe, expect, it } from "vitest";
import { StringSchema } from "@jsonschema-editor/json-schema";
import { COMPUTED_ATTRIBUTE } from "./computed.js";
import { HIDDEN_ATTRIBUTE, READ_ONLY_ATTRIBUTE } from "./field-flags.js";
import { isSchemaFieldHidden, isSchemaFieldReadOnly } from "./form-field-behavior.js";

describe("form field behavior", () => {
  it("treats read-only, hidden, and computed fields from the shared flags", () => {
    const node = new StringSchema();
    expect(isSchemaFieldReadOnly(node)).toBe(false);
    expect(isSchemaFieldHidden(node)).toBe(false);

    node.setCustomAttribute(READ_ONLY_ATTRIBUTE, true);
    node.setCustomAttribute(HIDDEN_ATTRIBUTE, true);
    expect(isSchemaFieldReadOnly(node)).toBe(true);
    expect(isSchemaFieldHidden(node)).toBe(true);

    const computed = new StringSchema();
    computed.setCustomAttribute(COMPUTED_ATTRIBUTE, { expression: "1" });
    expect(isSchemaFieldReadOnly(computed)).toBe(true);
    expect(isSchemaFieldReadOnly(new StringSchema(), true)).toBe(true);
  });
});
