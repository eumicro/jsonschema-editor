import { cloneJsonCompatible } from "../clone-value.js";
import { normalizeFieldPath, renameFieldPath, type FieldPath } from "./fragment.js";

export abstract class Effect {
  private _path: string[];

  protected constructor(path: FieldPath) {
    this._path = normalizeFieldPath(path);
  }

  abstract readonly kind: string;
  abstract get value(): unknown;
  abstract setValue(value: unknown): void;
  abstract clone(): Effect;

  get path(): FieldPath {
    return this._path;
  }

  setPath(path: FieldPath): void {
    this._path = normalizeFieldPath(path);
  }

  renameField(target: FieldPath, newName: string): void {
    this._path = renameFieldPath(this._path, target, newName);
  }
}

export class RequiredEffect extends Effect {
  readonly kind = "required" as const;

  constructor(path: FieldPath) {
    super(path);
  }

  get value(): true {
    return true;
  }

  setValue(_value: unknown): void {
    // Required is a flag.
  }

  clone(): RequiredEffect {
    return new RequiredEffect(this.path);
  }
}

export class ForbiddenEffect extends Effect {
  readonly kind = "forbidden" as const;

  constructor(path: FieldPath) {
    super(path);
  }

  get value(): false {
    return false;
  }

  setValue(_value: unknown): void {
    // Forbidden is a flag.
  }

  clone(): ForbiddenEffect {
    return new ForbiddenEffect(this.path);
  }
}

export class ConstraintEffect extends Effect {
  readonly kind: string;
  private _value: unknown;

  constructor(kind: string, path: FieldPath, value: unknown) {
    super(path);
    if (!kind) throw new Error("A constraint effect needs a keyword.");
    this.kind = kind;
    this._value = ConstraintEffect.normalize(value);
  }

  get value(): unknown {
    return cloneJsonCompatible(this._value);
  }

  setValue(value: unknown): void {
    this._value = ConstraintEffect.normalize(value);
  }

  clone(): ConstraintEffect {
    return new ConstraintEffect(this.kind, this.path, this._value);
  }

  private static normalize(value: unknown): unknown {
    if (value === undefined) throw new Error("A constraint effect needs a value.");
    return cloneJsonCompatible(value);
  }
}

export type AnnotationKeyword = "title" | "description";

export class AnnotationEffect extends Effect {
  readonly kind: AnnotationKeyword;
  private _value: string;

  constructor(kind: AnnotationKeyword, path: FieldPath, value: string) {
    super(path);
    this.kind = kind;
    this._value = AnnotationEffect.normalize(value);
  }

  get value(): string {
    return this._value;
  }

  setValue(value: unknown): void {
    this._value = AnnotationEffect.normalize(value);
  }

  clone(): AnnotationEffect {
    return new AnnotationEffect(this.kind, this.path, this._value);
  }

  private static normalize(value: unknown): string {
    if (typeof value !== "string") throw new Error("An annotation effect needs text.");
    return value;
  }
}

export class RuleBranch {
  private _effects: Effect[];

  constructor(effects: readonly Effect[] = []) {
    this._effects = effects.map((effect) => effect.clone());
  }

  get effects(): readonly Effect[] {
    return this._effects;
  }

  get isEmpty(): boolean {
    return this._effects.length === 0;
  }

  add(effect: Effect): void {
    this._effects.push(effect.clone());
  }

  replace(index: number, effect: Effect): void {
    this.assertIndex(index);
    this._effects[index] = effect.clone();
  }

  remove(index: number): void {
    this.assertIndex(index);
    this._effects.splice(index, 1);
  }

  targetPaths(): FieldPath[] {
    return this._effects.map((effect) => effect.path);
  }

  renameField(target: FieldPath, newName: string): void {
    for (const effect of this._effects) effect.renameField(target, newName);
  }

  clone(): RuleBranch {
    return new RuleBranch(this._effects);
  }

  private assertIndex(index: number): void {
    if (index < 0 || index >= this._effects.length) throw new Error(`Effect index ${index} out of range.`);
  }
}
