import { describe, expect, it } from "vitest";
import { documentFromJSON } from "@jsonschema-editor/json-schema";
import {
  Category,
  Categorization,
  Control,
  Group,
  HorizontalLayout,
  Label,
  Step,
  Stepper,
  VerticalLayout,
} from "../model/index.js";
import {
  getArrayItemLabelValue,
  listElementLabelPropSuggestions,
  readElementLabelProp,
} from "./array-item-label.js";
import {
  listControlScopeSuggestions,
  listDetailControlScopeSuggestions,
  listUsedControlScopes,
} from "./control-scope-suggestions.js";
import { syncUiI18nPrefix } from "./sync-ui-i18n-prefix.js";
import {
  getUiAttributeValue,
  listUiAttributeFields,
  patchUiAttribute,
} from "./ui-attributes.js";
import {
  adjustUiPathAfterRemoval,
  canAcceptUiChild,
  canMoveUiElementTo,
  changeUiLayoutKind,
  controlAllowsDetail,
  controlPathOfDetail,
  createUiElement,
  ensureControlDetailLayout,
  findEnclosingDetailPath,
  getUiElementAt,
  getUiElementLabel,
  getUiInsertParentPath,
  insertUiElement,
  isAncestorPath,
  isSameOrAncestorPath,
  listUiChildren,
  moveUiElement,
  moveUiElementTo,
  parseUiPathKey,
  removeUiElement,
  updateControlOption,
  updateControlScope,
  updateElementLabel,
  updateLabelText,
} from "./ui-editor.js";
import { relocateUiLabelMessages } from "./ui-label-messages.js";
import { createPaletteUiElement } from "./ui-palette.js";
import {
  collectControlScopesFromUi,
  collectRequiredControlScopes,
  insertControlForScope,
  parentScopeOf,
  syncUiSchemaWithSchema,
} from "./ui-schema-sync.js";
import {
  formatValidationError,
  mapErrorToScope,
} from "../validation/schema-validator.js";

const translate = (key: string) => key;

