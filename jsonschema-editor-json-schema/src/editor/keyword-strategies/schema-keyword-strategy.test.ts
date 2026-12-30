import { describe, expect, it } from "vitest";
import { documentFromJSON } from "../../document.js";
import { ArraySchema, ObjectSchema, StringSchema } from "../../model/index.js";
import {
  getSchemaAttributeValue,
  listSchemaAttributeFields,
  resolveSchemaKeywordStrategies,
  setSchemaAttributeValue,
} from "../schema-attributes.js";
import { BUILT_IN_SCHEMA_KEYWORD_STRATEGIES } from "./builtins.js";
import {
  globalSchemaKeywordStrategyRegistry,
  registerSchemaKeywordStrategy,
  SchemaKeywordStrategyRegistry,
} from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

class UnitKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "x-unit";
  readonly labelKey = "schemaAttributes.x-unit";
  readonly group = "extensions" as const;
  readonly control = "string";
  readonly order = 10;
  override readonly priority = 50;

  appliesTo(context: SchemaKeywordContext): boolean {
    return context.node instanceof StringSchema;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node.getCustomAttribute("x-unit") ?? "";
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (typeof value === "string" && value) context.node.setCustomAttribute("x-unit", value);
    else context.node.deleteCustomAttribute("x-unit");
  }
}

describe("schema keyword strategies", () => {
  it("registers every built-in strategy once on the global registry", () => {
    const keywords = globalSchemaKeywordStrategyRegistry.list().map((strategy) => strategy.keyword);
    expect(keywords).toHaveLength(BUILT_IN_SCHEMA_KEYWORD_STRATEGIES.length);
    expect(new Set(keywords).size).toBe(keywords.length);
    expect(keywords).toEqual(expect.arrayContaining(["enum", "default", "minimum", "maximum"]));
    expect(new SchemaKeywordStrategyRegistry().list()).toEqual([]);
  });


  it("lists string keywords through strategies", () => {
    const text = new StringSchema();
    const names = listSchemaAttributeFields(text).map((field) => field.name);
    expect(names).toContain("title");
    expect(names).toContain("description");
    expect(names).toContain("format");
    expect(names).toContain("enum");
    expect(names).not.toContain("minItems");
  });

  it("resolves identity keywords only with document path", () => {
    const document = documentFromJSON({
      type: "object",
      properties: { name: { type: "string" } },
      required: ["name"],
    });
    const node = document.root instanceof ObjectSchema
      ? document.root.getProperty("name")!
      : document.root;

    const withoutPath = resolveSchemaKeywordStrategies({ node }).map((entry) => entry.keyword);
    expect(withoutPath).not.toContain("required");

    const withPath = resolveSchemaKeywordStrategies({
      node,
      document,
      path: ["name"],
    });
    expect(withPath.map((entry) => entry.keyword)).toEqual(
      expect.arrayContaining(["propertyName", "required", "title", "type"]),
    );
    expect(withPath.find((entry) => entry.keyword === "required")?.strategy.read({
      node,
      document,
      path: ["name"],
    })).toBe(true);
  });

  it("lets a higher priority strategy replace a keyword", () => {
    registerSchemaKeywordStrategy(new UnitKeywordStrategy());
    const text = new StringSchema();
    setSchemaAttributeValue(text, "x-unit", "kg");
    expect(getSchemaAttributeValue(text, "x-unit")).toBe("kg");
    expect(
      resolveSchemaKeywordStrategies({ node: text }).find((entry) => entry.keyword === "x-unit")
        ?.control,
    ).toBe("string");
    globalSchemaKeywordStrategyRegistry.unregister("x-unit", 50);
  });

  it("keeps array item constraints on array nodes", () => {
    const array = new ArraySchema();
    const names = resolveSchemaKeywordStrategies({ node: array, path: ["items"] }).map(
      (entry) => entry.keyword,
    );
    expect(names).toContain("itemsType");
    expect(names).toContain("uniqueItems");
  });
});
