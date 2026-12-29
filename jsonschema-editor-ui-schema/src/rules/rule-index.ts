import {
  ArraySchema,
  CompositionSchema,
  ObjectSchema,
  RefSchema,
  RawRule,
  isRuleEntry,
  parseDefRef,
  type Rule,
  type SchemaDocument,
  type SchemaNode,
} from "@jsonschema-editor/json-schema";

export interface IndexedRule {
  readonly rule: Rule;
  /** JSON pointer of the schema object that carries the rule. */
  readonly schemaPath: string;
}

export interface IndexedRuleHost {
  readonly node: SchemaNode;
  readonly rules: readonly IndexedRule[];
}

function pointer(base: string, ...segments: (string | number)[]): string {
  return segments.reduce<string>(
    (path, segment) => `${path}/${String(segment).replace(/~/g, "~0").replace(/\//g, "~1")}`,
    base,
  );
}

/** Finds every schema node that carries conditional rules. */
export class RuleIndex {
  private readonly hosts = new Map<SchemaNode, IndexedRuleHost>();
  private readonly reachable = new Set<SchemaNode>();
  private readonly visiting = new Set<SchemaNode>();
  private readonly visited = new Map<SchemaNode, boolean>();

  constructor(private readonly document: SchemaDocument) {
    this.visit(document.root, "#");
  }

  get isEmpty(): boolean {
    return this.hosts.size === 0;
  }

  get size(): number {
    return this.hosts.size;
  }

  list(): readonly IndexedRuleHost[] {
    return [...this.hosts.values()];
  }

  hostFor(node: SchemaNode): IndexedRuleHost | undefined {
    return this.hosts.get(node);
  }

  /** True when the node or one of its descendants carries rules. */
  containsRules(node: SchemaNode): boolean {
    return this.reachable.has(node);
  }

  private visit(node: SchemaNode, path: string): boolean {
    if (node instanceof RefSchema) {
      const target = this.document.resolveRef(node.ref);
      const parsed = parseDefRef(node.ref);
      if (!target || !parsed) return false;
      if (this.visiting.has(target)) {
        this.reachable.add(node);
        return true;
      }
      const found = this.visited.get(target) ?? this.visit(target, pointer("#", parsed.defsKey, parsed.name));
      if (found) this.reachable.add(node);
      return found;
    }
    this.visiting.add(node);
    const rules = this.rulesOf(node, path);
    if (rules.length > 0) this.hosts.set(node, { node, rules });
    let found = rules.length > 0;

    if (node instanceof ObjectSchema) {
      for (const [name, child] of node.properties) found = this.visit(child, pointer(path, "properties", name)) || found;
    } else if (node instanceof ArraySchema) {
      if (node.items) found = this.visit(node.items, pointer(path, "items")) || found;
      node.prefixItems.forEach((child, index) => {
        found = this.visit(child, pointer(path, node.tupleKeyword, index)) || found;
      });
    } else if (node instanceof CompositionSchema) {
      const offsets = compositionOffsets(node);
      node.allOf.forEach((branch, index) => {
        found = this.visit(branch, pointer(path, "allOf", offsets[index])) || found;
      });
    }

    this.visiting.delete(node);
    this.visited.set(node, found);
    if (found) this.reachable.add(node);
    return found;
  }

  private rulesOf(node: SchemaNode, path: string): IndexedRule[] {
    if (node instanceof ObjectSchema) {
      let composed = 0;
      return node.rules.items.map((rule) => ({
        rule,
        schemaPath: rule.origin === "direct" ? path : pointer(path, "allOf", composed++),
      }));
    }
    const result: IndexedRule[] = [];
    const direct = node.conditionalFragment;
    if (direct) result.push({ rule: new RawRule(direct, "unsupportedCondition", "direct"), schemaPath: path });
    if (node instanceof CompositionSchema && node.rules.length > 0) {
      const entries = node.toJSON().allOf ?? [];
      const pending = [...node.rules];
      entries.forEach((entry, index) => {
        if (pending.length > 0 && isRuleEntry(entry)) {
          result.push({ rule: pending.shift()!, schemaPath: pointer(path, "allOf", index) });
        }
      });
    }
    return result;
  }
}

function compositionOffsets(node: CompositionSchema): number[] {
  if (node.rules.length === 0) return node.allOf.map((_, index) => index);
  const entries = node.toJSON().allOf ?? [];
  const offsets: number[] = [];
  entries.forEach((entry, index) => {
    if (!isRuleEntry(entry)) offsets.push(index);
  });
  return offsets;
}
