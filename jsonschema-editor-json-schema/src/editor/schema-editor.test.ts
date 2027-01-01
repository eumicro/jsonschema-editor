import { describe, expect, it } from "vitest";
import { documentFromJSON } from "../document.js";
import {
  ArraySchema,
  CompositionSchema,
  IntegerSchema,
  NumberSchema,
  ObjectSchema,
  StringSchema,
} from "../model/index.js";
import {
  getSchemaAttributeValue,
  listSchemaAttributeFields,
  patchSchemaAttribute,
  setSchemaAttributeValue,
} from "./schema-attributes.js";
import {
  addCompositionBranchRef,
  addCompositionBranchToDocument,
  addDefinition,
  addObjectPropertyRef,
  addObjectPropertyToDocument,
  applyFieldAttributeToDescendants,
  canAddToDefsContainer,
  canDeleteDocumentNode,
  collectDescendantPaths,
  getDocumentKindLabel,
  getDocumentNodeLabel,
  getNodeAtPath,
  getPropertyParentPathInDocument,
  isDefRootPath,
  isDefsContainerPath,
  isValidDocumentPath,
  listDocumentChildren,
  removeDefinition,
  removeNodeAtPath,
  renameDefinition,
  renamePropertyInDocument,
  setArrayItemsInDocument,
  setArrayItemsRefInDocument,
  setPropertyKindInDocument,
  setPropertyRefInDocument,
  setPropertyRequiredInDocument,
  suggestDefName,
  tryGetNodeAtPath,
  updateNodeAtPath,
} from "./schema-document.js";
import {
  addCompositionBranch,
  addObjectProperty,
  buildSchemaScope,
  createSchemaByKind,
  getArrayAtPath,
  getArrayItemsKind,
  getPropertyParentPath,
  getSchemaAtPath,
  getSchemaKindLabel,
  getSchemaLabel,
  listSchemaChildren,
  parseTupleBranchPath,
  removeSchemaAtPath,
  renameObjectProperty,
  replaceNodeAtPath,
  resolveArrayPathForItems,
  resolveSchemaDisplayKind,
  schemaPathKey,
  setArrayItems,
  setPropertyKind,
  setPropertyRequired,
  suggestPropertyName,
  updateSchemaAtPath,
  type SchemaEditorExtensions,
} from "./schema-editor.js";
import {
  listArrayItemTypeOptions,
  listObjectPropertyTypeOptions,
  listSchemaChangeTypeOptions,
} from "./schema-editor-types.js";
import { canAcceptSchemaChildren, canDeleteSchemaNode } from "./schema-tree-actions.js";
import {
  formatToSchemaKind,
  isArrayItemTypeKind,
  isStringFormatKind,
} from "./schema-type-kinds.js";

const extensions: SchemaEditorExtensions = {
  has: (kind) => kind === "rating",
  create: (kind) => {
    if (kind !== "rating") return undefined;
    const node = new StringSchema();
    node.setCustomAttribute("x-rating", true);
    return node;
  },
  resolveId: (node) => (node.getCustomAttribute("x-rating") === true ? "rating" : undefined),
  label: (id) => (id === "rating" ? "Rating" : undefined),
};

