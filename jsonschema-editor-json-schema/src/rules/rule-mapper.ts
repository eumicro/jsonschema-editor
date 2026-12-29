import type { JsonSchemaObject } from "../types.js";
import { ConditionGroup, FieldCondition, type Condition } from "./condition.js";
import {
  globalConditionKindRegistry,
  onlyKey,
  type ConditionKindCatalog,
} from "./condition-kinds.js";
import { RuleBranch, type Effect } from "./effect.js";
import { globalEffectKindRegistry, type EffectKindCatalog } from "./effect-kinds.js";
import {
  FragmentBuilder,
  fieldPathKey,
  isRecord,
  jsonEqual,
  type FieldPath,
  type RuleFragment,
  type SchemaFragment,
} from "./fragment.js";
import { RawRule, StructuredRule, type Rule, type RuleOrigin, type RuleSerializer } from "./rule.js";

const OBJECT_KEYS = new Set(["properties", "required"]);

function isObjectFragment(fragment: JsonSchemaObject): boolean {
  const keys = Object.keys(fragment);
  if (keys.length === 0 || keys.some((key) => !OBJECT_KEYS.has(key))) return false;
  if (fragment.properties !== undefined && !isRecord(fragment.properties)) return false;
  if (fragment.required !== undefined) {
    if (!Array.isArray(fragment.required) || fragment.required.some((name) => typeof name !== "string" || !name)) {
      return false;
    }
  }
  return true;
}

/** Recognizes structured conditions inside an `if` fragment. */
export class ConditionReader {
  constructor(private readonly kinds: ConditionKindCatalog) {}

  read(fragment: SchemaFragment): Condition | undefined {
    if (!isRecord(fragment)) return undefined;
    for (const [key, operator] of [["allOf", "all"], ["anyOf", "any"]] as const) {
      const list = fragment[key];
      if (onlyKey(fragment, key) && Array.isArray(list) && list.length > 0) {
        const children: Condition[] = [];
        for (const entry of list) {
          const child = this.read(entry);
          if (!child) return undefined;
          children.push(child);
        }
        return new ConditionGroup(operator, children, "composed");
      }
    }
    const found = this.readObject(fragment, [], undefined);
    if (!found || found.length === 0) return undefined;
    return found.length === 1 ? found[0] : new ConditionGroup("all", found, "inline");
  }

  private readObject(fragment: JsonSchemaObject, base: FieldPath, inherited: boolean | undefined): FieldCondition[] | undefined {
    const parentKinds = this.kinds.list().filter((kind) => kind.placement === "parent");
    if (inherited !== false) {
      for (const kind of parentKinds) {
        for (const name of kind.locate?.(fragment) ?? []) {
          if (!name) continue;
          const condition = kind.recognize(fragment, { path: [...base, name], requirePresence: true });
          if (condition) return [condition];
        }
      }
    }
    if (!isObjectFragment(fragment)) return undefined;

    const required = fragment.required ?? [];
    const properties = fragment.properties ?? {};
    const result: FieldCondition[] = [];

    for (const [name, child] of Object.entries(properties)) {
      if (!name || !isRecord(child)) return undefined;
      const path = [...base, name];
      const present = required.includes(name);
      if (inherited !== undefined && inherited !== present) return undefined;

      const direct = this.readField(child, path, present);
      if (direct) {
        result.push(direct);
        continue;
      }
      const nested = this.readObject(child, path, present);
      if (!nested || nested.length === 0) return undefined;
      result.push(...nested);
    }

    for (const name of required) {
      if (Object.hasOwn(properties, name)) continue;
      if (inherited === false) return undefined;
      const standalone: JsonSchemaObject = { required: [name] };
      const path = [...base, name];
      const condition = parentKinds
        .map((kind) => kind.recognize(standalone, { path, requirePresence: true }))
        .find((candidate) => candidate !== undefined);
      if (!condition) return undefined;
      result.push(condition);
    }
    return result;
  }

