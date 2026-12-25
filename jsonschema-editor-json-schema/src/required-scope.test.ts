import { describe, expect, it } from "vitest";
import { documentFromJSON } from "./document.js";
import { isRequiredAtScope } from "./required-scope.js";

describe("isRequiredAtScope", () => {
  it("detects required object, nested, array, and composition properties", () => {
    const document = documentFromJSON({
      type: "object",
      required: ["name"],
      properties: {
        name: { type: "string" },
        address: {
          type: "object",
          required: ["city"],
          properties: { city: { type: "string" } },
        },
        tags: {
          type: "array",
          items: {
            type: "object",
            required: ["label"],
            properties: { label: { type: "string" } },
          },
        },
        choice: {
          oneOf: [
            {
              type: "object",
              required: ["kind"],
              properties: { kind: { type: "string" } },
            },
          ],
        },
      },
    });

    expect(isRequiredAtScope(document, "#")).toBe(false);
    expect(isRequiredAtScope(document, "#/properties/name")).toBe(true);
    expect(isRequiredAtScope(document, "#/properties/address/properties/city")).toBe(true);
    expect(isRequiredAtScope(document, "#/properties/address/properties/zip")).toBe(false);
    expect(isRequiredAtScope(document, "#/properties/tags/items/0")).toBe(false);
    expect(isRequiredAtScope(document, "#/properties/tags/items/0/properties/label")).toBe(true);
    expect(isRequiredAtScope(document, "#/properties/choice/properties/kind")).toBe(true);
    expect(isRequiredAtScope(document, "#/properties/missing/properties/name")).toBe(false);
  });
});
