import { describe, expect, it } from "vitest";
import { documentFromJSON } from "@jsonschema-editor/json-schema";
import {
  Control,
  Group,
  Label,
  VerticalLayout,
} from "../model/index.js";
import {
  getArrayItemLabelValue,
  isArrayControlScope,
  listElementLabelPropSuggestions,
  readElementLabelProp,
  resolveItemLabelProp,
  setArrayItemLabelValue,
} from "./array-item-label.js";
import {
  findControlScopeSuggestion,
  isControlScopeInUse,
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
import { buildUiElementKey } from "./ui-element-key.js";
import {
  canAcceptUiChild,
  changeUiLayoutKind,
  createUiElement,
  ensureControlDetailLayout,
  getUiElementAt,
  getUiElementLabel,
  getUiInsertParentPath,
  insertUiElement,
  listUiChildren,
  moveUiElement,
  parseUiPathKey,
  removeUiElement,
  updateControlOption,
  updateControlScope,
  updateElementI18n,
  updateElementLabel,
  updateGroupLabel,
  updateLabelText,
} from "./ui-editor.js";
import {
  readUiLabelMessage,
  relocateUiLabelMessages,
  writeUiLabelMessage,
} from "./ui-label-messages.js";
import {
  clearLayoutDragState,
  encodePaletteDragData,
  getActiveLayoutDragSourcePath,
  getActivePaletteKind,
  parsePaletteDragData,
  resolveStackInsertIndex,
  setActiveLayoutDragSourcePath,
  setActivePaletteKind,
} from "./ui-layout-drag.js";
import { createPaletteUiElement, UI_PALETTE_KINDS } from "./ui-palette.js";
import {
  collectRequiredControlScopes,
  syncUiSchemaWithSchema,
} from "./ui-schema-sync.js";
import { canAcceptUiChildren, canDeleteUiElement } from "./ui-tree-actions.js";
import {
  augmentEmptyRequiredErrors,
  instancePathToScope,
  mapErrorToScope,
} from "../validation/schema-validator.js";

const translate = (key: string) => key;

describe("ui editor coverage", () => {
  it("mutates layouts, controls, and labels", () => {
    let root = new VerticalLayout();
    root = insertUiElement(root, [], createUiElement("Group", { translate, label: "Person" })) as VerticalLayout;
    root = insertUiElement(root, [0], createUiElement("Control", { translate, scope: "#/properties/name", label: "Name" })) as VerticalLayout;
    root = insertUiElement(root, [], createUiElement("Label", { translate, text: "Hinweis" })) as VerticalLayout;

    expect(getUiElementLabel(getUiElementAt(root, [0]))).toBe("Person");
    expect(listUiChildren(root, []).length).toBe(2);
    expect(parseUiPathKey("0.0")).toEqual([0, 0]);
    expect(canAcceptUiChild(getUiElementAt(root, [0]), new Control("#/properties/age"))).toBe(true);
    expect(canAcceptUiChildren(getUiElementAt(root, [0]))).toBe(true);
    expect(canDeleteUiElement([0])).toBe(true);
    expect(buildUiElementKey("ui", getUiElementAt(root, [0, 0]), 0)).toContain("#/properties/name");

    root = updateControlScope(root, [0, 0], "#/properties/fullName", "Full name") as VerticalLayout;
    root = updateControlOption(root, [0, 0], "format", "radio") as VerticalLayout;
    root = updateElementLabel(root, [0], "Personendaten") as VerticalLayout;
    root = updateGroupLabel(root, [0], "Person") as VerticalLayout;
    root = updateLabelText(root, [1], "Info") as VerticalLayout;
    root = updateElementI18n(root, [0], "person") as VerticalLayout;
    root = changeUiLayoutKind(root, [0], "VerticalLayout", undefined, translate) as VerticalLayout;
    root = moveUiElement(root, [0, 0], [0, 0]) as VerticalLayout;
    expect(getUiInsertParentPath(root, [0])).toEqual([0]);

    const arrayControl = new Control("#/properties/tags", "Tags");
    root = insertUiElement(root, [], arrayControl) as VerticalLayout;
    root = ensureControlDetailLayout(root, [2]) as VerticalLayout;
    expect((getUiElementAt(root, [2]) as Control).detail).toBeTruthy();
    root = removeUiElement(root, [1]) as VerticalLayout;
    expect(root.elements.length).toBe(2);
  });

  it("syncs required controls and attribute fields", () => {
    const document = documentFromJSON({
      type: "object",
      required: ["name", "tags"],
      properties: {
        name: { type: "string", title: "Name" },
        tags: {
          type: "array",
          items: {
            type: "object",
            properties: { label: { type: "string" }, count: { type: "number" } },
          },
        },
      },
    });
    const root = new VerticalLayout();
    const synced = syncUiSchemaWithSchema(document, root);
    expect(collectRequiredControlScopes(document.root, "#").map((entry) => entry.scope)).toContain(
      "#/properties/name",
    );
    expect(listUsedControlScopes(synced)).toContain("#/properties/name");
    expect(listControlScopeSuggestions(document).length).toBeGreaterThan(0);
    expect(findControlScopeSuggestion(listControlScopeSuggestions(document), "#/properties/name")?.label).toBe(
      "Name",
    );
    expect(isControlScopeInUse("#/properties/name", ["#/properties/name"])).toBe(true);
    expect(isArrayControlScope(document, "#/properties/tags")).toBe(true);
    expect(listElementLabelPropSuggestions(document, "#/properties/tags")).toEqual(["label", "count"]);
    expect(readElementLabelProp({ elementLabelProp: "label" })).toBe("label");
    expect(resolveItemLabelProp(undefined, document.root)).toBeUndefined();
    expect(resolveItemLabelProp({ elementLabelProp: "label" }, document.root)).toBe("label");
    expect(getArrayItemLabelValue({ label: "A" }, "label")).toBe("A");
    expect(setArrayItemLabelValue({}, "label", "B").label).toBe("B");

    const control = getUiElementAt(synced, [0]);
    expect(listUiAttributeFields(control, document, { includeI18n: true }).some((field) => field.name === "i18n")).toBe(
      true,
    );
    expect(getUiAttributeValue(control, "scope")).toBe("#/properties/name");
    const patched = patchUiAttribute(synced, [0], "label", "Full name");
    expect(getUiAttributeValue(getUiElementAt(patched, [0]), "label")).toBe("Full name");

    const detailRoot = new VerticalLayout();
    const tags = new Control("#/properties/tags", "Tags");
    tags.detail = new VerticalLayout();
    detailRoot.addChild(tags);
    expect(listDetailControlScopeSuggestions(document, detailRoot, [0, "detail"]).length).toBeGreaterThan(0);
  });

  it("stores palette drag state and label messages", () => {
    const document = documentFromJSON({
      type: "object",
      properties: { name: { type: "string" } },
    });
    const root = new VerticalLayout();
    for (const kind of UI_PALETTE_KINDS) {
      expect(createPaletteUiElement(kind, { root, document, translate })).toBeTruthy();
    }
    setActivePaletteKind("Group");
    expect(getActivePaletteKind()).toBe("Group");
    expect(parsePaletteDragData(encodePaletteDragData("Group"))).toBe("Group");
    setActiveLayoutDragSourcePath([0], (path) => path.join("."));
    expect(getActiveLayoutDragSourcePath((key) => key.split(".").map(Number))).toEqual([0]);
    clearLayoutDragState();
    expect(getActivePaletteKind()).toBeNull();

    let messages = writeUiLabelMessage(undefined, "en", "person.label", "Person");
    expect(readUiLabelMessage(messages, "en", "person.label")).toBe("Person");
    messages = relocateUiLabelMessages(messages, "person", "human");
    expect(messages.en?.["human.label"]).toBe("Person");
    messages = writeUiLabelMessage(messages, "en", "human.label", "");
    expect(messages.en).toBeUndefined();

    const group = new Group("Person");
    group.i18n = "old";
    const layout = new VerticalLayout();
    layout.addChild(group);
    const synced = syncUiI18nPrefix(layout, [0], document, { en: { "old.label": "Person" } });
    expect(synced.changed).toBe(true);
    expect(syncUiI18nPrefix(layout, [9], document, undefined).changed).toBe(false);
  });

  it("maps validation scopes and augments oneOf required fields", () => {
    expect(instancePathToScope("/name")).toBe("#/properties/name");
    expect(
      mapErrorToScope({
        keyword: "required",
        instancePath: "",
        schemaPath: "#/required",
        params: { missingProperty: "name" },
        message: "required",
      }),
    ).toBe("#/properties/name");

    const document = documentFromJSON({
      oneOf: [
        {
          type: "object",
          required: ["kind"],
          properties: { kind: { const: "a" }, extra: { type: "string" } },
        },
      ],
    });
    const errors = new Map<string, string[]>();
    augmentEmptyRequiredErrors(document, { kind: "a" }, errors, (key) => key);
    expect(errors.size).toBe(0);
    augmentEmptyRequiredErrors(document, { extra: "" }, errors, (key) => key);
    expect(errors.get("#/properties/kind")?.length).toBeGreaterThan(0);
    expect(instancePathToScope("")).toBe("#");
    expect(
      mapErrorToScope({
        keyword: "additionalProperties",
        instancePath: "",
        schemaPath: "#/additionalProperties",
        params: { additionalProperty: "extra" },
        message: "extra",
      }),
    ).toBe("#/properties/extra");
    const allOf = documentFromJSON({
      allOf: [
        {
          type: "object",
          required: ["code"],
          properties: { code: { type: "string" } },
        },
      ],
    });
    const allOfErrors = new Map<string, string[]>();
    augmentEmptyRequiredErrors(allOf, {}, allOfErrors, (key) => key);
    expect(allOfErrors.size).toBeGreaterThan(0);
  });

  it("covers remaining attribute, palette, and drag branches", () => {
    const document = documentFromJSON({
      type: "object",
      properties: {
        name: { type: "string" },
        tags: {
          type: "array",
          items: { type: "object", properties: { label: { type: "string" } } },
        },
      },
    });
    let root = new VerticalLayout();
    const group = new Group("Person");
    const label = new Label("Hinweis");
    const control = new Control("#/properties/name", "Name");
    root.addChild(group);
    root.addChild(label);
    root.addChild(control);

    root = patchUiAttribute(root, [2], "scope", "  ") as VerticalLayout;
    root = patchUiAttribute(root, [2], "label", 1) as VerticalLayout;
    root = patchUiAttribute(root, [0], "label", "Gruppe") as VerticalLayout;
    root = patchUiAttribute(root, [1], "text", "Text") as VerticalLayout;
    root = patchUiAttribute(root, [1], "text", 2) as VerticalLayout;
    root = patchUiAttribute(root, [2], "i18n", "person.name") as VerticalLayout;
    root = patchUiAttribute(root, [2], "elementLabelProp", "label") as VerticalLayout;
    root = patchUiAttribute(root, [2], "unknown", true) as VerticalLayout;
    expect(getUiAttributeValue(getUiElementAt(root, [0]), "label")).toBe("Gruppe");
    expect(getUiAttributeValue(getUiElementAt(root, [1]), "text")).toBe("");
    expect(listUiAttributeFields(getUiElementAt(root, [1])).some((field) => field.name === "text")).toBe(true);
    expect(getUiAttributeValue(getUiElementAt(root, [2]), "missing")).toBeUndefined();

    const tags = new Control("#/properties/tags", "Tags");
    tags.detail = new VerticalLayout();
    root.addChild(tags);
    const detailControl = createPaletteUiElement("Control", {
      root,
      document,
      translate,
      parentPath: [3, "detail"],
    });
    expect(detailControl).toBeInstanceOf(Control);
    expect(createPaletteUiElement("Control", { root, document: null, translate })).toBeInstanceOf(Control);

    const emptyStack = {
      querySelectorAll: () => [],
    } as unknown as HTMLElement;
    expect(resolveStackInsertIndex(emptyStack, 10)).toBe(0);
    const stack = {
      querySelectorAll: () => [
        { getBoundingClientRect: () => ({ top: 0, height: 20 }) },
        { getBoundingClientRect: () => ({ top: 20, height: 20 }) },
      ],
    } as unknown as HTMLElement;
    expect(resolveStackInsertIndex(stack, 5)).toBe(0);
    expect(resolveStackInsertIndex(stack, 40)).toBe(2);
    expect(parsePaletteDragData("other")).toBeNull();
    expect(parsePaletteDragData(null)).toBeNull();
    setActiveLayoutDragSourcePath(null, (path) => path.join("."));
    expect(getActiveLayoutDragSourcePath((key) => [Number(key)])).toBeNull();

    expect(readElementLabelProp({ elementLabelProp: ["person", "name"] })).toEqual(["person", "name"]);
    expect(readElementLabelProp({})).toBeUndefined();
    expect(getArrayItemLabelValue(null, "label")).toBe("");
    expect(setArrayItemLabelValue(null, "person.name", "Ada")).toEqual({ person: { name: "Ada" } });
    expect(isArrayControlScope(null, "#/properties/tags")).toBe(false);
    expect(listUsedControlScopes(null)).toEqual([]);
    expect(listUsedControlScopes(root, { subtreeRoot: [99] })).toEqual([]);
    expect(isControlScopeInUse("", ["#"])).toBe(false);
    expect(isControlScopeInUse("#/properties/name", ["#/properties/name"], "#/properties/name")).toBe(false);
    expect(canAcceptUiChildren(control, document)).toBe(false);
    expect(canDeleteUiElement([])).toBe(false);
    expect(canDeleteUiElement([3, "detail"])).toBe(false);
    expect(buildUiElementKey("ui", label, 1)).toBe("ui#Label#1");
    expect(removeUiElement(root, [])).toBe(root);
    expect(moveUiElement(root, [0], [1])).not.toBe(root);
    expect(createUiElement("Stepper", { translate }).elementKind).toBe("Stepper");
    expect(createUiElement("Categorization", { translate }).elementKind).toBe("Categorization");
    expect(createUiElement("Category", { translate }).elementKind).toBe("Category");
    expect(createUiElement("Step", { translate }).elementKind).toBe("Step");
    expect(createUiElement("HorizontalLayout", { translate }).elementKind).toBe("HorizontalLayout");
    expect(writeUiLabelMessage({ en: { a: "1" } }, "de", "b", "2").de?.b).toBe("2");
    expect(relocateUiLabelMessages(undefined, "a", "b")).toEqual({});
  });
});
