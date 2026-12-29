import { cloneJsonCompatible } from "../clone-value.js";
import type { Condition } from "./condition.js";
import { RuleBranch } from "./effect.js";
import {
  RULE_FRAGMENT_KEYS,
  collectFragmentPaths,
  renameFieldInFragment,
  type FieldPath,
  type RuleFragment,
  type RuleFragmentKey,
  type SchemaFragment,
} from "./fragment.js";

/** Where a rule is stored on its host. */
export type RuleOrigin = "direct" | "allOf";

export type RuleBranchName = "then" | "else";

export type RawRuleReason = "missingCondition" | "unsupportedCondition" | "unsupportedBranch";

export interface RuleSerializer {
  writeCondition(condition: Condition): SchemaFragment;
  writeBranch(branch: RuleBranch): SchemaFragment;
}

let nextRuleId = 0;

export function createRuleId(): string {
  nextRuleId += 1;
  return `rule-${nextRuleId}`;
}

export abstract class Rule {
  private readonly _id: string;
  private _origin: RuleOrigin;

  protected constructor(id: string, origin: RuleOrigin) {
    this._id = id;
    this._origin = origin;
  }

  get id(): string {
    return this._id;
  }

  get origin(): RuleOrigin {
    return this._origin;
  }

  setOrigin(origin: RuleOrigin): void {
    this._origin = origin;
  }

  abstract get name(): string | undefined;
  abstract rename(name: string | undefined): void;
  abstract get isStructured(): boolean;
  abstract toJSON(): RuleFragment;
  abstract clone(id?: string): Rule;
  abstract sourcePaths(): FieldPath[];
  abstract targetPaths(): FieldPath[];
  abstract renameField(target: FieldPath, newName: string): void;

  fragment(key: RuleFragmentKey): SchemaFragment | undefined {
    return this.toJSON()[key];
  }
}

export interface StructuredRuleInit {
  id?: string;
  origin?: RuleOrigin;
  name?: string;
  description?: string;
  comment?: string;
  condition: Condition;
  then?: RuleBranch;
  else?: RuleBranch;
  serializer: RuleSerializer;
  original?: RuleFragment;
}

export class StructuredRule extends Rule {
  private _name?: string;
  private readonly _description?: string;
  private readonly _comment?: string;
  private _condition: Condition;
  private _then?: RuleBranch;
  private _else?: RuleBranch;
  private readonly serializer: RuleSerializer;
  private _original?: RuleFragment;

  constructor(init: StructuredRuleInit) {
    super(init.id ?? createRuleId(), init.origin ?? "allOf");
    this._name = init.name;
    this._description = init.description;
    this._comment = init.comment;
    this._condition = init.condition.clone();
    this._then = init.then?.clone();
    this._else = init.else?.clone();
    this.serializer = init.serializer;
    this._original = init.original ? cloneJsonCompatible(init.original) : undefined;
  }

  get name(): string | undefined {
    return this._name;
  }

  get isStructured(): boolean {
    return true;
  }

  get condition(): Condition {
    return this._condition;
  }

  get then(): RuleBranch | undefined {
    return this._then;
  }

  get else(): RuleBranch | undefined {
    return this._else;
  }

  branch(name: RuleBranchName): RuleBranch | undefined {
    return name === "then" ? this._then : this._else;
  }

  rename(name: string | undefined): void {
    const trimmed = name?.trim();
    this._name = trimmed ? trimmed : undefined;
    this._original = undefined;
  }

  setCondition(condition: Condition): void {
    this._condition = condition.clone();
    this._original = undefined;
  }

  setBranch(name: RuleBranchName, branch: RuleBranch | undefined): void {
    if (name === "then") this._then = branch?.clone();
    else this._else = branch?.clone();
    this._original = undefined;
  }

  toJSON(): RuleFragment {
    if (this._original) return cloneJsonCompatible(this._original);
    const fragment: RuleFragment = {};
    if (this._name !== undefined) fragment.title = this._name;
    if (this._description !== undefined) fragment.description = this._description;
    if (this._comment !== undefined) fragment.$comment = this._comment;
    fragment.if = this.serializer.writeCondition(this._condition);
    if (this._then) fragment.then = this.serializer.writeBranch(this._then);
    if (this._else) fragment.else = this.serializer.writeBranch(this._else);
    return fragment;
  }

  sourcePaths(): FieldPath[] {
    return this._condition.sourcePaths();
  }

  targetPaths(): FieldPath[] {
    return [...(this._then?.targetPaths() ?? []), ...(this._else?.targetPaths() ?? [])];
  }

  renameField(target: FieldPath, newName: string): void {
    this._condition.renameField(target, newName);
    this._then?.renameField(target, newName);
    this._else?.renameField(target, newName);
    if (this._original) this._original = renameFragment(this._original, target, newName);
  }

  clone(id: string = this.id): StructuredRule {
    return new StructuredRule({
      id,
      origin: this.origin,
      name: this._name,
      description: this._description,
      comment: this._comment,
      condition: this._condition,
      then: this._then,
      else: this._else,
      serializer: this.serializer,
      original: this._original,
    });
  }
}

export class RawRule extends Rule {
  private _fragment: RuleFragment;
  private readonly _reason: RawRuleReason;

  constructor(fragment: RuleFragment, reason: RawRuleReason, origin: RuleOrigin = "allOf", id: string = createRuleId()) {
    super(id, origin);
    this._fragment = cloneJsonCompatible(fragment);
    this._reason = reason;
  }

  get reason(): RawRuleReason {
    return this._reason;
  }

  get name(): string | undefined {
    return this._fragment.title;
  }

  get isStructured(): boolean {
    return false;
  }

  rename(name: string | undefined): void {
    const trimmed = name?.trim();
    if (trimmed) this._fragment.title = trimmed;
    else delete this._fragment.title;
  }

  toJSON(): RuleFragment {
    return cloneJsonCompatible(this._fragment);
  }

  sourcePaths(): FieldPath[] {
    return collectFragmentPaths(this._fragment.if);
  }

  targetPaths(): FieldPath[] {
    return [...collectFragmentPaths(this._fragment.then), ...collectFragmentPaths(this._fragment.else)];
  }

  renameField(target: FieldPath, newName: string): void {
    this._fragment = renameFragment(this._fragment, target, newName);
  }

  clone(id: string = this.id): RawRule {
    return new RawRule(this._fragment, this._reason, this.origin, id);
  }
}

function renameFragment(fragment: RuleFragment, target: FieldPath, newName: string): RuleFragment {
  const next = cloneJsonCompatible(fragment);
  for (const key of RULE_FRAGMENT_KEYS) {
    const value = next[key];
    if (value !== undefined) next[key] = renameFieldInFragment(value, target, newName);
  }
  return next;
}

export function isStructuredRule(rule: Rule): rule is StructuredRule {
  return rule instanceof StructuredRule;
}
