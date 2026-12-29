import { describe, expect, it } from "vitest";
import { documentFromJSON } from "../document.js";
import { renamePropertyInDocument } from "../editor/schema-document.js";
import { renameObjectProperty } from "../editor/schema-editor.js";
import { CompositionSchema, ObjectSchema, StringSchema } from "../model/index.js";
import { schemaFromJSON } from "../parse.js";
import type { JsonSchemaObject } from "../types.js";
import {
  AnnotationEffect,
  ComparisonCondition,
  ConditionGroup,
  ConstraintEffect,
  FieldCondition,
  ForbiddenEffect,
  KeywordPropertyCatalog,
  PatternCondition,
  PresenceCondition,
  RangeCondition,
  RawRule,
  RequiredEffect,
  RuleBranch,
  RuleCollection,
  RuleMapper,
  SchemaDocumentRuleStore,
  StructuredRule,
  createConditionKindRegistry,
  createEffectKindRegistry,
  defaultRuleMapper,
  fieldPathKey,
  isRuleEntry,
  isStructuredRule,
  jsonEqual,
  parseFieldPathKey,
  ruleHostId,
  type RuleFragment,
} from "./index.js";

const base = {
  type: "object",
  properties: {
    flag: { type: "boolean" },
    kind: { type: "string", enum: ["a", "b"] },
    count: { type: "integer" },
    tags: { type: "array", items: { type: "string" } },
    nested: { type: "object", properties: { city: { type: "string" } } },
  },
} as JsonSchemaObject;

const ruleA: RuleFragment = {
  if: { properties: { flag: { const: true } }, required: ["flag"] },
  then: { required: ["kind"] },
};
const ruleB: RuleFragment = {
  title: "Second",
  $comment: "kept",
  if: { properties: { count: { minimum: 3 } }, required: ["count"] },
  then: { properties: { kind: { enum: ["a"] } } },
  else: { properties: { tags: false as never } },
};

function structured(fragment: RuleFragment): StructuredRule {
  const rule = defaultRuleMapper.fromJSON(fragment);
  if (!isStructuredRule(rule)) throw new Error(`Expected structured rule: ${(rule as RawRule).reason}`);
  return rule;
}

