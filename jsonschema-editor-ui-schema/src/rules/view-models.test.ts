import { describe, expect, it } from "vitest";
import { documentFromJSON, fieldPathKey, ruleHostId, type JsonSchemaObject, type ObjectSchema } from "@jsonschema-editor/json-schema";
import { UiSchema } from "../bridge/form-definition.js";
import { UiRule } from "../model/ui-rule.js";
import { defaultValueFor, type ConditionRowState } from "./condition-editor.js";
import { formatRuleValue } from "./rule-summary.js";
import { RuleOverview, RuleWorkbenchController, createRuleServices } from "./rule-workbench.js";
import { UiSchemaPresentationStore, createPresentationRule, findControlByScope, isLinkedPresentationRule } from "./ui-rule-link.js";

const t = (key: string, params?: Record<string, string | number>) => (params ? `${key}(${Object.values(params).join("|")})` : key);
const key = (...path: string[]) => fieldPathKey(path);
const ROOT = ruleHostId([]);

const base = {
  type: "object",
  properties: {
    flag: { type: "boolean" },
    kind: { type: "string", enum: ["a", "b"] },
    count: { type: "integer", minimum: 5 },
    text: { type: "string" },
    list: { type: "array", items: { type: "object", properties: { x: { type: "string" } } } },
  },
} as JsonSchemaObject;

function setup(extra: Record<string, unknown> = {}, readonly = false) {
  const document = documentFromJSON({ ...base, ...extra } as JsonSchemaObject);
  const uiSchema = UiSchema.generateForSchema(document.root);
  const changes: unknown[] = [];
  const uiChanges: UiSchema[] = [];
  const controller = new RuleWorkbenchController({
    document,
    uiSchema,
    t,
    readonly,
    onDocumentChange: (next) => changes.push(next),
    onUiSchemaChange: (next) => uiChanges.push(next),
  });
  return { controller, changes, uiChanges, document, uiSchema };
}

const rule = {
  if: { properties: { flag: { const: true } }, required: ["flag"] },
  then: { required: ["kind"] },
};

