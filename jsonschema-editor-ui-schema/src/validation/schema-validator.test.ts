import { describe, expect, it } from "vitest";
import { documentFromJSON } from "@jsonschema-editor/json-schema";
import {
  createFormValidator,
  formatValidationError,
  instancePathToScope,
  registerFormFormat,
  validateFormData,
} from "./schema-validator.js";

const t = (key: string) => key;

describe("schema-validator", () => {
  it("maps instance paths to scopes", () => {
    expect(instancePathToScope("/name")).toBe("#/properties/name");
  });

  it("formats required errors", () => {
    expect(
      formatValidationError(
        {
          keyword: "required",
          instancePath: "",
          schemaPath: "#/required",
          params: { missingProperty: "name" },
          message: "required",
        },
        t,
      ),
    ).toBe("form.validation.required");
  });

  it("rejects invalid form data", () => {
    const document = documentFromJSON({
      type: "object",
      properties: { name: { type: "string", minLength: 2 } },
      required: ["name"],
    });
    const validate = createFormValidator(document.toJSON());
    const errors = validateFormData(validate, { name: "" }, t, document);
    expect(errors.size).toBeGreaterThan(0);
  });

  it("applies a registered string format", () => {
    registerFormFormat("phone", (value) => typeof value === "string" && value.startsWith("+"));
    const validate = createFormValidator({
      type: "object",
      properties: { phone: { type: "string", format: "phone" } },
    });
    const errors = validateFormData(validate, { phone: "123" }, t);
    expect(errors.get("#/properties/phone")?.length).toBeGreaterThan(0);
  });

  it("throws when the schema cannot be compiled", () => {
    expect(() => createFormValidator({ type: 1 } as never)).toThrow();
  });
});