describe("ui editor remaining branches", () => {
  it("labels elements and rejects invalid paths", () => {
    expect(getUiElementLabel(new Control("#/properties/name"))).toBe("#/properties/name");
    expect(getUiElementLabel(new Group())).toBe("Group");
    expect(getUiElementLabel(new Category())).toBe("Category");
    expect(getUiElementLabel(new Step())).toBe("Step");
    expect(getUiElementLabel(new Label("Hinweis"))).toBe("Hinweis");
    expect(getUiElementLabel(new Categorization())).toBe("Categorization");
    expect(getUiElementLabel(new Stepper())).toBe("Stepper");
    expect(getUiElementLabel(new VerticalLayout())).toBe("VerticalLayout");
    expect(parseUiPathKey("")).toEqual([]);
    expect(parseUiPathKey("root")).toEqual([]);
    expect(parseUiPathKey("0.detail.1")).toEqual([0, "detail", 1]);
    expect(findEnclosingDetailPath([0, 1])).toBeNull();
    expect(() => controlPathOfDetail([0])).toThrow("Kein Detail-Pfad");
    expect(() => getUiElementAt(new VerticalLayout(), ["detail"])).toThrow("Kein Detail");
    expect(() => getUiElementAt(new Control("#"), [0])).toThrow("Kein Layout");
    expect(() => getUiElementAt(new VerticalLayout(), [0])).toThrow("Kind an Index 0 fehlt");
  });

  it("moves, inserts, and removes nested controls", () => {
    let root = new VerticalLayout();
    const group = new Group("A");
    group.addChild(new Control("#/properties/a", "A"));
    group.addChild(new Control("#/properties/b", "B"));
    const other = new Group("C");
    other.addChild(new Control("#/properties/c", "C"));
    root.addChild(group);
    root.addChild(other);
    const arrayControl = new Control("#/properties/tags", "Tags");
    arrayControl.detail = new Label("not-a-layout");
    root.addChild(arrayControl);

    root = ensureControlDetailLayout(root, [2]) as VerticalLayout;
    expect((getUiElementAt(root, [2]) as Control).detail).toBeInstanceOf(VerticalLayout);
    expect(ensureControlDetailLayout(root, [0])).toBe(root);

    root = insertUiElement(root, [2, "detail"], new Control("#/properties/label", "Label")) as VerticalLayout;
    expect(listUiChildren(getUiElementAt(root, [2]), [2])).toEqual([[2, "detail"]]);
    expect(listUiChildren(getUiElementAt(root, [2, "detail"]), [2, "detail"])).toEqual([
      [2, "detail", 0],
      [2, "detail", 1],
    ]);
    expect(listUiChildren(new Control("#"), [])).toEqual([]);

    expect(canMoveUiElementTo(root, [], [0], 0)).toBe(false);
    expect(canMoveUiElementTo(root, [2, "detail"], [0], 0)).toBe(false);
    expect(canMoveUiElementTo(root, [0], [0, 0], 0)).toBe(false);
    expect(canMoveUiElementTo(root, [0, 0], [0], 0)).toBe(false);
    expect(canMoveUiElementTo(root, [0, 0], [99], 0)).toBe(false);
    expect(canMoveUiElementTo(root, [0, 0], [1], 0)).toBe(true);
    expect(canAcceptUiChild(new Control("#"), new Label("x"))).toBe(false);

    const moved = moveUiElementTo(root, [0, 0], [1], 0) as VerticalLayout;
    expect(getUiElementLabel(getUiElementAt(moved, [1, 0]))).toBe("A");
    expect(moveUiElementTo(root, [0], [0], 0)).toBe(root);
    expect(moveUiElement(root, [0, "detail"], [0, 1])).toBe(root);
    expect(moveUiElement(root, [0, 0], [1, 0])).toBe(root);
    expect(moveUiElement(root, [2, 0], [2, 0])).toBe(root);

    expect(adjustUiPathAfterRemoval([1, 0], [])).toEqual([1, 0]);
    expect(adjustUiPathAfterRemoval([2, "detail", 0], [2, "detail"])).toEqual([2]);
    expect(adjustUiPathAfterRemoval([0], [2, "detail"])).toEqual([0]);
    expect(adjustUiPathAfterRemoval([0], [2])).toEqual([0]);
    expect(adjustUiPathAfterRemoval([2, 1], [1])).toEqual([1, 1]);
    expect(adjustUiPathAfterRemoval([1, 2], [1, 0])).toEqual([1, 1]);

    const withoutDetail = removeUiElement(root, [2, "detail"]) as VerticalLayout;
    expect((getUiElementAt(withoutDetail, [2]) as Control).detail).toBeUndefined();
    expect(removeUiElement(root, ["detail"])).toBe(root);
    expect(() => removeUiElement(root, [2, 0])).toThrow();

    expect(isAncestorPath([0], [0])).toBe(false);
    expect(isSameOrAncestorPath([0], [0])).toBe(true);
    expect(getUiInsertParentPath(root, [])).toEqual([]);
    expect(getUiInsertParentPath(root, [2, "detail", 0])).toEqual([2, "detail"]);
    expect(getUiInsertParentPath(root, [9])).toEqual([]);
    expect(getUiInsertParentPath(root, [0, 0])).toEqual([0]);
    const plain = new Control("#/properties/name");
    const withPlain = insertUiElement(root, [], plain) as VerticalLayout;
    expect(getUiInsertParentPath(withPlain, [3])).toEqual([]);
    expect(controlAllowsDetail(new Label("x"))).toBe(false);
    expect(controlAllowsDetail(getUiElementAt(root, [2]))).toBe(true);

    const document = documentFromJSON({
      type: "object",
      properties: {
        tags: { type: "array", items: { type: "object", properties: { label: { type: "string" } } } },
        name: { type: "string" },
      },
    });
    const tagsControl = new Control("#/properties/tags", "Tags");
    const tagsRoot = new VerticalLayout();
    tagsRoot.addChild(tagsControl);
    expect(getUiInsertParentPath(tagsRoot, [0], document)).toEqual([0, "detail"]);
    expect(controlAllowsDetail(tagsControl, document)).toBe(true);
  });

  it("updates labels, layouts, and options", () => {
    const root = new VerticalLayout();
    root.addChild(new Control("#/properties/name", "Name"));
    root.addChild(new Group("Person"));
    root.addChild(new Label("Hinweis"));
    root.addChild(new Category("Tab"));
    root.addChild(new Step("Schritt"));

    expect(updateControlScope(root, [1], "#")).toBe(root);
    expect(updateControlOption(root, [1], "format", "radio")).toBe(root);
    let next = updateControlOption(root, [0], "format", "radio");
    next = updateControlOption(next, [0], "format", "");
    expect((getUiElementAt(next, [0]) as Control).options?.format).toBeUndefined();
    expect(changeUiLayoutKind(root, [0], "Group")).toBe(root);
    next = changeUiLayoutKind(root, [1], "Group", undefined, translate);
    expect(getUiElementLabel(getUiElementAt(next, [1]))).toBe("Person");
    next = changeUiLayoutKind(root, [1], "HorizontalLayout", undefined, translate);
    expect(getUiElementAt(next, [1])).toBeInstanceOf(HorizontalLayout);
    expect(updateElementLabel(root, [0], "X")).toBe(root);
    next = updateElementLabel(root, [3], "  ");
    expect(getUiElementLabel(getUiElementAt(next, [3]))).toBe("Category");
    expect(updateLabelText(root, [0], "x")).toBe(root);
    expect(createUiElement("VerticalLayout").elementKind).toBe("VerticalLayout");
    expect(getUiElementLabel(createUiElement("Control"))).toBe("uiDefaults.controlLabel");
    expect(getUiElementLabel(createUiElement("Group"))).toBe("uiDefaults.groupLabel");
    expect(getUiElementLabel(createUiElement("Label"))).toBe("uiDefaults.labelText");
    expect(getUiElementLabel(createUiElement("Category"))).toBe("uiDefaults.categoryLabel");
    expect(getUiElementLabel(createUiElement("Step"))).toBe("uiDefaults.stepLabel");
  });

  it("covers attribute, suggestion, sync, and validation branches", () => {
    const document = documentFromJSON({
      title: "Person",
      type: "object",
      properties: {
        name: { type: "string", title: "Name" },
        address: {
          type: "object",
          properties: { city: { type: "string", title: "Ort" } },
        },
        tags: {
          type: "array",
          items: {
            type: "object",
            properties: { label: { type: "string" }, nested: { type: "object" } },
          },
        },
        choice: { oneOf: [{ type: "string" }, { type: "number" }] },
      },
    });

    const category = new Category("Tab");
    const step = new Step("Schritt");
    expect(listUiAttributeFields(category).map((field) => field.name)).toEqual(["label"]);
    expect(listUiAttributeFields(step, null, { includeI18n: true }).map((field) => field.name)).toEqual([
      "label",
      "i18n",
    ]);
    expect(listUiAttributeFields(new VerticalLayout())).toEqual([]);
    expect(getUiAttributeValue(category, "label")).toBe("Tab");
    expect(getUiAttributeValue(step, "label")).toBe("Schritt");
    expect(getUiAttributeValue(new Label("Hinweis"), "text")).toBe("Hinweis");
    expect(getUiAttributeValue(new Label("Hinweis"), "scope")).toBeUndefined();
    const tagged = new Control("#/properties/tags");
    tagged.setCustomAttribute?.("elementLabelProp", ["person", "name"]);
    expect(getUiAttributeValue(new Group("G"), "elementLabelProp")).toBe("");
    const arrayControl = new Control("#/properties/tags", "Tags");
    expect(listUiAttributeFields(arrayControl, document).some((field) => field.name === "elementLabelProp")).toBe(
      true,
    );

    let root = new VerticalLayout();
    root.addChild(arrayControl);
    root = patchUiAttribute(root, [0], "elementLabelProp", "  ") as VerticalLayout;
    root = patchUiAttribute(root, [0], "scope", "#/properties/name") as VerticalLayout;
    root = patchUiAttribute(root, [0], "i18n", "  ") as VerticalLayout;
    expect(patchUiAttribute(root, [0], "label", "Name")).not.toBe(root);

    expect(parentScopeOf("#")).toBe("#");
    expect(parentScopeOf("#/properties/address/properties/city")).toBe("#/properties/address");
    expect(collectRequiredControlScopes(document.root, "#").map((entry) => entry.scope)).toEqual(
      expect.arrayContaining(["#/properties/name", "#/properties/choice"]),
    );
    expect(listControlScopeSuggestions(null)).toEqual([]);
    expect(listControlScopeSuggestions(document, { excludeScopes: ["#/properties/name"] }).length).toBeGreaterThan(
      0,
    );

    const stepper = new Stepper();
    const syncedStepper = syncUiSchemaWithSchema(document, stepper) as Stepper;
    expect(syncedStepper.elementKind).toBe("Stepper");
    expect(syncedStepper.elements.length).toBe(1);
    expect(collectControlScopesFromUi(syncedStepper)).toEqual(
      expect.arrayContaining([
        "#/properties/name",
        "#/properties/address/properties/city",
        "#/properties/tags",
        "#/properties/choice",
      ]),
    );
    const categorization = syncUiSchemaWithSchema(document, new Categorization()) as Categorization;
    expect(categorization.elementKind).toBe("Categorization");
    expect(categorization.elements.length).toBe(1);
    expect(collectControlScopesFromUi(categorization)).toContain("#/properties/address/properties/city");

    const nestedStepper = new Stepper();
    const nestedStep = new Step("Auftrag");
    const nestedTabs = new Categorization();
    const nestedCategory = new Category("Finanzierung");
    nestedCategory.addChild(new Control("#/properties/name", "Name"));
    nestedTabs.addChild(nestedCategory);
    nestedStep.addChild(nestedTabs);
    nestedStepper.addChild(nestedStep);
    const reused = documentFromJSON({
      type: "object",
      properties: {
        name: { type: "string", title: "Name" },
        home: { $ref: "#/$defs/Address" },
        homes: { type: "array", items: { $ref: "#/$defs/Address" } },
      },
      $defs: {
        Address: {
          type: "object",
          title: "Address",
          properties: {
            street: { type: "string", title: "Street" },
            city: { type: "string", title: "City" },
          },
        },
      },
    });
    const syncedReused = syncUiSchemaWithSchema(reused, nestedStepper) as Stepper;
    const reusedScopes = collectControlScopesFromUi(syncedReused);
    expect(reusedScopes).toEqual(
      expect.arrayContaining([
        "#/properties/home/properties/street",
        "#/properties/home/properties/city",
        "#/properties/homes",
      ]),
    );
    const lastStep = syncedReused.elements[0] as Step;
    expect(lastStep.elements[0]?.elementKind).toBe("Categorization");
    expect((lastStep.elements[0] as Categorization).elements.every((child) => child.elementKind === "Category")).toBe(
      true,
    );
    const inserted = insertControlForScope(new VerticalLayout(), "#/properties/address/properties/city", "Ort");
    expect(inserted.elementKind).toBe("VerticalLayout");
    const withParent = new VerticalLayout();
    withParent.addChild(new Control("#/properties/address", "Adresse"));
    const withSibling = insertControlForScope(withParent, "#/properties/name", "Name") as VerticalLayout;
    expect(withSibling.elements.length).toBe(2);

    const detailRoot = new VerticalLayout();
    const tags = new Control("#/properties/tags", "Tags");
    tags.detail = new VerticalLayout();
    detailRoot.addChild(tags);
    expect(listDetailControlScopeSuggestions(document, detailRoot, [0]).length).toBeGreaterThan(0);
    expect(listDetailControlScopeSuggestions(null, detailRoot, [0, "detail"])).toEqual([]);
    expect(listDetailControlScopeSuggestions(document, detailRoot, [9, "detail"]).length).toBeGreaterThan(0);
    expect(listUsedControlScopes(detailRoot, { ignorePath: [0], skipDetail: true })).toEqual([]);
    expect(listUsedControlScopes(detailRoot, { subtreeRoot: [0, "detail"] })).toEqual([]);

    expect(readElementLabelProp({ elementLabelProp: ["ok", 1] })).toBeUndefined();
    expect(readElementLabelProp({ elementLabelProp: "  " })).toBeUndefined();
    expect(getArrayItemLabelValue({ person: { name: "Ada" } }, "person.name")).toBe("Ada");
    expect(getArrayItemLabelValue({ label: null }, "label")).toBe("");
    expect(listElementLabelPropSuggestions(document, "#/properties/name")).toEqual([]);
    expect(listElementLabelPropSuggestions(undefined, "#/properties/tags")).toEqual([]);

    const unlabeled = createPaletteUiElement("Control", {
      root: new VerticalLayout(),
      document,
      translate,
    });
    expect(unlabeled).toBeInstanceOf(Control);
    const usedRoot = new VerticalLayout();
    for (const suggestion of listControlScopeSuggestions(document)) {
      usedRoot.addChild(new Control(suggestion.scope, suggestion.label));
    }
    const fallback = createPaletteUiElement("Control", {
      root: usedRoot,
      document,
      translate,
    }) as Control;
    expect(fallback.scope).toBe("#/properties/field");

    const group = new Group("Person");
    group.i18n = "old";
    const layout = new VerticalLayout();
    layout.addChild(group);
    const synced = syncUiI18nPrefix(layout, [0], document, { en: { "old.label": "Person" } });
    expect(synced.changed).toBe(true);
    expect(syncUiI18nPrefix(synced.root, [0], document, synced.messages).changed).toBe(false);
    expect(relocateUiLabelMessages({ en: { "a.label": "A" } }, "a", "a")).toEqual({
      en: { "a.label": "A" },
    });

    const t = (key: string, params?: Record<string, string | number>) =>
      params ? `${key}:${params.limit ?? ""}` : key;
    expect(formatValidationError({ keyword: "minLength", params: { limit: 2 }, instancePath: "", schemaPath: "", message: "" }, t)).toBe(
      "form.validation.minLength:2",
    );
    expect(formatValidationError({ keyword: "maxLength", params: {}, instancePath: "", schemaPath: "", message: "" }, t)).toBe(
      "form.validation.maxLength:",
    );
    expect(formatValidationError({ keyword: "minimum", params: { limit: 1 }, instancePath: "", schemaPath: "", message: "" }, t)).toBe(
      "form.validation.minimum:1",
    );
    expect(formatValidationError({ keyword: "maximum", params: { limit: 9 }, instancePath: "", schemaPath: "", message: "" }, t)).toBe(
      "form.validation.maximum:9",
    );
    expect(formatValidationError({ keyword: "pattern", params: {}, instancePath: "", schemaPath: "", message: "" }, t)).toBe(
      "form.validation.pattern",
    );
    expect(formatValidationError({ keyword: "format", params: {}, instancePath: "", schemaPath: "", message: "" }, t)).toBe(
      "form.validation.format",
    );
    expect(formatValidationError({ keyword: "type", params: {}, instancePath: "", schemaPath: "", message: "" }, t)).toBe(
      "form.validation.type",
    );
    expect(formatValidationError({ keyword: "enum", params: {}, instancePath: "", schemaPath: "", message: "" }, t)).toBe(
      "form.validation.enum",
    );
    expect(formatValidationError({ keyword: "const", params: {}, instancePath: "", schemaPath: "", message: "nope" }, t)).toBe(
      "nope",
    );
    expect(formatValidationError({ keyword: "const", params: {}, instancePath: "", schemaPath: "" }, t)).toBe(
      "form.validation.invalid",
    );
    expect(
      mapErrorToScope({
        keyword: "required",
        instancePath: "/name",
        schemaPath: "#/required",
        params: {},
        message: "required",
      }),
    ).toBe("#/properties/name");
    expect(
      mapErrorToScope({
        keyword: "additionalProperties",
        instancePath: "",
        schemaPath: "#/additionalProperties",
        params: {},
        message: "extra",
      }),
    ).toBe("#");
  });
});