describe("rule storage", () => {
  it("keeps several rules in allOf next to properties", () => {
    const json = { ...base, allOf: [ruleA, ruleB] } as JsonSchemaObject;
    const node = schemaFromJSON(json) as ObjectSchema;
    expect(node).toBeInstanceOf(ObjectSchema);
    expect(node.rules.size).toBe(2);
    expect(node.toJSON().allOf).toEqual([ruleA, ruleB]);
    expect(node.clone().toJSON().allOf).toEqual([ruleA, ruleB]);
    const untyped = schemaFromJSON({ properties: {}, allOf: [ruleA] } as JsonSchemaObject);
    expect(untyped.nodeKind).toBe("object");
  });

  it("keeps boolean fragments and fragments on non-objects", () => {
    const json = { ...base, if: true, then: false } as unknown as JsonSchemaObject;
    const node = schemaFromJSON(json) as ObjectSchema;
    expect(node.toJSON()).toMatchObject({ if: true, then: false });
    const leaf = schemaFromJSON({ type: "string", if: { const: "x" }, then: { minLength: 1 } }) as StringSchema;
    expect(leaf.clone().toJSON().then).toEqual({ minLength: 1 });
    expect(leaf.conditionalFragment?.if).toEqual({ const: "x" });
    expect(new StringSchema().conditionalFragment).toBeUndefined();
  });

  it("preserves rule entries inside compositions at their position", () => {
    const json = { allOf: [ruleA, base, ruleB] } as JsonSchemaObject;
    const node = schemaFromJSON(json) as CompositionSchema;
    expect(node).toBeInstanceOf(CompositionSchema);
    expect(node.allOf).toHaveLength(1);
    expect(node.rules).toHaveLength(2);
    const written = node.clone().toJSON().allOf!;
    expect(written[0]).toEqual(ruleA);
    expect(written[2]).toEqual(ruleB);
  });

  it("keeps the compatibility accessors", () => {
    const node = schemaFromJSON(base) as ObjectSchema;
    node.ifSchema = ruleA.if as JsonSchemaObject;
    expect(node.rules.items[0]).toBeInstanceOf(StructuredRule);
    node.thenSchema = ruleA.then as JsonSchemaObject;
    node.elseSchema = { required: ["count"] };
    expect(node.elseSchema).toEqual({ required: ["count"] });
    node.elseSchema = undefined;
    expect(node.toJSON()).toMatchObject(ruleA);
    node.ifSchema = undefined;
    node.thenSchema = undefined;
    expect(node.rules.size).toBe(0);
  });

  it("detects rule entries", () => {
    expect(isRuleEntry(ruleB)).toBe(true);
    expect(isRuleEntry({ then: {} })).toBe(false);
    expect(isRuleEntry({ if: {}, type: "object" })).toBe(false);
    expect(isRuleEntry({ if: {}, then: 3 })).toBe(false);
    expect(isRuleEntry({ if: {}, title: 3 })).toBe(false);
  });

  it("finds fields that only exist in branches", () => {
    const node = schemaFromJSON({
      ...base,
      if: ruleA.if,
      then: {
        properties: {
          extra: { enum: [1, 2] },
          amount: { minimum: 1 },
          list: { minItems: 1 },
          obj: { minProperties: 1 },
          text: {},
          typed: { type: "boolean" },
          flag: { const: true },
        },
        allOf: [{ properties: { more: { const: null } } }],
      },
      else: { properties: { arr: { const: [] }, o2: { const: {} }, b2: { const: true } } },
    } as JsonSchemaObject) as ObjectSchema;
    const fields = node.conditionalProperties;
    expect([...fields.keys()]).toEqual(["extra", "amount", "list", "obj", "text", "typed", "more", "arr", "o2", "b2"]);
    expect(fields.get("extra")?.nodeKind).toBe("number");
    expect(fields.get("text")?.nodeKind).toBe("string");
    expect(node.conditionalProperties).toBe(fields);
    expect(new ObjectSchema().conditionalProperties.size).toBe(0);
  });
});