describe("RuleWorkbenchController", () => {
  it("creates, edits and stores a rule", () => {
    const { controller, changes } = setup();
    const { editor, list } = controller;
    expect(editor.state.status).toBe("empty");
    controller.createRule(ROOT, ["kind"]);
    expect(editor.state.status).toBe("draft");
    expect(changes).toHaveLength(0);
    editor.setName("First");
    expect(editor.state.status).toBe("saved");
    expect(list.state.items[0].title).toBe("First");
    expect(list.state.selectedId).toBe(editor.state.ruleId);

    const row = editor.conditions.state.root.children[0] as ConditionRowState;
    editor.conditions.setField(row.id, key("count"));
    editor.conditions.setOperator(row.id, "atLeast");
    editor.conditions.setValue(row.id, 3);
    editor.conditions.setRequirePresence(row.id, false);
    expect(controller.store.listRules(ROOT)[0].toJSON().if).toEqual({ properties: { count: { minimum: 3 } } });
    editor.conditions.setValue(row.id, "bad");
    expect(editor.state.status).toBe("invalid");
    expect(editor.apply()).toBe(false);
    editor.discard();
    expect(editor.state.status).toBe("saved");
    expect(editor.apply()).toBe(true);
    controller.dispose();
  });

  it("edits condition groups", () => {
    const { controller } = setup(rule);
    const conditions = controller.editor.conditions;
    conditions.addCondition();
    conditions.addGroup();
    const root = conditions.state.root;
    expect(root.children).toHaveLength(3);
    const group = root.children[2];
    conditions.setGroupOperator(group.id, "all");
    conditions.setGroupOperator(root.id, "any");
    expect(controller.store.listRules(ROOT)[0].toJSON().if).toHaveProperty("anyOf");
    const nested = (conditions.state.root.children[2] as { children: readonly ConditionRowState[] }).children[0];
    conditions.remove(nested.id);
    expect(conditions.state.root.children).toHaveLength(2);
    conditions.remove(conditions.state.root.children[0].id);
    conditions.remove(conditions.state.root.children[0].id);
    expect(conditions.state.root.children).toHaveLength(1);
    conditions.remove("none");
    conditions.addCondition("none");
    conditions.addGroup("none");
    conditions.setGroupOperator("none", "all");
    conditions.setField("none", key("flag"));
    conditions.setOperator("none", "equals");
    conditions.setValue("none", 1);
    conditions.setRequirePresence("none", true);
    const row = conditions.state.root.children[0] as ConditionRowState;
    conditions.setField(row.id, key("list"));
    expect((conditions.state.root.children[0] as ConditionRowState).operator).toBe("minItems");
  });

  it("edits effects through the property list", () => {
    const { controller } = setup(rule);
    const { editor } = controller;
    const effect = editor.state.then[0];
    editor.editEffect(effect.id);
    expect(editor.state.editingEffect).toBe(effect.id);
    editor.propertyList.setQuery("enum");
    expect(editor.propertyList.state.groups[0].items).toHaveLength(1);
    editor.propertyList.select("enum");
    expect(editor.state.then[0].value).toEqual(["a", "b"]);
    expect(editor.state.notices.some((notice) => notice.message.startsWith("rules.notices.ineffective"))).toBe(true);
    editor.propertyList.setValue(["a"]);
    editor.setEffectValue(effect.id, ["b"]);
    editor.addEffect("then");
    const second = editor.state.then[1];
    editor.setEffectField(second.id, key("kind"));
    editor.editEffect(undefined);
    editor.editEffect(second.id);
    expect(editor.propertyList.state.groups[0].items.find((item) => item.id === "enum")?.taken).toBe(true);
    editor.propertyList.select("enum");
    expect(editor.state.then[1].property).toBe("required");
    editor.setEffectProperty(second.id, "minimum", 1);
    editor.setEffectField(second.id, key("text"));
    expect(editor.state.then[1].property).toBe("required");
    editor.setEffectProperty(second.id, "forbidden", false);
    editor.addEffect("then");
    const third = editor.state.then[2];
    editor.setEffectField(third.id, key("text"));
    editor.setEffectProperty(third.id, "minLength", 1);
    expect(editor.state.status).toBe("invalid");
    editor.removeEffect(third.id);
    editor.setEffectProperty(second.id, "enum", ["a"]);
    editor.setEffectField(second.id, key("kind"));
    expect(editor.state.status).toBe("invalid");
    editor.removeEffect(second.id);
    editor.setHasElse(true);
    editor.addEffect("else");
    expect(editor.state.else).toHaveLength(1);
    editor.setHasElse(false);
    expect(editor.state.else).toHaveLength(0);
    editor.propertyList.select("unknown");
    editor.setEffectValue("none", 1);
    editor.setEffectField("none", key("a"));
    editor.setEffectProperty("none", "enum", []);
  });

  it("reports conflicts and missing fields", () => {
    const { controller } = setup({
      allOf: [
        { if: rule.if, then: { properties: { text: { const: "a" }, kind: { enum: ["a"] }, count: { minimum: 1 } } } },
        { if: rule.if, then: { properties: { text: { const: "b" } } } },
        { if: rule.if, then: { properties: { kind: { enum: ["b"] } } } },
        { if: rule.if, then: { properties: { count: false } } },
        { if: rule.if, then: { required: ["gone"] } },
        { if: { $ref: "#/$defs/x" } },
      ],
    });
    const messages = controller.editor.state.notices.map((notice) => notice.message.split("(")[0]);
    expect(messages.filter((message) => message === "rules.notices.conflict")).toHaveLength(3);
    expect(messages).toContain("rules.notices.ineffective");
    controller.list.select(controller.list.state.items[4].id);
    expect(controller.editor.state.notices[0].message).toContain("missingField");
    controller.list.select(controller.list.state.items[5].id);
    expect(controller.editor.state.jsonMode).toBe(true);
    expect(controller.editor.state.notices[0].message).toBe("rules.notices.raw");
    controller.editor.setJsonMode(false);
    expect(controller.editor.state.jsonMode).toBe(true);
    controller.editor.setName("Raw");
    expect(controller.list.state.items[5].title).toBe("Raw");
  });

  it("edits rules as JSON", () => {
    const { controller } = setup(rule);
    const { editor } = controller;
    editor.setJsonMode(true);
    editor.setJson("{");
    expect(editor.apply()).toBe(false);
    expect(editor.state.jsonError).toBe("rules.notices.invalidJson");
    editor.setJson(JSON.stringify({ then: {} }));
    expect(editor.apply()).toBe(false);
    editor.setJson(JSON.stringify({ ...rule, then: { required: ["text"] } }));
    expect(editor.apply()).toBe(true);
    expect(controller.store.listRules(ROOT)[0].toJSON().then).toEqual({ required: ["text"] });
    editor.setJsonMode(false);
    expect(editor.state.then[0].fieldKey).toBe(key("text"));
  });

  it("manages the rule list", () => {
    const { controller } = setup(rule);
    const { list } = controller;
    const first = list.state.items[0].id;
    list.duplicate(first);
    expect(list.state.items).toHaveLength(2);
    const second = list.state.selectedId!;
    list.move(second, -1);
    list.move("none", 1);
    expect(list.state.items[0].id).toBe(second);
    list.setFilter("nothing-matches");
    expect(list.state.items).toHaveLength(0);
    list.setFilter("");
    list.remove(first);
    list.remove(second);
    expect(controller.editor.state.status).toBe("empty");
    list.selectHost("none");
    list.focus("none");
    const listHost = ruleHostId(["list", "items"]);
    list.selectHost(listHost);
    expect(controller.preview.state.document?.root).not.toBe(controller.store.document.root);
    controller.open({ hostId: ROOT, create: true, target: ["text"] });
    expect(controller.editor.state.then[0].fieldKey).toBe(key("text"));
    controller.editor.discard();
    expect(controller.editor.state.status).toBe("empty");
    controller.open({ hostId: listHost });
    expect(list.state.hostId).toBe(listHost);
    controller.editor.open(ROOT, "none");
  });

  it("links presentation rules", () => {
    const { controller, uiChanges } = setup(rule);
    const { editor } = controller;
    expect(editor.state.presentation[0].available).toBe(true);
    editor.setPresentation(key("kind"), "SHOW");
    expect(editor.state.presentation[0].effect).toBe("SHOW");
    const row = editor.conditions.state.root.children[0] as ConditionRowState;
    editor.conditions.setValue(row.id, false);
    const control = findControlByScope(uiChanges.at(-1)!.root, "#/properties/kind")!;
    expect(control.rule?.conditionSchema).toEqual({ properties: { flag: { const: false } }, required: ["flag"] });
    editor.setPresentation(key("kind"), undefined);
    expect(editor.state.presentation[0].effect).toBeUndefined();

    const root = uiChanges.at(-1)!.root.clone();
    findControlByScope(root, "#/properties/kind")!.rule = new UiRule("HIDE", "#", {});
    controller.update(controller.store.document, new UiSchema(root));
    editor.setPresentation(key("kind"), "ENABLE");
    expect(editor.state.pendingPresentation?.effect).toBe("ENABLE");
    editor.confirmPresentation(false);
    editor.setPresentation(key("kind"), "ENABLE");
    editor.confirmPresentation(true);
    expect(editor.state.presentation[0].effect).toBe("ENABLE");
  });

  it("previews rules with test data", () => {
    const { controller } = setup({
      examples: [{ flag: false }],
      allOf: [
        rule,
        {
          if: { anyOf: [{ properties: { count: { minimum: 6 } }, required: ["count"] }, { required: ["text"] }] },
          then: { properties: { text: { minLength: 2 } } },
        },
        { if: { allOf: [{ required: ["kind"] }, { not: { required: ["text"] } }] }, then: { required: ["count"] } },
      ],
    });
    const { preview, list } = controller;
    expect(preview.state.data).toEqual({ flag: false });
    expect(preview.state.statuses[0].matched).toBe(false);
    preview.satisfySelected();
    expect(preview.state.statuses[0].branch).toBe("then");
    expect(preview.state.statuses[0].hasErrors).toBe(true);
    expect(preview.state.fields[0].required).toBe(true);
    expect(preview.state.highlightedScopes).toContain("kind");
    list.select(list.state.items[1].id);
    preview.satisfySelected();
    expect(preview.state.data.count).toBe(6);
    list.select(list.state.items[2].id);
    preview.setData({ text: "x" });
    preview.satisfySelected();
    expect(preview.state.data).toEqual({ kind: "a" });
    preview.reset();
    expect(preview.state.data).toEqual({ flag: false });
    controller.createRule(ROOT, ["text"]);
    expect(preview.state.statuses).toHaveLength(4);
  });

  it("reacts to external changes and promotes fields", () => {
    const { controller, uiSchema } = setup({ if: rule.if, then: { properties: { extra: { minLength: 1 } } } });
    expect(controller.editor.state.conditionalFields).toEqual([{ value: "extra", label: "extra" }]);
    controller.editor.promoteField("extra");
    expect((controller.store.document.root as ObjectSchema).getProperty("extra")).toBeDefined();
    controller.update(controller.store.document, uiSchema);
    const next = controller.store.document.clone();
    const stored = (next.root as ObjectSchema).rules.items[0].clone();
    stored.rename("External");
    (next.root as ObjectSchema).rules.replace(stored);
    controller.update(next, uiSchema);
    expect(controller.editor.state.name).toBe("External");
    const emptied = next.clone();
    (emptied.root as ObjectSchema).rules.remove(stored.id);
    controller.editor.sync();
    controller.store.setDocument(emptied);
    controller.editor.sync();
    expect(controller.editor.state.status).toBe("empty");
    controller.editor.sync();
    controller.update(documentFromJSON({ type: "string" }), uiSchema);
    expect(controller.preview.state.document).toBeUndefined();
    controller.createRule();
  });

  it("blocks edits in readonly mode", () => {
    const { controller, changes } = setup(rule, true);
    const { editor, list } = controller;
    const id = list.state.items[0].id;
    controller.createRule();
    editor.setName("x");
    editor.addEffect("then");
    editor.removeEffect(editor.state.then[0].id);
    editor.setHasElse(true);
    editor.setJson("{}");
    editor.promoteField("a");
    editor.setPresentation(key("kind"), "SHOW");
    editor.conditions.addCondition();
    expect(editor.apply()).toBe(false);
    list.duplicate(id);
    list.remove(id);
    list.move(id, 1);
    expect(changes).toHaveLength(0);
  });
});