describe("schema editor helpers", () => {
  it("walks paths, labels nodes, and mutates object trees", () => {
    const root = new ObjectSchema();
    const name = new StringSchema();
    name.format = "date";
    root.setProperty("name", name);
    const items = new ArraySchema();
    items.setItems(new StringSchema());
    root.setProperty("tags", items);
    const composition = new CompositionSchema();
    composition.addBranch("oneOf", new ObjectSchema());
    root.setProperty("choice", composition);

    expect(schemaPathKey([])).toBe("root");
    expect(getSchemaAtPath(root, ["name"])).toBe(name);
    expect(getSchemaAtPath(root, ["tags", "items"])).toBe(items.items);
    expect(getSchemaAtPath(root, ["choice", "oneOf", "0"])).toBe(composition.oneOf[0]);
    expect(resolveSchemaDisplayKind(name)).toBe("date");
    expect(getSchemaKindLabel(composition)).toBe("oneOf");
    expect(getSchemaLabel(root, [])).toBe("Root");
    expect(getSchemaLabel(name, ["name"])).toBe("name");
    expect(buildSchemaScope(["choice", "oneOf", "0", "title"])).toBe(
      "#/properties/choice/properties/title",
    );
    expect(listSchemaChildren(root, [])).toEqual([["name"], ["tags"], ["choice"]]);
    expect(parseTupleBranchPath(["tags", "prefixItems", "0"])?.index).toBe(0);
    expect(suggestPropertyName(root)).toBe("field4");
    expect(createSchemaByKind("integer")).toBeInstanceOf(IntegerSchema);
    expect(createSchemaByKind("date")).toBeInstanceOf(StringSchema);

    const withField = addObjectProperty(root, [], "number", "age");
    expect(getSchemaAtPath(withField, ["age"])).toBeInstanceOf(NumberSchema);
    const renamed = renameObjectProperty(withField, [], "age", "years");
    expect(getSchemaAtPath(renamed, ["years"])).toBeInstanceOf(NumberSchema);
    const required = setPropertyRequired(renamed, ["years"], true);
    expect((required as ObjectSchema).isPropertyRequired("years")).toBe(true);
    const retyped = setPropertyKind(required, ["years"], "string");
    expect(getSchemaAtPath(retyped, ["years"])).toBeInstanceOf(StringSchema);
    const updated = updateSchemaAtPath(retyped, ["years"], (node) => {
      node.title = "Years";
    });
    expect(getSchemaAtPath(updated, ["years"]).title).toBe("Years");
    const replaced = replaceNodeAtPath(updated, ["years"], new IntegerSchema());
    expect(getSchemaAtPath(replaced, ["years"])).toBeInstanceOf(IntegerSchema);
    const removed = removeSchemaAtPath(replaced, ["years"]);
    expect(() => getSchemaAtPath(removed, ["years"])).toThrow();

    const withBranch = addCompositionBranch(root, ["choice"], "oneOf");
    expect((getSchemaAtPath(withBranch, ["choice"]) as CompositionSchema).oneOf.length).toBe(2);
    const arrayItems = setArrayItems(root, ["tags"], "integer");
    expect(getArrayItemsKind(getArrayAtPath(arrayItems, ["tags"])!)).toBe("integer");
    expect(resolveArrayPathForItems(["tags", "items"])).toEqual(["tags"]);
    expect(getPropertyParentPath(["tags", "items"])).toEqual(["tags"]);
    expect(canAcceptSchemaChildren(root)).toBe(true);
    expect(canDeleteSchemaNode(["name"])).toBe(true);
  });

  it("creates extension kinds and labels them", () => {
    const rating = createSchemaByKind("rating", extensions);
    expect(resolveSchemaDisplayKind(rating, extensions)).toBe("rating");
    expect(getDocumentKindLabel(rating, extensions)).toBe("Rating");
    expect(createSchemaByKind("rating")).toBeInstanceOf(StringSchema);
    expect(listObjectPropertyTypeOptions([{ id: "rating", label: "Rating" }]).at(-1)?.label).toBe(
      "Rating",
    );
    expect(listSchemaChangeTypeOptions().some((option) => option.id === "string")).toBe(true);
    expect(listArrayItemTypeOptions().some((option) => option.id === "array")).toBe(true);
    expect(isStringFormatKind("date")).toBe(true);
    expect(formatToSchemaKind("date-time")).toBe("date-time");
    expect(isArrayItemTypeKind("object")).toBe(true);
  });

  it("edits definitions, refs, and nested document paths", () => {
    let document = documentFromJSON({
      type: "object",
      properties: {
        name: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
      },
    });
    expect(suggestDefName(document)).toBe("Type1");
    document = addDefinition(document, "object", "Person");
    expect(isDefsContainerPath(["$defs"])).toBe(true);
    expect(isDefRootPath(["$defs", "Person"])).toBe(true);
    expect(listDocumentChildren(document, ["$defs"])).toEqual([["$defs", "Person"]]);
    document = addObjectPropertyToDocument(document, [], "string", "age");
    document = addObjectPropertyRef(document, [], "Person", "owner");
    document = addObjectPropertyToDocument(document, ["$defs", "Person"], "string", "id");
    expect(getNodeAtPath(document, ["owner"]).kind).toBe("ref");
    expect(getDocumentKindLabel(getNodeAtPath(document, ["owner"]))).toContain("Person");
    expect(getDocumentNodeLabel(getNodeAtPath(document, ["$defs", "Person"]), ["$defs", "Person"])).toBe(
      "Person",
    );
    expect(tryGetNodeAtPath(document, ["missing"])).toBeUndefined();
    expect(isValidDocumentPath(document, ["age"])).toBe(true);
    expect(canDeleteDocumentNode(["age"])).toBe(true);
    expect(canAddToDefsContainer(["$defs"])).toBe(true);
    expect(getPropertyParentPathInDocument(["age"])).toEqual([]);

    document = setPropertyKindInDocument(document, ["age"], "integer");
    document = setPropertyRefInDocument(document, ["age"], "Person");
    document = setArrayItemsInDocument(document, ["tags"], "number");
    document = setArrayItemsRefInDocument(document, ["tags"], "Person");
    expect(getNodeAtPath(document, ["tags", "items"]).kind).toBe("ref");
    expect(getDocumentKindLabel(getNodeAtPath(document, ["tags", "items"]))).toContain("Person");
    expect(setArrayItemsRefInDocument(document, ["tags"], "Missing")).toBe(document);
    document = setPropertyRequiredInDocument(document, ["name"], true);
    document = renamePropertyInDocument(document, [], "name", "fullName");
    document = updateNodeAtPath(document, ["fullName"], (node) => {
      node.title = "Name";
    });
    document = renameDefinition(document, "Person", "Human");
    expect(document.hasDef("Human")).toBe(true);

    document = addCompositionBranchToDocument(document, [], "anyOf");
    const composed = addCompositionBranchRef(document, [], "anyOf", "Human");
    expect(listDocumentChildren(composed, []).length).toBeGreaterThan(0);
    expect(collectDescendantPaths(document, []).length).toBeGreaterThan(1);

    document = removeNodeAtPath(document, ["fullName"]);
    document = removeDefinition(document, "Human");
    expect(document.hasDef("Human")).toBe(false);
  });

  it("reads and writes schema attributes", () => {
    const array = new ArraySchema();
    array.setItems(new StringSchema());
    setSchemaAttributeValue(array, "uniqueItems", true);
    setSchemaAttributeValue(array, "minItems", 1);
    setSchemaAttributeValue(array, "maxItems", 3);
    expect(getSchemaAttributeValue(array, "uniqueItems")).toBe(true);
    expect(listSchemaAttributeFields(array).some((field) => field.name === "uniqueItems")).toBe(true);

    const count = new NumberSchema();
    setSchemaAttributeValue(count, "multipleOf", 2);
    setSchemaAttributeValue(count, "exclusiveMinimum", 0);
    setSchemaAttributeValue(count, "minimum", 1);
    setSchemaAttributeValue(count, "maximum", 9);
    expect(getSchemaAttributeValue(count, "multipleOf")).toBe(2);
    expect(getSchemaAttributeValue(count, "exclusiveMinimum")).toBe(0);

    const text = new StringSchema();
    setSchemaAttributeValue(text, "title", "Name");
    setSchemaAttributeValue(text, "minLength", 2);
    setSchemaAttributeValue(text, "maxLength", 8);
    setSchemaAttributeValue(text, "pattern", "^a");
    setSchemaAttributeValue(text, "format", "email");
    expect(getSchemaAttributeValue(text, "title")).toBe("Name");
    expect(listSchemaAttributeFields(text).some((field) => field.name === "minLength")).toBe(true);

    const object = new ObjectSchema();
    setSchemaAttributeValue(object, "minProperties", 1);
    setSchemaAttributeValue(object, "maxProperties", 4);
    expect(getSchemaAttributeValue(object, "minProperties")).toBe(1);

    const document = documentFromJSON({
      type: "object",
      properties: { name: { type: "string" } },
    });
    const next = patchSchemaAttribute(document, ["name"], "title", "Name");
    expect(getNodeAtPath(next, ["name"]).title).toBe("Name");
    const flagged = applyFieldAttributeToDescendants(next, [], "title", true);
    expect(flagged).toBeTruthy();

    for (const field of listSchemaAttributeFields(text)) {
      getSchemaAttributeValue(text, field.name);
    }
    for (const field of listSchemaAttributeFields(count)) {
      getSchemaAttributeValue(count, field.name);
    }
    setSchemaAttributeValue(count, "exclusiveMaximum", 10);
    setSchemaAttributeValue(text, "description", "Person");
    setSchemaAttributeValue(text, "description", "");
    expect(getSchemaAttributeValue(count, "exclusiveMaximum")).toBe(10);
  });

  it("covers tuple paths, composition branches, and removals", () => {
    const tuple = new ArraySchema();
    tuple.addPrefixItem(new StringSchema());
    const root = new ObjectSchema();
    root.setProperty("pair", tuple);
    expect(getSchemaAtPath(root, ["pair", "prefixItems", "0"])).toBe(tuple.getPrefixItem(0));
    expect(listSchemaChildren(tuple, ["pair"]).length).toBeGreaterThan(0);

    const composition = new CompositionSchema();
    composition.addBranch("allOf", new ObjectSchema());
    composition.addBranch("anyOf", new ObjectSchema());
    expect(getSchemaKindLabel(composition)).toContain("allOf");
    expect(listSchemaChildren(composition, ["mix"])).toEqual([
      ["mix", "allOf", "0"],
      ["mix", "anyOf", "0"],
    ]);

    const document = documentFromJSON({
      type: "object",
      properties: {
        pair: { type: "array", prefixItems: [{ type: "string" }] },
        mix: { allOf: [{ type: "object" }], anyOf: [{ type: "string" }] },
      },
    });
    const withoutTuple = removeNodeAtPath(document, ["pair", "prefixItems", "0"]);
    expect(isValidDocumentPath(withoutTuple, ["pair", "prefixItems", "0"])).toBe(false);
    const withoutBranch = removeNodeAtPath(document, ["mix", "allOf", "0"]);
    expect(isValidDocumentPath(withoutBranch, ["mix", "allOf", "0"])).toBe(false);
    expect(removeNodeAtPath(document, ["pair", "items"])).toBeTruthy();
    expect(() => getSchemaAtPath(root, ["missing"])).toThrow();
    expect(canAcceptSchemaChildren(new StringSchema())).toBe(false);
    expect(formatToSchemaKind("email")).toBeNull();
    expect(isStringFormatKind("email")).toBe(false);
    expect(isArrayItemTypeKind("rating")).toBe(false);
  });
});