describe("RuleMapper", () => {
  const cases: [string, RuleFragment][] = [
    ["equals", ruleA],
    ["else and forbidden", ruleB],
    ["not equals", { if: { properties: { kind: { not: { const: "a" } } }, required: ["kind"] } }],
    ["one of", { if: { properties: { kind: { enum: ["a"] } } } }],
    ["none of", { if: { properties: { kind: { not: { enum: ["a"] } } }, required: ["kind"] } }],
    ["ranges", { if: { properties: { count: { exclusiveMinimum: 1 }, kind: { minLength: 2 }, tags: { maxItems: 3 } }, required: ["tags", "count", "kind"] } }],
    ["pattern", { if: { properties: { kind: { pattern: "^a" } }, required: ["kind"] } }],
    ["present", { if: { required: ["kind"] } }],
    ["present inline", { if: { properties: { flag: { const: true } }, required: ["flag", "kind"] } }],
    ["missing", { if: { not: { required: ["kind"] } } }],
    ["nested", { if: { properties: { nested: { properties: { city: { const: "x" } }, required: ["city"] } }, required: ["nested"] } }],
    ["nested missing", { if: { properties: { nested: { not: { required: ["city"] } } }, required: ["nested"] } }],
    ["anyOf", { if: { anyOf: [{ required: ["a"] }, { allOf: [{ required: ["b"] }] }] } }],
    ["effects", {
      if: { required: ["flag"] },
      then: {
        required: ["kind"],
        properties: {
          kind: { minLength: 1, maxLength: 4, pattern: "a", format: "email", title: "T", description: "D" },
          count: { minimum: 1, maximum: 5, exclusiveMinimum: 0, exclusiveMaximum: 6, multipleOf: 1, const: 2 },
          tags: { minItems: 1, maxItems: 2, uniqueItems: true },
          nested: { minProperties: 1, maxProperties: 2, required: ["city"], properties: { city: { const: "x" } } },
        },
      },
      else: {},
    }],
  ];

  it.each(cases)("roundtrips %s", (_name, fragment) => {
    const rule = structured(fragment);
    expect(rule.toJSON()).toEqual(fragment);
    rule.setCondition(rule.condition);
    const rewritten = rule.toJSON();
    expect(isStructuredRule(defaultRuleMapper.fromJSON(rewritten))).toBe(true);
    expect(rule.clone().toJSON()).toEqual(rewritten);
  });

  it("falls back to raw rules", () => {
    const raw = (fragment: RuleFragment) => defaultRuleMapper.fromJSON(fragment) as RawRule;
    expect(raw({ then: {} }).reason).toBe("missingCondition");
    expect(raw({ if: { $ref: "#/$defs/x" } }).reason).toBe("unsupportedCondition");
    expect(raw({ if: { properties: { kind: { pattern: "[" } } } }).reason).toBe("unsupportedCondition");
    expect(raw({ if: { properties: { kind: { minLength: -1 } } } }).reason).toBe("unsupportedCondition");
    expect(raw({ if: { properties: { kind: { enum: [] } } } }).reason).toBe("unsupportedCondition");
    expect(raw({ if: { anyOf: [{ $ref: "x" }] } }).reason).toBe("unsupportedCondition");
    expect(raw({ if: { properties: { a: { properties: { b: { const: 1 } }, required: ["b"] } } } }).reason).toBe("unsupportedCondition");
    expect(raw({ if: { properties: { a: { required: ["b"] } } } }).reason).toBe("unsupportedCondition");
    expect(raw({ if: { required: [1 as never] } }).reason).toBe("unsupportedCondition");
    expect(raw({ if: {}, then: {} }).reason).toBe("unsupportedCondition");
    expect(raw({ if: ruleA.if, then: false }).reason).toBe("unsupportedBranch");
    expect(raw({ if: ruleA.if, then: { properties: { kind: { type: "string" } } } }).reason).toBe("unsupportedBranch");
    expect(raw({ if: ruleA.if, then: { properties: { kind: {} } } }).reason).toBe("unsupportedBranch");
    expect(raw({ if: ruleA.if, else: { if: {} } }).reason).toBe("unsupportedBranch");
    expect(raw({ if: ruleA.if, then: { properties: { n: { properties: { x: { type: "string" } } } } } }).reason).toBe("unsupportedBranch");
  });

  it("supports newly registered condition kinds", () => {
    class StartsWith extends FieldCondition {
      readonly kind = "startsWith";
      constructor(path: readonly string[], private text: string, presence = true) {
        super(path, presence);
      }
      get value() {
        return this.text;
      }
      setValue(value: unknown) {
        this.text = String(value);
      }
      clone() {
        return new StartsWith(this.path, this.text, this.requirePresence);
      }
    }
    const registry = createConditionKindRegistry();
    registry.register({
      id: "startsWith",
      labelKey: "x",
      fieldTypes: ["string"],
      input: "text",
      placement: "field",
      create: (path, value, presence) => new StartsWith(path, String(value), presence),
      recognize: (fragment, context) =>
        typeof fragment["x-starts"] === "string" ? new StartsWith(context.path, fragment["x-starts"], context.requirePresence) : undefined,
      write: (condition) => ({ "x-starts": condition.value }),
    });
    const mapper = new RuleMapper(registry);
    const fragment = { if: { properties: { kind: { "x-starts": "a" } }, required: ["kind"] } };
    expect(mapper.fromJSON(fragment).isStructured).toBe(true);
    expect(registry.forFieldType("string").some((kind) => kind.id === "startsWith")).toBe(true);
    expect(registry.unregister("startsWith")).toBe(true);
    expect(() => registry.register({ id: "" } as never)).toThrow();
    const effects = createEffectKindRegistry();
    expect(effects.unregister("enum")).toBe(true);
    expect(() => effects.register({ id: "" } as never)).toThrow();
  });

  it("falls back to allOf when inline conditions collide", () => {
    const group = new ConditionGroup("all", [
      new RangeCondition("atLeast", ["count"], 1),
      new RangeCondition("atMost", ["count"], 5),
    ]);
    expect(defaultRuleMapper.serializer.writeCondition(group)).toHaveProperty("allOf");
    const mixed = new ConditionGroup("all", [
      new ComparisonCondition("equals", ["nested", "a"], 1, true),
      new ComparisonCondition("equals", ["nested", "b"], 1, false),
    ]);
    expect(defaultRuleMapper.serializer.writeCondition(mixed)).toHaveProperty("allOf");
    const overlap = new ConditionGroup("all", [new PresenceCondition("present", ["nested"]), new PresenceCondition("present", ["nested", "a"])]);
    expect(defaultRuleMapper.serializer.writeCondition(overlap)).toHaveProperty("allOf");
    const missing = new ConditionGroup("all", [new PresenceCondition("missing", ["a"]), new PresenceCondition("present", ["b"])]);
    expect(defaultRuleMapper.serializer.writeCondition(missing)).toHaveProperty("allOf");
  });

  it("produces sample values", () => {
    const kinds = defaultRuleMapper.conditionKinds;
    const sample = (id: string, value: unknown) => {
      const kind = kinds.get(id)!;
      return kind.sample?.(kind.create(["x"], value));
    };
    expect(sample("equals", 1)).toBe(1);
    expect(sample("oneOf", ["a"])).toBe("a");
    expect(sample("notEquals", true)).toBe(false);
    expect(sample("noneOf", [1, 2])).toBe(3);
    expect(sample("noneOf", ["a", "a_"])).toBe("a__");
    expect(sample("greaterThan", 1)).toBe(2);
    expect(sample("minLength", 2)).toBe("aa");
    expect(sample("minItems", 1)).toEqual([""]);
    expect(sample("pattern", "^ab$")).toBe("ab");
    expect(sample("present", undefined)).toBeUndefined();
  });
});