describe("RuleOverview", () => {
  it("describes rules for tree, attributes and UI scopes", () => {
    const document = documentFromJSON({
      ...base,
      allOf: [
        { ...rule, else: { properties: { text: false, count: { maximum: 9 } } } },
        { if: { allOf: [{ required: ["flag"] }, { anyOf: [{ required: ["text"] }] }] } },
      ],
    } as unknown as JsonSchemaObject);
    const overview = new RuleOverview(document, t);
    expect(overview.badge([])?.count).toBe(2);
    expect(overview.badge(["kind"])?.affected).toBe(true);
    expect(overview.badge(["kind"])).toBe(overview.badge(["kind"]));
    expect(overview.badge(["flag"])).toBeUndefined();
    expect(overview.attributes([]).rules).toHaveLength(2);
    expect(overview.attributes(["flag"]).target).toEqual(["flag"]);
    expect(overview.attributes(["missing"]).rules).toEqual([]);
    expect(overview.affectedByRemoval(["kind"])[0].role).toBe("target");
    expect(overview.forScope("#/properties/kind")).toHaveLength(1);
    expect(overview.forScope("#")).toEqual([]);
    expect(overview.attributes([]).rules[0].summary).toContain("rules.summary.otherwise");
  });

  it("summarizes raw rules", () => {
    const overview = new RuleOverview(documentFromJSON({ ...base, then: {} } as JsonSchemaObject), t);
    expect(overview.attributes([]).rules[0].summary).toBe("rules.summary.inactive");
    const raw = new RuleOverview(documentFromJSON({ ...base, if: { $ref: "x" } } as JsonSchemaObject), t);
    expect(raw.attributes([]).rules[0].summary).toBe("rules.summary.raw");
  });

  it("formats values and defaults", () => {
    expect(formatRuleValue(true, t)).toBe("rules.values.yes");
    expect(formatRuleValue(false, t)).toBe("rules.values.no");
    expect(formatRuleValue(null, t)).toBe("null");
    expect(formatRuleValue(undefined, t)).toBe("…");
    expect(formatRuleValue([1, 2], t)).toBe("1, 2");
    expect(formatRuleValue({ a: 1 }, t)).toBe('{"a":1}');
    const field = (type: string) => ({ type }) as never;
    expect(defaultValueFor(field("null"), "value")).toBeNull();
    expect(defaultValueFor(field("number"), "value")).toBe(0);
    expect(defaultValueFor(undefined, "values")).toEqual([]);
    expect(defaultValueFor(undefined, "text")).toBe("");
    expect(defaultValueFor(undefined, "none")).toBeUndefined();
    expect(createRuleServices().mapper).toBeDefined();
  });

  it("ignores hosts without a scope", () => {
    const root = UiSchema.generateForSchema(documentFromJSON(base).root).root;
    const store = new UiSchemaPresentationStore(() => root, () => undefined);
    const host = { id: "x", path: [], label: "x", ruleCount: 0 };
    const parsed = createRuleServices().mapper.fromJSON(rule);
    expect(store.available(host, ["a"])).toBe(false);
    expect(store.current(host, ["a"])).toBeUndefined();
    store.write(host, ["a"], undefined);
    store.write({ ...host, scope: "#" }, ["missing"], undefined);
    expect(createPresentationRule(host, parsed, "SHOW")).toBeUndefined();
    expect(isLinkedPresentationRule(host, parsed, undefined)).toBe(false);
  });
});