  private readField(fragment: JsonSchemaObject, path: FieldPath, requirePresence: boolean): FieldCondition | undefined {
    for (const kind of this.kinds.list()) {
      if (kind.placement !== "field") continue;
      const condition = kind.recognize(fragment, { path, requirePresence });
      if (condition) return condition;
    }
    return undefined;
  }
}

/** Recognizes effects inside a `then` or `else` fragment. */
export class BranchReader {
  constructor(private readonly kinds: EffectKindCatalog) {}

  read(fragment: SchemaFragment): RuleBranch | undefined {
    if (!isRecord(fragment)) return undefined;
    if (Object.keys(fragment).length === 0) return new RuleBranch();
    const effects: Effect[] = [];
    return this.readObject(fragment, [], effects) ? new RuleBranch(effects) : undefined;
  }

  private readObject(fragment: JsonSchemaObject, base: FieldPath, effects: Effect[]): boolean {
    if (!isObjectFragment(fragment)) return false;
    for (const name of fragment.required ?? []) {
      const kind = this.kinds.list().find((candidate) => candidate.placement === "parent");
      if (!kind) return false;
      effects.push(kind.create([...base, name], true));
    }
    for (const [name, child] of Object.entries(fragment.properties ?? {}) as [string, unknown][]) {
      if (!name) return false;
      const path = [...base, name];
      if (child === false) {
        const kind = this.kinds.list().find((candidate) => candidate.placement === "forbid");
        if (!kind) return false;
        effects.push(kind.create(path, false));
        continue;
      }
      if (!isRecord(child) || Object.keys(child).length === 0) return false;
      const nested: JsonSchemaObject = {};
      for (const [key, value] of Object.entries(child)) {
        if (OBJECT_KEYS.has(key)) {
          nested[key] = value;
          continue;
        }
        const kind = this.kinds.get(key);
        if (!kind || kind.placement !== "field" || !kind.accepts(value)) return false;
        effects.push(kind.create(path, value));
      }
      if (Object.keys(nested).length > 0 && !this.readObject(nested, path, effects)) return false;
    }
    return true;
  }
}

/** Writes structured conditions and branches back to JSON Schema fragments. */
export class RuleFragmentWriter implements RuleSerializer {
  constructor(
    private readonly conditions: ConditionKindCatalog,
    private readonly effects: EffectKindCatalog,
  ) {}

  writeCondition(condition: Condition): SchemaFragment {
    if (condition instanceof ConditionGroup) {
      if (condition.layout === "inline" && condition.operator === "all" && this.canInline(condition.children)) {
        return this.writeInline(condition.children as FieldCondition[]);
      }
      const key = condition.operator === "all" ? "allOf" : "anyOf";
      return { [key]: condition.children.map((child) => this.writeCondition(child) as JsonSchemaObject) };
    }
    if (condition instanceof FieldCondition) return this.writeInline([condition]);
    throw new Error(`Unsupported condition ${condition.kind}.`);
  }

  writeBranch(branch: RuleBranch): SchemaFragment {
    const builder = new FragmentBuilder();
    for (const effect of branch.effects) {
      const kind = this.effects.get(effect.kind);
      if (!kind) throw new Error(`Unknown effect kind ${effect.kind}.`);
      if (kind.placement === "parent") builder.addRequired(effect.path);
      else if (kind.placement === "forbid") builder.setProperty(effect.path, false);
      else builder.merge(effect.path, { [effect.kind]: effect.value });
    }
    return builder.build();
  }