describe("domain objects", () => {
  it("validates condition input", () => {
    expect(() => new ComparisonCondition("equals", [], 1)).toThrow();
    expect(() => new ComparisonCondition("equals", ["a"], undefined)).toThrow();
    expect(() => new ComparisonCondition("oneOf", ["a"], [])).toThrow();
    expect(() => new RangeCondition("atLeast", ["a"], Number.NaN)).toThrow();
    expect(() => new RangeCondition("minLength", ["a"], 1.5)).toThrow();
    expect(() => new PatternCondition(["a"], "")).toThrow();
    expect(() => new ConditionGroup("all", [])).toThrow();
    const condition = new ComparisonCondition("equals", ["a"], 1);
    condition.setPath(["b"]);
    condition.setValue(2);
    condition.setRequirePresence(false);
    expect(condition.clone().requirePresence).toBe(false);
    const range = new RangeCondition("atMost", ["a"], 1);
    range.setValue(3);
    expect(range.value).toBe(3);
    const pattern = new PatternCondition(["a"], "x");
    pattern.setValue("y");
    expect(pattern.value).toBe("y");
    const presence = new PresenceCondition("present", ["a"]);
    presence.setValue(1);
    expect(presence.value).toBeUndefined();
  });

  it("edits groups and branches", () => {
    const group = new ConditionGroup("all", [new PresenceCondition("present", ["a"])]);
    group.add(new PresenceCondition("present", ["b"]));
    group.replace(0, new PresenceCondition("missing", ["c"]));
    group.setOperator("any");
    expect(group.layout).toBe("composed");
    expect(group.operator).toBe("any");
    expect(group.sourcePaths()).toEqual([["c"], ["b"]]);
    group.remove(0);
    expect(() => group.remove(0)).toThrow();
    expect(() => group.replace(4, group.children[0])).toThrow();

    const branch = new RuleBranch([new RequiredEffect(["a"])]);
    branch.add(new ForbiddenEffect(["b"]));
    const constraint = new ConstraintEffect("minimum", ["c"], 1);
    constraint.setValue(2);
    constraint.setPath(["d"]);
    branch.replace(0, constraint);
    expect(branch.targetPaths()).toEqual([["d"], ["b"]]);
    expect(branch.effects[1].value).toBe(false);
    branch.effects[1].setValue(true);
    branch.remove(0);
    expect(() => branch.remove(3)).toThrow();
    const annotation = new AnnotationEffect("title", ["a"], "x");
    annotation.setValue("y");
    expect(annotation.clone().value).toBe("y");
    expect(() => new AnnotationEffect("title", ["a"], 1 as never)).toThrow();
    expect(() => new ConstraintEffect("", ["a"], 1)).toThrow();
    expect(() => new ConstraintEffect("x", ["a"], undefined)).toThrow();
    const required = new RequiredEffect(["a"]);
    required.setValue(false);
    expect(required.value).toBe(true);
    expect(new RuleBranch().isEmpty).toBe(true);
  });

  it("edits rules", () => {
    const rule = structured(ruleB);
    expect(rule.name).toBe("Second");
    rule.rename("  New ");
    rule.setBranch("else", undefined);
    expect(rule.branch("else")).toBeUndefined();
    expect(rule.branch("then")).toBe(rule.then);
    expect(rule.else).toBeUndefined();
    expect(rule.toJSON()).toMatchObject({ title: "New", $comment: "kept" });
    rule.rename("");
    expect(rule.name).toBeUndefined();
    expect(rule.sourcePaths()).toEqual([["count"]]);
    expect(rule.targetPaths()).toEqual([["kind"]]);

    const raw = defaultRuleMapper.fromJSON({ if: { oneOf: [{ required: ["a"] }] }, then: { properties: { n: { type: "object", required: ["c"] } }, not: { required: ["d"] } } }) as RawRule;
    raw.rename("Raw");
    expect(raw.clone().name).toBe("Raw");
    raw.rename(undefined);
    expect(raw.name).toBeUndefined();
    expect(raw.sourcePaths()).toEqual([["a"]]);
    expect(raw.targetPaths()).toEqual([["n"], ["n", "c"], ["d"]]);
    raw.renameField(["n", "c"], "z");
    expect(raw.targetPaths()).toContainEqual(["n", "z"]);
  });

  it("manages a collection", () => {
    const collection = new RuleCollection();
    const first = collection.add(structured(ruleA));
    expect(first.origin).toBe("direct");
    expect(() => collection.add(first)).toThrow();
    const second = collection.add(structured(ruleB));
    expect(collection.items.map((rule) => rule.origin)).toEqual(["allOf", "allOf"]);
    collection.move(second.id, 0);
    collection.move(second.id, 0);
    expect(collection.indexOf(second.id)).toBe(0);
    const copy = collection.duplicate(first.id);
    expect(collection.size).toBe(3);
    expect(collection.remove(copy.id)).toBe(true);
    expect(collection.remove("none")).toBe(false);
    expect(() => collection.replace(structured(ruleA))).toThrow();
    expect(() => collection.move("none", 0)).toThrow();
    expect(() => collection.duplicate("none")).toThrow();

    const single = new RuleCollection();
    const only = single.add(structured(ruleA)).clone();
    only.rename("Named");
    expect(single.replace(only).origin).toBe("allOf");

    const orphan = new RuleCollection();
    orphan.applyFrom({ then: {} });
    const other = orphan.add(structured(ruleA));
    orphan.move(other.id, 0);
    expect(orphan.items[0].origin).toBe("direct");
  });

  it("compares JSON values and paths", () => {
    expect(jsonEqual({ a: [1] }, { a: [1] })).toBe(true);
    expect(jsonEqual([1], {})).toBe(false);
    expect(jsonEqual({ a: 1 }, { b: 1 })).toBe(false);
    expect(jsonEqual(1, "1")).toBe(false);
    expect(parseFieldPathKey(fieldPathKey(["a", "b"]))).toEqual(["a", "b"]);
    expect(parseFieldPathKey("nope")).toEqual([]);
    expect(parseFieldPathKey("{}")).toEqual([]);
  });
});

