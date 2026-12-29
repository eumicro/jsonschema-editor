import { cloneJsonCompatible } from "../clone-value.js";
import { normalizeFieldPath, renameFieldPath, type FieldPath } from "./fragment.js";

export type ConditionGroupOperator = "all" | "any";

/** `inline` groups share one object fragment; `composed` groups use `allOf`/`anyOf`. */
export type ConditionGroupLayout = "inline" | "composed";

export abstract class Condition {
  abstract readonly kind: string;
  abstract sourcePaths(): FieldPath[];
  abstract clone(): Condition;
  abstract renameField(target: FieldPath, newName: string): void;
}

export abstract class FieldCondition extends Condition {
  private _path: string[];
  private _requirePresence: boolean;

  protected constructor(path: FieldPath, requirePresence = true) {
    super();
    this._path = normalizeFieldPath(path);
    this._requirePresence = requirePresence;
  }

  get path(): FieldPath {
    return this._path;
  }

  /** Whether the `if` fragment also requires the source field to be present. */
  get requirePresence(): boolean {
    return this._requirePresence;
  }

  abstract get value(): unknown;

  setPath(path: FieldPath): void {
    this._path = normalizeFieldPath(path);
  }

  setRequirePresence(requirePresence: boolean): void {
    this._requirePresence = requirePresence;
  }

  abstract setValue(value: unknown): void;

  sourcePaths(): FieldPath[] {
    return [this._path];
  }

  renameField(target: FieldPath, newName: string): void {
    this._path = renameFieldPath(this._path, target, newName);
  }

  abstract clone(): FieldCondition;
}

export type ComparisonOperator = "equals" | "notEquals" | "oneOf" | "noneOf";

export class ComparisonCondition extends FieldCondition {
  readonly kind: ComparisonOperator;
  private _value: unknown;

  constructor(kind: ComparisonOperator, path: FieldPath, value: unknown, requirePresence = true) {
    super(path, requirePresence);
    this.kind = kind;
    this._value = ComparisonCondition.normalize(kind, value);
  }

  get value(): unknown {
    return cloneJsonCompatible(this._value);
  }

  setValue(value: unknown): void {
    this._value = ComparisonCondition.normalize(this.kind, value);
  }

  clone(): ComparisonCondition {
    return new ComparisonCondition(this.kind, this.path, this._value, this.requirePresence);
  }

  private static normalize(kind: ComparisonOperator, value: unknown): unknown {
    if (kind === "oneOf" || kind === "noneOf") {
      if (!Array.isArray(value) || value.length === 0) {
        throw new Error("A set comparison needs at least one value.");
      }
      return cloneJsonCompatible(value);
    }
    if (value === undefined) throw new Error("A comparison needs a value.");
    return cloneJsonCompatible(value);
  }
}

export type RangeOperator =
  | "greaterThan"
  | "atLeast"
  | "lessThan"
  | "atMost"
  | "minLength"
  | "maxLength"
  | "minItems"
  | "maxItems";

const COUNT_OPERATORS = new Set<RangeOperator>(["minLength", "maxLength", "minItems", "maxItems"]);

export class RangeCondition extends FieldCondition {
  readonly kind: RangeOperator;
  private _value: number;

  constructor(kind: RangeOperator, path: FieldPath, value: number, requirePresence = true) {
    super(path, requirePresence);
    this.kind = kind;
    this._value = RangeCondition.normalize(kind, value);
  }

  get value(): number {
    return this._value;
  }

  setValue(value: unknown): void {
    this._value = RangeCondition.normalize(this.kind, value);
  }

  clone(): RangeCondition {
    return new RangeCondition(this.kind, this.path, this._value, this.requirePresence);
  }

  private static normalize(kind: RangeOperator, value: unknown): number {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error("A range condition needs a finite number.");
    }
    if (COUNT_OPERATORS.has(kind) && (!Number.isInteger(value) || value < 0)) {
      throw new Error("A length or count condition needs a non-negative integer.");
    }
    return value;
  }
}

export class PatternCondition extends FieldCondition {
  readonly kind = "pattern" as const;
  private _value: string;

  constructor(path: FieldPath, value: string, requirePresence = true) {
    super(path, requirePresence);
    this._value = PatternCondition.normalize(value);
  }

  get value(): string {
    return this._value;
  }

  setValue(value: unknown): void {
    this._value = PatternCondition.normalize(value);
  }

  clone(): PatternCondition {
    return new PatternCondition(this.path, this._value, this.requirePresence);
  }

  private static normalize(value: unknown): string {
    if (typeof value !== "string" || value === "") throw new Error("A pattern condition needs a pattern.");
    new RegExp(value);
    return value;
  }
}

export type PresenceOperator = "present" | "missing";

export class PresenceCondition extends FieldCondition {
  readonly kind: PresenceOperator;

  constructor(kind: PresenceOperator, path: FieldPath) {
    super(path, true);
    this.kind = kind;
  }

  get value(): undefined {
    return undefined;
  }

  setValue(_value: unknown): void {
    // Presence conditions carry no comparison value.
  }

  clone(): PresenceCondition {
    return new PresenceCondition(this.kind, this.path);
  }
}

export class ConditionGroup extends Condition {
  readonly kind = "group" as const;
  private _operator: ConditionGroupOperator;
  private _layout: ConditionGroupLayout;
  private _children: Condition[];

  constructor(
    operator: ConditionGroupOperator,
    children: readonly Condition[],
    layout: ConditionGroupLayout = operator === "all" ? "inline" : "composed",
  ) {
    super();
    if (children.length === 0) throw new Error("A condition group needs at least one condition.");
    this._operator = operator;
    this._layout = operator === "any" ? "composed" : layout;
    this._children = children.map((child) => child.clone());
  }

  get operator(): ConditionGroupOperator {
    return this._operator;
  }

  get layout(): ConditionGroupLayout {
    return this._layout;
  }

  get children(): readonly Condition[] {
    return this._children;
  }

  setOperator(operator: ConditionGroupOperator): void {
    this._operator = operator;
    if (operator === "any") this._layout = "composed";
  }

  add(condition: Condition): void {
    this._children.push(condition.clone());
  }

  replace(index: number, condition: Condition): void {
    this.assertIndex(index);
    this._children[index] = condition.clone();
  }

  remove(index: number): void {
    this.assertIndex(index);
    if (this._children.length === 1) throw new Error("A condition group needs at least one condition.");
    this._children.splice(index, 1);
  }

  sourcePaths(): FieldPath[] {
    return this._children.flatMap((child) => child.sourcePaths());
  }

  renameField(target: FieldPath, newName: string): void {
    for (const child of this._children) child.renameField(target, newName);
  }

  clone(): ConditionGroup {
    return new ConditionGroup(this._operator, this._children, this._layout);
  }

  private assertIndex(index: number): void {
    if (index < 0 || index >= this._children.length) throw new Error(`Condition index ${index} out of range.`);
  }
}
