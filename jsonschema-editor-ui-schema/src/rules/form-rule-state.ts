import {
  ArraySchema,
  CompositionSchema,
  ObjectSchema,
  cloneJsonCompatible,
  getValueAtPath,
  isRecord,
  isRequiredAtScope,
  jsonEqual,
  parseScope,
  type JsonSchemaObject,
  type Rule,
  type RuleBranchName,
  type RuleFragment,
  type SchemaDocument,
  type SchemaFragment,
  type SchemaNode,
} from "@jsonschema-editor/json-schema";
import { EffectiveSchemaBuilder, createFieldEffects, mergeFieldKeywords, type FieldEffects } from "./effective-schema.js";
import type { PreparedRule, RuleEvaluator } from "./rule-evaluator.js";
import { RuleIndex, type IndexedRule } from "./rule-index.js";
import { ViewModel } from "./view-model.js";

export interface RuleStatus {
  readonly rule: Rule;
  readonly path: readonly string[];
  readonly schemaPath: string;
  readonly matched: boolean;
  readonly branch?: RuleBranchName;
  readonly failed: boolean;
}

export interface EffectiveFieldState {
  readonly path: readonly string[];
  readonly schema: SchemaNode;
  readonly required: boolean;
  readonly forbidden: boolean;
  readonly hidden: boolean;
  readonly keywords: JsonSchemaObject;
  readonly ruleIds: readonly string[];
}

export interface FormRuleState {
  readonly active: boolean;
  readonly rules: readonly RuleStatus[];
  readonly fields: ReadonlyMap<string, EffectiveFieldState>;
}

export interface RuleStateReader {
  readonly active: boolean;
  effectiveSchema(scope: string, base: SchemaNode): SchemaNode;
  isRequired(scope: string): boolean;
  isHidden(scope: string): boolean;
  isForbidden(scope: string): boolean;
  fieldState(scope: string): EffectiveFieldState | undefined;
}

export function rulePathKey(path: readonly string[]): string {
  return path.join("\u0000");
}

const MAX_DEPTH = 32;
const EMPTY_STATE: FormRuleState = Object.freeze({ active: false, rules: [], fields: new Map() });

interface Collected extends FieldEffects {
  path: string[];
  base: SchemaNode;
  hidden: boolean;
  ruleIds: Set<string>;
}

/** Runtime rule state of a form. Reacts to data changes and exposes effective field schemas. */
export class FormRuleStateViewModel extends ViewModel<FormRuleState> implements RuleStateReader {
  private readonly prepared = new Map<Rule, PreparedRule>();
  readonly index: RuleIndex;

  constructor(
    private readonly document: SchemaDocument,
    private readonly evaluator: RuleEvaluator,
    private readonly builder: EffectiveSchemaBuilder = new EffectiveSchemaBuilder(),
  ) {
    super();
    this.index = new RuleIndex(document);
    for (const host of this.index.list()) {
      for (const entry of host.rules) this.prepared.set(entry.rule, evaluator.prepare(entry.rule));
    }
    this.setState(this.index.isEmpty ? EMPTY_STATE : { active: true, rules: [], fields: new Map() });
  }

  get active(): boolean {
    return this.state.active;
  }

  update(data: Record<string, unknown>): FormRuleState {
    if (this.index.isEmpty) return this.state;
    const rules: RuleStatus[] = [];
    const collected = new Map<string, Collected>();
    this.walk(this.document.root, [], data, rules, collected, 0);

    const previous = this.state.fields;
    const fields = new Map<string, EffectiveFieldState>();
    for (const [key, entry] of collected) {
      if (entry.forbidden) {
        const value = getValueAtPath(data, entry.path);
        if (value === undefined || value === null || value === "") entry.hidden = true;
      }
      const before = previous.get(key);
      const ruleIds = [...entry.ruleIds];
      if (
        before &&
        before.required === entry.required &&
        before.forbidden === entry.forbidden &&
        before.hidden === entry.hidden &&
        jsonEqual(before.keywords, entry.keywords) &&
        jsonEqual(before.ruleIds, ruleIds)
      ) {
        fields.set(key, before);
        continue;
      }
      fields.set(
        key,
        Object.freeze({
          path: entry.path,
          schema: this.builder.build(entry.base, entry.keywords),
          required: entry.required,
          forbidden: entry.forbidden,
          hidden: entry.hidden,
          keywords: entry.keywords,
          ruleIds,
        }),
      );
    }
    this.setState(Object.freeze({ active: true, rules: Object.freeze(rules), fields }));
    return this.state;
  }

