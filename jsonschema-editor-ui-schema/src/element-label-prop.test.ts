import { describe, expect, it } from "vitest";
import { omitElementLabelPropFromUi } from "./element-label-prop.js";
import { uiSchemaFromJSON } from "./parse.js";
import type { HorizontalLayout } from "./model/layouts.js";

describe("omitElementLabelPropFromUi", () => {
  it("removes the control that edits the array label property", () => {
    const detail = uiSchemaFromJSON({
      type: "HorizontalLayout",
      elements: [
        { type: "Control", scope: "#/properties/bezeichnung" },
        { type: "Control", scope: "#/properties/betrag" },
      ],
    }) as HorizontalLayout;

    const next = omitElementLabelPropFromUi(detail, "bezeichnung") as HorizontalLayout;
    expect(next.elements).toHaveLength(1);
    expect(next.elements[0]?.toJSON()).toMatchObject({
      type: "Control",
      scope: "#/properties/betrag",
    });
  });
});
