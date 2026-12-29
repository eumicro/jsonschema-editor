import type { JsonSchemaObject } from "../types.js";
import {
  isRuleEntry,
  readDirectRuleFragment,
  writeDirectRuleFragment,
  type FieldPath,
  type RuleFragment,
  type RuleFragmentKey,
  type SchemaFragment,
} from "./fragment.js";
import { createRuleId, type Rule } from "./rule.js";
import { defaultRuleMapper, type RuleMapper } from "./rule-mapper.js";

/** Encapsulated, ordered list of the rules owned by one host. */
export class RuleCollection {
  private rules: Rule[] = [];
  private _revision = 0;

  constructor(private readonly mapper: RuleMapper = defaultRuleMapper) {}

  get items(): readonly Rule[] {
    return [...this.rules];
  }

  get size(): number {
    return this.rules.length;
  }

  get revision(): number {
    return this._revision;
  }

  get directRule(): Rule | undefined {
    return this.rules.find((rule) => rule.origin === "direct");
  }

  get(id: string): Rule | undefined {
    return this.rules.find((rule) => rule.id === id);
  }

  indexOf(id: string): number {
    return this.rules.findIndex((rule) => rule.id === id);
  }

  add(rule: Rule, index = this.rules.length): Rule {
    if (this.get(rule.id)) throw new Error(`Rule ${rule.id} already exists.`);
    const copy = rule.clone();
    if (this.rules.length === 0 && copy.name === undefined) {
      copy.setOrigin("direct");
    } else {
      this.composeDirect();
      copy.setOrigin("allOf");
    }
    this.rules.splice(Math.max(0, Math.min(index, this.rules.length)), 0, copy);
    this._revision += 1;
    return copy;
  }

  replace(rule: Rule): Rule {
    const index = this.indexOf(rule.id);
    if (index < 0) throw new Error(`Unknown rule ${rule.id}.`);
    const copy = rule.clone();
    copy.setOrigin(this.rules[index].origin);
    if (copy.origin === "direct" && copy.name !== undefined && copy.fragment("if") !== undefined) {
      copy.setOrigin("allOf");
    }
    this.rules[index] = copy;
    this._revision += 1;
    return copy;
  }

  remove(id: string): boolean {
    const index = this.indexOf(id);
    if (index < 0) return false;
    this.rules.splice(index, 1);
    this._revision += 1;
    return true;
  }

  move(id: string, toIndex: number): void {
    const from = this.indexOf(id);
    if (from < 0) throw new Error(`Unknown rule ${id}.`);
    const target = Math.max(0, Math.min(toIndex, this.rules.length - 1));
    if (target === from) return;
    this.composeDirect();
    if (this.rules[from].origin === "direct" || this.rules[target].origin === "direct") return;
    const [rule] = this.rules.splice(from, 1);
    this.rules.splice(target, 0, rule);
    this._revision += 1;
  }

  duplicate(id: string): Rule {
    const index = this.indexOf(id);
    if (index < 0) throw new Error(`Unknown rule ${id}.`);
    return this.add(this.rules[index].clone(createRuleId()), index + 1);
  }

  renameField(target: FieldPath, newName: string): void {
    for (const rule of this.rules) rule.renameField(target, newName);
    this._revision += 1;
  }

  /** Compatibility access to one keyword of the rule stored directly on the host. */
  setDirectFragment(key: RuleFragmentKey, value: SchemaFragment | undefined): void {
    const current = this.directRule;
    const fragment: RuleFragment = current ? current.toJSON() : {};
    if (value === undefined) delete fragment[key];
    else fragment[key] = value;
    const empty = fragment.if === undefined && fragment.then === undefined && fragment.else === undefined;
    if (current) {
      const index = this.indexOf(current.id);
      if (empty) this.rules.splice(index, 1);
      else this.rules[index] = this.mapper.fromJSON(fragment, "direct", current.id);
    } else if (!empty) {
      this.rules.unshift(this.mapper.fromJSON(fragment, "direct"));
    }
    this._revision += 1;
  }

  applyFrom(json: JsonSchemaObject): void {
    this.rules = [];
    const direct = readDirectRuleFragment(json);
    if (direct) this.rules.push(this.mapper.fromJSON(direct, "direct"));
    if (Array.isArray(json.allOf) && json.allOf.length > 0 && json.allOf.every(isRuleEntry)) {
      for (const entry of json.allOf) this.rules.push(this.mapper.fromJSON(entry as RuleFragment, "allOf"));
    }
    this._revision += 1;
  }

  writeTo(json: JsonSchemaObject): void {
    const entries: JsonSchemaObject[] = [];
    for (const rule of this.rules) {
      const fragment = rule.toJSON();
      if (rule.origin === "direct") writeDirectRuleFragment(json, fragment);
      else entries.push(fragment as JsonSchemaObject);
    }
    if (entries.length > 0) json.allOf = entries;
  }

  private composeDirect(): void {
    for (const existing of this.rules) {
      if (existing.origin === "direct" && existing.fragment("if") !== undefined) existing.setOrigin("allOf");
    }
  }

  clone(): RuleCollection {
    const copy = new RuleCollection(this.mapper);
    copy.rules = this.rules.map((rule) => rule.clone());
    return copy;
  }
}

export interface RuleHost {
  readonly rules: RuleCollection;
}