  private canInline(children: readonly Condition[]): boolean {
    const presence = new Map<string, boolean>();
    const leaves = new Set<string>();
    for (const child of children) {
      if (!(child instanceof FieldCondition)) return false;
      const kind = this.conditions.get(child.kind);
      if (!kind) return false;
      if (kind.placement === "parent" && !onlyKey(kind.write(child), "required")) return false;
      const key = fieldPathKey(child.path);
      if (leaves.has(key)) return false;
      leaves.add(key);
      for (let depth = 1; depth <= child.path.length; depth += 1) {
        const prefix = fieldPathKey(child.path.slice(0, depth));
        const known = presence.get(prefix);
        if (known !== undefined && known !== child.requirePresence) return false;
        presence.set(prefix, child.requirePresence);
      }
    }
    for (const child of children as readonly FieldCondition[]) {
      for (let depth = 1; depth < child.path.length; depth += 1) {
        if (leaves.has(fieldPathKey(child.path.slice(0, depth)))) return false;
      }
    }
    return true;
  }

  private writeInline(conditions: readonly FieldCondition[]): JsonSchemaObject {
    const builder = new FragmentBuilder();
    for (const condition of conditions) {
      const kind = this.conditions.get(condition.kind);
      if (!kind) throw new Error(`Unknown condition kind ${condition.kind}.`);
      const fragment = kind.write(condition);
      if (kind.placement === "parent") {
        for (let depth = 1; depth < condition.path.length; depth += 1) {
          builder.addRequired(condition.path.slice(0, depth));
        }
        const parentPath = condition.path.slice(0, -1);
        if (onlyKey(fragment, "required")) builder.addRequired(condition.path);
        else builder.merge(parentPath, fragment);
        continue;
      }
      if (condition.requirePresence) {
        for (let depth = 1; depth <= condition.path.length; depth += 1) {
          builder.addRequired(condition.path.slice(0, depth));
        }
      }
      builder.setProperty(condition.path, fragment);
    }
    return builder.build();
  }
}

/** Compares fragments; `required` is treated as a set. */
function sameFragment(left: SchemaFragment, right: SchemaFragment): boolean {
  return jsonEqual(normalizeRequired(left), normalizeRequired(right));
}

function normalizeRequired(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeRequired);
  if (!isRecord(value)) return value;
  const next: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key === "required" && Array.isArray(entry)) next[key] = [...entry].map(String).sort();
    else if (key === "const" || key === "enum") next[key] = entry;
    else next[key] = normalizeRequired(entry);
  }
  return next;
}

/** Translates between raw `if`/`then`/`else` fragments and rule objects. */
export class RuleMapper {
  private readonly conditionReader: ConditionReader;
  private readonly branchReader: BranchReader;
  readonly serializer: RuleSerializer;

  constructor(
    readonly conditionKinds: ConditionKindCatalog = globalConditionKindRegistry,
    readonly effectKinds: EffectKindCatalog = globalEffectKindRegistry,
  ) {
    this.conditionReader = new ConditionReader(conditionKinds);
    this.branchReader = new BranchReader(effectKinds);
    this.serializer = new RuleFragmentWriter(conditionKinds, effectKinds);
  }

  fromJSON(fragment: RuleFragment, origin: RuleOrigin = "allOf", id?: string): Rule {
    if (fragment.if === undefined) return new RawRule(fragment, "missingCondition", origin, id);
    const condition = this.conditionReader.read(fragment.if);
    if (!condition || !sameFragment(this.serializer.writeCondition(condition), fragment.if)) {
      return new RawRule(fragment, "unsupportedCondition", origin, id);
    }
    const branches: { then?: RuleBranch; else?: RuleBranch } = {};
    for (const key of ["then", "else"] as const) {
      const raw = fragment[key];
      if (raw === undefined) continue;
      const branch = this.branchReader.read(raw);
      if (!branch || !sameFragment(this.serializer.writeBranch(branch), raw)) {
        return new RawRule(fragment, "unsupportedBranch", origin, id);
      }
      branches[key] = branch;
    }
    return new StructuredRule({
      id,
      origin,
      name: fragment.title,
      description: fragment.description,
      comment: fragment.$comment,
      condition,
      ...branches,
      serializer: this.serializer,
      original: fragment,
    });
  }

  toJSON(rule: Rule): RuleFragment {
    return rule.toJSON();
  }
}

export const defaultRuleMapper = new RuleMapper();
