import { DEFS_SEGMENT, parseDefRef, type SchemaDocument } from "../document.js";
import { getDocumentNodeLabel, tryGetNodeAtPath, updateNodeAtPath } from "../editor/schema-document.js";
import { listSchemaChildren, type SchemaPath } from "../editor/schema-editor.js";
import { CompositionSchema } from "../model/composition-schema.js";
import { ObjectSchema } from "../model/object-schema.js";
import { RefSchema } from "../model/ref-schema.js";
import type { SchemaNode } from "../model/node.js";
import { buildPropertyScope } from "../scope.js";
import type { RuleFieldType } from "./condition-kinds.js";
import { fieldPathKey, sameFieldPath, type FieldPath, type RuleFragment } from "./fragment.js";
import type { Rule } from "./rule.js";
import { defaultRuleMapper, type RuleMapper } from "./rule-mapper.js";

export interface RuleHostInfo {
  readonly id: string;
  readonly path: readonly string[];
  readonly label: string;
  readonly ruleCount: number;
  /** UI scope of the host instance, when the host is reachable from the root. */
  readonly scope?: string;
}

export interface RuleReader {
  listHosts(): readonly RuleHostInfo[];
  getHost(hostId: string): RuleHostInfo | undefined;
  listRules(hostId: string): readonly Rule[];
  getRule(hostId: string, ruleId: string): Rule | undefined;
}

export interface RuleWriter {
  addRule(hostId: string, rule: Rule): string;
  updateRule(hostId: string, rule: Rule): void;
  removeRule(hostId: string, ruleId: string): void;
  moveRule(hostId: string, ruleId: string, toIndex: number): void;
  duplicateRule(hostId: string, ruleId: string): string | undefined;
  parseRule(fragment: RuleFragment, id?: string): Rule;
}

export interface RuleFieldInfo {
  readonly key: string;
  readonly path: FieldPath;
  readonly label: string;
  readonly type: RuleFieldType;
  readonly enumValues?: readonly unknown[];
  readonly required: boolean;
  readonly conditional: boolean;
  readonly node: SchemaNode;
  readonly schemaPath: readonly string[];
}

export interface FieldCatalog {
  listFields(hostId: string): readonly RuleFieldInfo[];
  getField(hostId: string, path: FieldPath): RuleFieldInfo | undefined;
}

export interface ConditionalFieldStore {
  promoteConditionalField(hostId: string, name: string): void;
}

export interface RuleReference {
  readonly hostId: string;
  readonly rule: Rule;
  readonly role: "source" | "target";
}

export function ruleHostId(path: readonly string[]): string {
  return JSON.stringify(path);
}

export function ruleFieldType(node: SchemaNode): RuleFieldType {
  switch (node.nodeKind) {
    case "ref":
    case "composition":
      return "untyped";
    default:
      return node.nodeKind;
  }
}

const MAX_FIELD_DEPTH = 4;

/** Adapter that exposes the rules of a {@link SchemaDocument} through narrow interfaces. */
export class SchemaDocumentRuleStore implements RuleReader, RuleWriter, FieldCatalog, ConditionalFieldStore {
  private _document: SchemaDocument;
  private hosts?: RuleHostInfo[];
  private readonly fields = new Map<string, RuleFieldInfo[]>();
  private readonly listeners = new Set<(document: SchemaDocument) => void>();

  constructor(
    document: SchemaDocument,
    readonly mapper: RuleMapper = defaultRuleMapper,
  ) {
    this._document = document;
  }

  get document(): SchemaDocument {
    return this._document;
  }

  setDocument(document: SchemaDocument): void {
    if (document === this._document) return;
    this._document = document;
    this.invalidate();
  }

