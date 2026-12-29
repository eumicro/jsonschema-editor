import { describe, expect, it } from "vitest";
import {
  documentFromJSON,
  fieldPathKey,
  type ArraySchema,
  type JsonSchemaObject,
  type NumberSchema,
  type ObjectSchema,
  type StringSchema,
} from "@jsonschema-editor/json-schema";
import { resolveSchemaAtScope, UiSchema } from "../bridge/index.js";
import { collectRequiredControlScopes } from "../editor/ui-schema-sync.js";
import { UiRule } from "../model/ui-rule.js";
import { ConditionSchemaValidator, evaluateUiRule, matchesConditionSchema } from "../rule-eval.js";
import {
  AjvSchemaValidator,
  FormValidator,
  UiRuleSchemaValidator,
  createFormRuleState,
  createFormValidator,
  createUiRuleValidator,
  filterConditionalErrors,
  formatValidationError,
  validateFormData,
} from "../validation/schema-validator.js";
import { prepareSchema, type SchemaValidator } from "../validation/validator-contract.js";
import { EffectiveSchemaBuilder, mergeFieldKeywords } from "./effective-schema.js";
import { RuleEvaluator } from "./rule-evaluator.js";

const t = (key: string) => key;
const scope = (...path: string[]) => path.reduce((current, segment) => `${current}/properties/${segment}`, "#");

const schema = {
  type: "object",
  properties: {
    flag: { type: "boolean" },
    kind: { type: "string", enum: ["a", "b", "c"], minLength: 1 },
    count: { type: "number", minimum: 0, maximum: 10 },
    tags: { type: "array", items: { type: "string" } },
    nested: { type: "object", properties: { city: { type: "string" } } },
    rows: {
      type: "array",
      items: {
        type: "object",
        properties: { on: { type: "boolean" }, value: { type: "string" } },
        if: { properties: { on: { const: true } }, required: ["on"] },
        then: { required: ["value"] },
      },
    },
  },
  allOf: [
    {
      if: { properties: { flag: { const: true } }, required: ["flag"] },
      then: {
        required: ["kind"],
        properties: {
          kind: { enum: ["a", "b"], minLength: 3, maxLength: 9, pattern: "a", format: "email", title: "T", description: "D" },
          count: { minimum: 2, maximum: 5, exclusiveMinimum: 1, exclusiveMaximum: 6, multipleOf: 1 },
          tags: { minItems: 1, maxItems: 3, uniqueItems: true },
          nested: { minProperties: 1, maxProperties: 2, required: ["city"], properties: { city: { const: "x", "x-read-only": true } } },
        },
      },
      else: { properties: { count: false } },
    },
    {
      if: { properties: { flag: { const: true } }, required: ["flag"] },
      then: { properties: { kind: { enum: ["b", "c"], minLength: 2, maxLength: 20, "x-hidden": false } } },
    },
  ],
} as unknown as JsonSchemaObject;