describe("SchemaDocumentRuleStore", () => {
  const makeDocument = () =>
    documentFromJSON({
      type: "object",
      title: "Root",
      properties: { main: { $ref: "#/$defs/Main" }, list: { type: "array", items: { type: "object", properties: { x: { type: "string" } } } } },
      $defs: { Main: { ...base, title: "Main", ...ruleA } as JsonSchemaObject },
    });

  it("lists hosts, fields and references", () => {
    const store = new SchemaDocumentRuleStore(makeDocument());
    const hostId = ruleHostId(["$defs", "Main"]);
    expect(store.getHost(hostId)?.scope).toBe("#/properties/main");
    expect(store.hostForPath(["main"])).toEqual({ hostId });
    expect(store.hostForPath(["main", "kind"])).toEqual({ hostId, field: ["kind"] });
    expect(store.hostForPath(["list"])).toEqual({ hostId: ruleHostId([]), field: ["list"] });
    expect(store.hostForPath(["missing"])).toBeUndefined();
    expect(store.referencesForPath(["main", "kind"])[0].role).toBe("target");
    expect(store.referencesForPath(["$defs", "Main", "flag"])[0].role).toBe("source");
    expect(store.getField(hostId, ["nested", "city"])?.label).toBe("nested › city");
    expect(store.listFields("none")).toEqual([]);
    expect(store.listRules("none")).toEqual([]);
  });

  it("writes rules immutably", () => {
    const original = makeDocument();
    const store = new SchemaDocumentRuleStore(original);
    const changes: unknown[] = [];
    const unsubscribe = store.subscribe((doc) => changes.push(doc));
    const hostId = ruleHostId(["$defs", "Main"]);
    const id = store.addRule(hostId, store.parseRule(ruleB));
    const rule = store.getRule(hostId, id)!.clone();
    rule.rename("Changed");
    store.updateRule(hostId, rule);
    store.moveRule(hostId, id, 0);
    const copy = store.duplicateRule(hostId, id)!;
    store.removeRule(hostId, copy);
    expect(store.listRules(hostId).map((entry) => entry.name)).toEqual(["Changed", undefined]);
    expect(changes).toHaveLength(5);
    unsubscribe();
    expect((original.getDef("Main") as ObjectSchema).rules.size).toBe(1);
    expect(() => store.removeRule("none", id)).toThrow();
  });

  it("promotes conditional fields and lists properties", () => {
    const store = new SchemaDocumentRuleStore(
      documentFromJSON({ ...base, if: ruleA.if, then: { properties: { extra: { type: "string" } } } } as JsonSchemaObject),
    );
    const hostId = ruleHostId([]);
    const catalog = new KeywordPropertyCatalog(() => store.document);
    const extra = store.getField(hostId, ["extra"])!;
    expect(extra.conditional).toBe(true);
    expect(catalog.getProperty(extra, "required")?.baseValue).toBe(false);
    const kind = store.getField(hostId, ["kind"])!;
    expect(catalog.getProperty(kind, "enum")?.baseValue).toEqual(["a", "b"]);
    expect(catalog.getProperty(kind, "title")?.group).toBe("presentation");
    expect(catalog.getProperty(kind, "forbidden")?.control).toBe("none");
    expect(catalog.getProperty(kind, "minimum")).toBeUndefined();
    store.promoteConditionalField(hostId, "extra");
    expect(store.getField(hostId, ["extra"])?.conditional).toBe(false);
  });

  it("carries rule references along when a field is renamed", () => {
    const document = documentFromJSON({
      ...base,
      allOf: [ruleA, { if: { properties: { nested: { properties: { city: { const: "x" } }, required: ["city"] } }, required: ["nested"] } }],
    } as JsonSchemaObject);
    const renamed = renamePropertyInDocument(renamePropertyInDocument(document, [], "flag", "on"), ["nested"], "city", "town");
    const json = renamed.toJSON();
    expect(json.allOf![0].if).toEqual({ properties: { on: { const: true } }, required: ["on"] });
    expect(json.allOf![1].if).toEqual({ properties: { nested: { properties: { town: { const: "x" } }, required: ["town"] } }, required: ["nested"] });
    const defRenamed = renamePropertyInDocument(makeDocument(), ["$defs", "Main"], "kind", "type2");
    expect(defRenamed.getDef("Main")!.toJSON().then).toEqual({ required: ["type2"] });
    const node = renameObjectProperty(schemaFromJSON({ ...base, ...ruleA } as JsonSchemaObject), [], "kind", "k");
    expect(node.toJSON().then).toEqual({ required: ["k"] });
  });
});