  subscribe(listener: (document: SchemaDocument) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  listHosts(): readonly RuleHostInfo[] {
    this.hosts ??= this.collectHosts();
    return this.hosts;
  }

  getHost(hostId: string): RuleHostInfo | undefined {
    return this.listHosts().find((host) => host.id === hostId);
  }

  listRules(hostId: string): readonly Rule[] {
    return this.hostNode(hostId)?.rules.items ?? [];
  }

  getRule(hostId: string, ruleId: string): Rule | undefined {
    return this.hostNode(hostId)?.rules.get(ruleId);
  }

  addRule(hostId: string, rule: Rule): string {
    this.mutate(hostId, (host) => host.rules.add(rule));
    return rule.id;
  }

  updateRule(hostId: string, rule: Rule): void {
    this.mutate(hostId, (host) => host.rules.replace(rule));
  }

  removeRule(hostId: string, ruleId: string): void {
    this.mutate(hostId, (host) => host.rules.remove(ruleId));
  }

  moveRule(hostId: string, ruleId: string, toIndex: number): void {
    this.mutate(hostId, (host) => host.rules.move(ruleId, toIndex));
  }

  duplicateRule(hostId: string, ruleId: string): string | undefined {
    let id: string | undefined;
    this.mutate(hostId, (host) => {
      if (host.rules.get(ruleId)) id = host.rules.duplicate(ruleId).id;
    });
    return id;
  }

  parseRule(fragment: RuleFragment, id?: string): Rule {
    return this.mapper.fromJSON(fragment, "allOf", id);
  }

  promoteConditionalField(hostId: string, name: string): void {
    this.mutate(hostId, (host) => {
      const field = host.conditionalProperties.get(name);
      if (field) host.setProperty(name, field.clone());
    });
  }

  listFields(hostId: string): readonly RuleFieldInfo[] {
    const cached = this.fields.get(hostId);
    if (cached) return cached;
    const host = this.getHost(hostId);
    const node = this.hostNode(hostId);
    const result: RuleFieldInfo[] = [];
    if (host && node) this.collectFields(node, [], host.path, [], result, new Set([node]));
    this.fields.set(hostId, result);
    return result;
  }

  getField(hostId: string, path: FieldPath): RuleFieldInfo | undefined {
    return this.listFields(hostId).find((field) => sameFieldPath(field.path, path));
  }

  /** Resolves the host that owns rules for a schema tree path. */
  hostForPath(path: readonly string[]): { hostId: string; field?: FieldPath } | undefined {
    const canonical = this.canonicalPath(path);
    const node = tryGetNodeAtPath(this._document, [...canonical]);
    if (!node) return undefined;
    const resolved = this._document.resolveNode(node);
    if (resolved instanceof ObjectSchema) {
      const target = node instanceof RefSchema ? this.defPath(node) : canonical;
      if (target && this.getHost(ruleHostId(target))) return { hostId: ruleHostId(target) };
    }
    if (canonical.length === 0) return undefined;
    const parentPath = canonical.slice(0, -1);
    const parent = tryGetNodeAtPath(this._document, [...parentPath]);
    const name = canonical[canonical.length - 1];
    if (parent instanceof ObjectSchema && parent.getProperty(name)) {
      return { hostId: ruleHostId(parentPath), field: [name] };
    }
    return undefined;
  }

  /** Rules that read or change the field at a schema tree path. */
  referencesForPath(path: readonly string[]): RuleReference[] {
    const canonical = this.canonicalPath(path);
    const result: RuleReference[] = [];
    for (const host of this.listHosts()) {
      if (host.ruleCount === 0 || host.path.length >= canonical.length) continue;
      if (!host.path.every((segment, index) => canonical[index] === segment)) continue;
      const relative = canonical.slice(host.path.length);
      for (const rule of this.listRules(host.id)) {
        if (rule.targetPaths().some((target) => sameFieldPath(target, relative))) {
          result.push({ hostId: host.id, rule, role: "target" });
        } else if (rule.sourcePaths().some((source) => sameFieldPath(source, relative))) {
          result.push({ hostId: host.id, rule, role: "source" });
        }
      }
    }
    return result;
  }

  private canonicalPath(path: readonly string[]): string[] {
    let result: string[] = [];
    let index = 0;
    if (path[0] === DEFS_SEGMENT && path.length >= 2) {
      result = [path[0], path[1]];
      index = 2;
    }
    while (index < path.length) {
      const current = tryGetNodeAtPath(this._document, result);
      if (current instanceof RefSchema) {
        const def = this.defPath(current);
        if (!def) return [...path];
        result = def;
      }
      result = [...result, path[index]];
      index += 1;
    }
    return result;
  }

  private defPath(node: RefSchema): string[] | undefined {
    const parsed = parseDefRef(node.ref);
    return parsed && this._document.hasDef(parsed.name) ? [DEFS_SEGMENT, parsed.name] : undefined;
  }

  private hostNode(hostId: string): ObjectSchema | undefined {
    const host = this.getHost(hostId);
    if (!host) return undefined;
    const node = tryGetNodeAtPath(this._document, [...host.path]);
    return node instanceof ObjectSchema ? node : undefined;
  }

  private mutate(hostId: string, change: (host: ObjectSchema) => void): void {
    const host = this.getHost(hostId);
    if (!host) throw new Error(`Unknown rule host ${hostId}.`);
    const next = updateNodeAtPath(this._document, [...host.path], (node) => change(node as ObjectSchema));
    this.setDocument(next);
    for (const listener of this.listeners) listener(next);
  }

  private invalidate(): void {
    this.hosts = undefined;
    this.fields.clear();
  }

  private collectHosts(): RuleHostInfo[] {
    const scopes = this.collectDefScopes();
    const hosts: RuleHostInfo[] = [];
    const walk = (node: SchemaNode, path: SchemaPath, label: string, scope: string | undefined) => {
      if (node instanceof ObjectSchema) {
        hosts.push({ id: ruleHostId(path), path, label, ruleCount: node.rules.size, scope });
      }
      for (const childPath of listSchemaChildren(node, path)) {
        const child = tryGetNodeAtPath(this._document, childPath);
        if (!child) continue;
        const childLabel = `${label} › ${child.title ?? getDocumentNodeLabel(child, childPath)}`;
        const childScope =
          scope !== undefined && node instanceof ObjectSchema
            ? buildPropertyScope(scope, childPath[childPath.length - 1])
            : scope !== undefined && node.nodeKind === "composition" && childPath[path.length] === "allOf"
              ? scope
              : undefined;
        walk(child, childPath, childLabel, childScope);
      }
    };
    walk(this._document.root, [], getDocumentNodeLabel(this._document.root, []), "#");
    for (const [name, def] of this._document.defs) {
      walk(def, [DEFS_SEGMENT, name], def.title ?? name, scopes.get(name));
    }
    return hosts;
  }

  private collectDefScopes(): Map<string, string> {
    const scopes = new Map<string, string>();
    const walk = (node: SchemaNode, scope: string, depth: number) => {
      if (depth > 16) return;
      if (node instanceof RefSchema) {
        const parsed = parseDefRef(node.ref);
        if (!parsed || scopes.has(parsed.name)) return;
        const def = this._document.getDef(parsed.name);
        if (!def) return;
        scopes.set(parsed.name, scope);
        walk(def, scope, depth + 1);
        return;
      }
      if (node instanceof ObjectSchema) {
        for (const [name, child] of node.properties) walk(child, buildPropertyScope(scope, name), depth + 1);
        return;
      }
      if (node instanceof CompositionSchema) {
        for (const branch of node.allOf) walk(branch, scope, depth + 1);
      }
    };
    walk(this._document.root, "#", 0);
    return scopes;
  }

  private collectFields(
    object: ObjectSchema,
    prefix: FieldPath,
    schemaPrefix: readonly string[],
    labels: readonly string[],
    into: RuleFieldInfo[],
    seen: Set<ObjectSchema>,
  ): void {
    const entries: [string, SchemaNode, boolean][] = [
      ...[...object.properties].map(([name, node]) => [name, node, false] as [string, SchemaNode, boolean]),
      ...[...object.conditionalProperties].map(([name, node]) => [name, node, true] as [string, SchemaNode, boolean]),
    ];
    for (const [name, raw, conditional] of entries) {
      const node = this._document.resolveNode(raw);
      const path = [...prefix, name];
      const label = [...labels, raw.title ?? node.title ?? name];
      const schemaPath = [...schemaPrefix, name];
      into.push({
        key: fieldPathKey(path),
        path,
        label: label.join(" › "),
        type: ruleFieldType(node),
        enumValues: node.enumValues,
        required: object.isPropertyRequired(name),
        conditional,
        node,
        schemaPath,
      });
      if (node instanceof ObjectSchema && path.length < MAX_FIELD_DEPTH && !seen.has(node)) {
        this.collectFields(node, path, schemaPath, label, into, new Set([...seen, node]));
      }
    }
  }
}