describe("FormRuleStateViewModel", () => {
  it("stays inactive without rules", () => {
    const document = documentFromJSON({ type: "object", properties: { a: { type: "string" } }, required: ["a"] });
    const state = createFormRuleState(document);
    expect(state.update({}).active).toBe(false);
    const base = (document.root as ObjectSchema).getProperty("a")!;
    expect(state.effectiveSchema(scope("a"), base)).toBe(base);
    expect(state.isRequired(scope("a"))).toBe(true);
    expect(state.isHidden(scope("a"))).toBe(false);
  });

  it("builds effective schemas from active branches", () => {
    const document = documentFromJSON(schema);
    const root = document.root as ObjectSchema;
    const state = createFormRuleState(document);
    state.update({ flag: true });
    const kind = state.effectiveSchema(scope("kind"), root.getProperty("kind")!) as StringSchema;
    expect(kind.enumValues).toEqual(["b"]);
    expect(kind.minLength).toBe(3);
    expect(kind.maxLength).toBe(9);
    expect(kind.pattern).toBe("a");
    expect(kind.format).toBe("email");
    expect(kind.title).toBe("T");
    expect(kind.description).toBe("D");
    const count = state.effectiveSchema(scope("count"), root.getProperty("count")!) as NumberSchema;
    expect([count.minimum, count.maximum, count.exclusiveMinimum, count.exclusiveMaximum, count.multipleOf]).toEqual([2, 5, 1, 6, 1]);
    const tags = state.effectiveSchema(scope("tags"), root.getProperty("tags")!) as ArraySchema;
    expect([tags.minItems, tags.maxItems, tags.uniqueItems]).toEqual([1, 3, true]);
    const nested = state.effectiveSchema(scope("nested"), root.getProperty("nested")!) as ObjectSchema;
    expect(nested.isPropertyRequired("city")).toBe(true);
    expect(nested.minProperties).toBe(1);
    const city = state.fieldState(scope("nested", "city"))!.schema;
    expect(city.constValue).toBe("x");
    expect(city.getCustomAttribute("x-read-only")).toBe(true);
    expect(state.isRequired(scope("kind"))).toBe(true);
    expect((root.getProperty("kind") as StringSchema).minLength).toBe(1);

    const before = state.fieldState(scope("kind"));
    state.update({ flag: true, count: 3 });
    expect(state.fieldState(scope("kind"))).toBe(before);

    state.update({ flag: false });
    expect(state.isRequired(scope("kind"))).toBe(false);
    expect(state.isForbidden(scope("count"))).toBe(true);
    expect(state.isHidden(scope("count"))).toBe(true);
    state.update({ flag: false, count: 4 });
    expect(state.isHidden(scope("count"))).toBe(false);
    expect(state.pruneInactiveValues({ flag: false, count: 4 })).toEqual({ flag: false });
    const unchanged = { flag: false };
    expect(state.pruneInactiveValues(unchanged)).toBe(unchanged);
  });

  it("evaluates each list row separately", () => {
    const state = createFormRuleState(documentFromJSON(schema));
    state.update({ rows: [{ on: true }, { on: false }] });
    expect(state.isRequired("#/properties/rows/items/0/properties/value")).toBe(true);
    expect(state.isRequired("#/properties/rows/items/1/properties/value")).toBe(false);
  });

  it("follows refs, compositions, nested conditions and branch-only fields", () => {
    const document = documentFromJSON({
      type: "object",
      properties: {
        ref: { $ref: "#/$defs/R" },
        tuple: { type: "array", prefixItems: [{ $ref: "#/$defs/R" }] },
        comp: {
          allOf: [
            { type: "object", properties: { x: { type: "string" } } },
            { if: { required: ["x"] }, then: { properties: { x: { minLength: 2 } } } },
          ],
        },
        leaf: { type: "string", if: { const: "a" }, then: { minLength: 2 } },
        missing: { $ref: "#/$defs/none" },
      },
      $defs: {
        Flag: { const: true },
        R: {
          type: "object",
          properties: { on: { type: "boolean" }, self: { $ref: "#/$defs/R" } },
          if: { properties: { on: { $ref: "#/$defs/Flag" } }, required: ["on"] },
          then: {
            properties: { extra: { type: "string" }, unknown: false },
            required: ["ghost"],
            allOf: [{ if: { required: ["on"] }, then: { properties: { on: { title: "On" } } } }],
          },
        },
      },
    } as unknown as JsonSchemaObject);
    const state = createFormRuleState(document);
    state.update({ ref: { on: false }, comp: { x: "a" }, leaf: "a", tuple: [{ on: true }] });
    expect(state.isHidden(scope("ref", "extra"))).toBe(true);
    expect(state.fieldState(scope("comp", "x"))?.keywords.minLength).toBe(2);
    expect(state.fieldState(scope("leaf"))?.keywords.minLength).toBe(2);
    expect(state.fieldState("#/properties/tuple/items/0/properties/on")?.schema.title).toBe("On");
    state.update({ ref: { on: true } });
    expect(state.isHidden(scope("ref", "extra"))).toBe(false);

    (document.getDef("R") as ObjectSchema).removeProperty("self");
    const resolve = (ref: string) => document.resolveRef(ref);
    expect(resolveSchemaAtScope(document.root, scope("ref", "extra"), resolve)?.nodeKind).toBe("string");
    expect(collectRequiredControlScopes(document.root, "#", resolve).some((entry) => entry.scope === scope("ref", "extra"))).toBe(true);
    expect(JSON.stringify(UiSchema.generateForSchema(document.root, "#", resolve).toJSON())).toContain("extra");
  });

  it("marks rules that cannot be prepared", () => {
    const document = documentFromJSON({
      type: "object",
      properties: { a: { type: "string" } },
      allOf: [{ if: { type: 3 }, then: { required: ["a"] } }],
    } as unknown as JsonSchemaObject);
    const state = createFormRuleState(document).update({});
    expect(state.rules[0].failed).toBe(true);
    const failing: SchemaValidator = { validate: () => { throw new Error("no"); } };
    expect(new RuleEvaluator(failing).evaluateFragment({ if: {} }, {})).toEqual({ matched: false });
    expect(new RuleEvaluator(failing).evaluateFragment({}, {})).toEqual({ matched: false });
    expect(() => prepareSchema(failing, {})).toThrow();
  });

  it("accepts a replacement validator", () => {
    const document = documentFromJSON(schema);
    const always: SchemaValidator = { validate: () => ({ valid: true, errors: [] }) };
    const state = createFormRuleState(document, always);
    state.update({});
    expect(state.isRequired(scope("kind"))).toBe(true);
    const form = new FormValidator(document, always, always);
    expect(form.validate({ kind: "" }, t).get(scope("kind"))).toEqual(["form.validation.required"]);
    expect(new FormValidator(document).validate({ flag: false }, t).size).toBe(0);
  });

  it("merges keywords", () => {
    const target: JsonSchemaObject = { required: ["a"] };
    mergeFieldKeywords(target, { required: ["a", "b"], const: 1 });
    expect(target).toEqual({ required: ["a", "b"], const: 1 });
    const base = documentFromJSON({ type: "string" }).root;
    expect(new EffectiveSchemaBuilder().build(base, {})).toBe(base);
    expect(new EffectiveSchemaBuilder().build(base, { enum: ["x"], minimum: 1 }).enumValues).toEqual(["x"]);
    expect(fieldPathKey(["a"])).toBe('["a"]');
  });
});