  fieldState(scope: string): EffectiveFieldState | undefined {
    if (!this.state.active) return undefined;
    return this.state.fields.get(rulePathKey(parseScope(scope)));
  }

  effectiveSchema(scope: string, base: SchemaNode): SchemaNode {
    const field = this.fieldState(scope);
    if (!field || Object.keys(field.keywords).length === 0) return base;
    return field.schema.nodeKind === base.nodeKind ? field.schema : base;
  }

  isRequired(scope: string): boolean {
    if (this.fieldState(scope)?.required) return true;
    return isRequiredAtScope(this.document, scope);
  }

  isHidden(scope: string): boolean {
    return this.fieldState(scope)?.hidden ?? false;
  }

  isForbidden(scope: string): boolean {
    return this.fieldState(scope)?.forbidden ?? false;
  }

  /** Removes values of fields that are forbidden or only defined in an inactive branch. */
  pruneInactiveValues(data: Record<string, unknown>): Record<string, unknown> {
    const state = this.update(data);
    const removable = [...state.fields.values()].filter((field) => field.forbidden || field.hidden);
    let next = data;
    for (const field of removable) {
      if (getValueAtPath(next, field.path) === undefined) continue;
      if (next === data) next = cloneJsonCompatible(data);
      const parent = getValueAtPath(next, field.path.slice(0, -1));
      if (isRecord(parent)) delete parent[field.path[field.path.length - 1]];
    }
    return next;
  }

  private walk(
    raw: SchemaNode,
    path: string[],
    instance: unknown,
    rules: RuleStatus[],
    collected: Map<string, Collected>,
    depth: number,
  ): void {
    if (depth > MAX_DEPTH || !this.index.containsRules(raw)) return;
    const node = this.document.resolveNode(raw);
    const host = this.index.hostFor(node);
    if (host) {
      const value = instance === undefined && node instanceof ObjectSchema ? {} : instance;
      if (value !== undefined) this.evaluateHost(node, host.rules, path, value, rules, collected);
    }
    if (node instanceof ObjectSchema) {
      if (!isRecord(instance)) return;
      const record = instance;
      for (const [name, child] of node.properties) {
        const childValue = Object.hasOwn(record, name) ? record[name] : undefined;
        if (childValue === undefined && !(this.document.resolveNode(child) instanceof ObjectSchema)) continue;
        this.walk(child, [...path, name], childValue, rules, collected, depth + 1);
      }
    } else if (node instanceof ArraySchema && Array.isArray(instance)) {
      instance.forEach((item, index) => {
        const child = node.resolveItemSchema(index);
        if (child) this.walk(child, [...path, String(index)], item, rules, collected, depth + 1);
      });
    } else if (node instanceof CompositionSchema) {
      for (const branch of node.allOf) this.walk(branch, path, instance, rules, collected, depth + 1);
    }
  }

