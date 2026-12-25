import { describe, expect, it } from "vitest";
import { relationExtension } from "./relation-extension.js";

describe("relationExtension", () => {
  it("registers reference and snapshot form fields", () => {
    expect(relationExtension.formFields?.map((field) => field.id)).toEqual([
      "react-ext-relation-reference",
      "react-ext-relation-snapshot",
    ]);
  });
});