describe("conditional validation", () => {
  it("filters the accompanying if error and reports empty conditional values", () => {
    const document = documentFromJSON(schema);
    const validate = createFormValidator(document.toJSON());
    const errors = validateFormData(validate, { flag: true, kind: "" }, t, document);
    expect(errors.get(scope("kind"))).toContain("form.validation.required");
    expect(errors.has("#")).toBe(false);
    const forbidden = validateFormData(validate, { flag: false, count: 1 }, t, document);
    expect(forbidden.get(scope("count"))).toEqual(["form.validation.forbidden"]);
  });

  it("translates rule-level failures", () => {
    const validate = createFormValidator({ if: {}, then: false } as unknown as JsonSchemaObject);
    expect(validateFormData(validate, {}, t).get("#")).toEqual(["form.validation.conditional"]);
    const lonely = { keyword: "if", schemaPath: "#/if", instancePath: "", params: {} };
    expect(filterConditionalErrors([lonely])).toEqual([lonely]);
    expect(formatValidationError(lonely, t)).toBe("form.validation.conditional");
  });

  it("validates boolean and defined fragments", () => {
    const validator = new AjvSchemaValidator({ definitions: { a: { const: 1 } } });
    expect(validator.validate(true, 1).valid).toBe(true);
    validator.prepare(false);
    expect(validator.validate({ $ref: "#/definitions/a" }, 2).errors).toHaveLength(1);
  });
});

describe("UI rule conditions", () => {
  it("understands composed conditions", () => {
    expect(matchesConditionSchema(1, { not: { const: 1 } })).toBe(false);
    expect(matchesConditionSchema(1, { allOf: [{ minimum: 0 }, { maximum: 0 }] })).toBe(false);
    expect(matchesConditionSchema(1, { anyOf: [{ const: 2 }] })).toBe(false);
    expect(matchesConditionSchema(1, { oneOf: [{ const: 1 }, { minimum: 0 }] })).toBe(false);
    expect(matchesConditionSchema([1], { minItems: 2 })).toBe(false);
    expect(matchesConditionSchema([1, 2], { maxItems: 1 })).toBe(false);
    expect(matchesConditionSchema({ a: 1 }, { properties: { a: false } })).toBe(false);
    expect(matchesConditionSchema({ a: 1 }, { properties: { a: 3 } })).toBe(true);
    expect(new ConditionSchemaValidator().validate(false, 1).valid).toBe(false);
  });

  it("uses the shared validator contract", () => {
    const document = documentFromJSON({ type: "object", $defs: { yes: { const: true } } });
    const validator = createUiRuleValidator(document);
    const rule = new UiRule("SHOW", "#/properties/a", { $ref: "#/$defs/yes" });
    expect(evaluateUiRule(rule, { a: true }, validator).visible).toBe(true);
    expect(evaluateUiRule(rule, { a: false }, validator).visible).toBe(false);
    expect(evaluateUiRule(new UiRule("SHOW", "#/properties/b", { const: true }), {}, validator).visible).toBe(false);
    const broken = new UiRuleSchemaValidator({ validate: () => { throw new Error("x"); } });
    expect(broken.validate({ const: 1 }, 1).valid).toBe(true);
  });
});