  private evaluateHost(
    node: SchemaNode,
    entries: readonly IndexedRule[],
    path: string[],
    instance: unknown,
    rules: RuleStatus[],
    collected: Map<string, Collected>,
  ): void {
    const defined = new Set<string>();
    for (const entry of entries) {
      const prepared = this.prepared.get(entry.rule)!;
      const result = this.evaluator.evaluate(prepared, instance);
      rules.push({
        rule: entry.rule,
        path,
        schemaPath: entry.schemaPath,
        matched: result.matched,
        branch: result.branch,
        failed: prepared.failed,
      });
      if (result.fragment !== undefined) {
        if (isRecord(result.fragment)) collectDefined(result.fragment, defined);
        this.apply(node, result.fragment, path, instance, entry.rule.id, collected, 0);
      }
    }
    if (node instanceof ObjectSchema) {
      for (const [name, field] of node.conditionalProperties) {
        if (defined.has(name)) continue;
        const target = this.entry(collected, [...path, name], field);
        target.hidden = true;
      }
    }
  }

  private apply(
    node: SchemaNode,
    fragment: SchemaFragment,
    path: string[],
    instance: unknown,
    ruleId: string,
    collected: Map<string, Collected>,
    depth: number,
  ): void {
    if (!isRecord(fragment) || depth > MAX_DEPTH) return;
    const own = createFieldEffects().keywords;
    mergeFieldKeywords(own, fragment);
    if (Object.keys(own).length > 0) {
      const target = this.entry(collected, path, node);
      mergeFieldKeywords(target.keywords, own);
      target.ruleIds.add(ruleId);
    }

    if (Array.isArray(fragment.required)) {
      for (const name of fragment.required) {
        const child = this.child(node, name);
        if (!child) continue;
        const target = this.entry(collected, [...path, name], child);
        target.required = true;
        target.ruleIds.add(ruleId);
      }
    }
    if (isRecord(fragment.properties)) {
      const record = isRecord(instance) ? instance : {};
      for (const [name, value] of Object.entries(fragment.properties) as [string, unknown][]) {
        const child = this.child(node, name);
        if (!child) continue;
        const childPath = [...path, name];
        if (value === false) {
          const target = this.entry(collected, childPath, child);
          target.forbidden = true;
          target.ruleIds.add(ruleId);
        } else if (isRecord(value)) {
          const childValue = Object.hasOwn(record, name) ? record[name] : undefined;
          this.apply(child, value, childPath, childValue ?? (child instanceof ObjectSchema ? {} : undefined), ruleId, collected, depth + 1);
        }
      }
    }
    if (Array.isArray(fragment.allOf)) {
      for (const part of fragment.allOf) this.apply(node, part, path, instance, ruleId, collected, depth + 1);
    }
    if (fragment.if !== undefined && instance !== undefined) {
      const nested = this.evaluator.evaluateFragment(fragment as RuleFragment, instance);
      if (nested.fragment !== undefined) this.apply(node, nested.fragment, path, instance, ruleId, collected, depth + 1);
    }
  }

  private child(node: SchemaNode, name: string): SchemaNode | undefined {
    if (node instanceof ObjectSchema) {
      const child = node.getProperty(name) ?? node.conditionalProperties.get(name);
      return child ? this.document.resolveNode(child) : undefined;
    }
    if (node instanceof CompositionSchema) {
      for (const branch of node.allOf) {
        const child = this.child(this.document.resolveNode(branch), name);
        if (child) return child;
      }
    }
    return undefined;
  }

  private entry(collected: Map<string, Collected>, path: string[], base: SchemaNode): Collected {
    const key = rulePathKey(path);
    let entry = collected.get(key);
    if (!entry) {
      entry = { ...createFieldEffects(), path, base, hidden: false, ruleIds: new Set() };
      collected.set(key, entry);
    }
    return entry;
  }
}

function collectDefined(fragment: JsonSchemaObject, into: Set<string>): void {
  if (isRecord(fragment.properties)) {
    for (const [name, value] of Object.entries(fragment.properties)) if (isRecord(value)) into.add(name);
  }
  if (Array.isArray(fragment.allOf)) {
    for (const part of fragment.allOf) if (isRecord(part)) collectDefined(part, into);
  }
}
