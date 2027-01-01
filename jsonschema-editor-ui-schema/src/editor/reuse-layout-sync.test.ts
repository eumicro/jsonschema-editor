import { describe, expect, it } from "vitest";
import { documentFromJSON } from "@jsonschema-editor/json-schema";
import { Control, Group, VerticalLayout } from "../model/index.js";
import { getUiElementAt } from "./ui-editor.js";
import { collectControlScopesFromUi, syncUiSchemaWithSchema } from "./ui-schema-sync.js";

function reusedDefinitionDocument() {
  return documentFromJSON({
    type: "object",
    properties: {
      firstUse: { $ref: "#/$defs/Place" },
      secondUse: { $ref: "#/$defs/Place" },
      manyUses: { type: "array", items: { $ref: "#/$defs/Place" } },
    },
    $defs: {
      Place: {
        type: "object",
        title: "Place",
        properties: {
          alpha: { type: "string", title: "Alpha" },
          beta: { type: "string", title: "Beta" },
        },
      },
    },
  });
}

function groupByLabel(root: VerticalLayout, label: string): Group | undefined {
  return root.elements.find((element): element is Group => element instanceof Group && element.label === label);
}

describe("reuse layout sync", () => {
  it("gives each reference and array reuse its own layout from the definition fields", () => {
    const document = reusedDefinitionDocument();
    const synced = syncUiSchemaWithSchema(document, new VerticalLayout()) as VerticalLayout;

    const first = groupByLabel(synced, "firstUse");
    const second = groupByLabel(synced, "secondUse");
    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    expect(collectControlScopesFromUi(first!)).toEqual([
      "#/properties/firstUse/properties/alpha",
      "#/properties/firstUse/properties/beta",
    ]);
    expect(collectControlScopesFromUi(second!)).toEqual([
      "#/properties/secondUse/properties/alpha",
      "#/properties/secondUse/properties/beta",
    ]);

    const arrayControl = synced.elements.find(
      (element): element is Control => element instanceof Control && element.scope === "#/properties/manyUses",
    );
    expect(arrayControl?.detail).toBeTruthy();
    expect(collectControlScopesFromUi(arrayControl!.detail!)).toEqual([
      "#/properties/alpha",
      "#/properties/beta",
    ]);

    const loose = synced.elements.filter((element) => element instanceof Control);
    expect(loose.map((control) => control.scope)).toEqual(["#/properties/manyUses"]);
  });

  it("keeps independently editable layouts when a nested object sits inside a reused definition", () => {
    const document = documentFromJSON({
      type: "object",
      properties: {
        home: { $ref: "#/$defs/Place" },
      },
      $defs: {
        Place: {
          type: "object",
          properties: {
            geo: {
              type: "object",
              properties: {
                lat: { type: "number" },
                lon: { type: "number" },
              },
            },
            label: { type: "string" },
          },
        },
      },
    });
    const synced = syncUiSchemaWithSchema(document, new VerticalLayout()) as VerticalLayout;
    const home = groupByLabel(synced, "home");
    expect(home).toBeTruthy();
    const nested = home!.elements[0];
    expect(nested?.elementKind).toBe("VerticalLayout");
    const geo = (nested as VerticalLayout).elements.find(
      (element): element is Group => element instanceof Group && element.label === "geo",
    );
    expect(geo).toBeTruthy();
    expect(collectControlScopesFromUi(geo!)).toEqual([
      "#/properties/home/properties/geo/properties/lat",
      "#/properties/home/properties/geo/properties/lon",
    ]);
    expect(collectControlScopesFromUi(home!)).toContain("#/properties/home/properties/label");
    expect(getUiElementAt(synced, [0])).toBe(home);
  });
});
