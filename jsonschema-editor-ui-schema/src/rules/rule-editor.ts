import {
  RawRule,
  RuleBranch,
  StructuredRule,
  cloneJsonCompatible,
  createRuleId,
  fieldPathKey,
  isRuleEntry,
  isStructuredRule,
  jsonEqual,
  parseFieldPathKey,
  sameFieldPath,
  type ConditionKindCatalog,
  type Effect,
  type EffectKindCatalog,
  type FieldCatalog,
  type FieldPath,
  type PropertyCatalog,
  type Rule,
  type RuleBranchName,
  type RuleFragment,
  type RuleReader,
  type RuleSerializer,
  type RuleWriter,
  type SchemaNode,
} from "@jsonschema-editor/json-schema";
import { ConditionEditorViewModel, fieldOptions, type RuleOption } from "./condition-editor.js";
import { PropertyListViewModel } from "./property-list.js";
import type { RuleSummarizer, RuleTranslate } from "./rule-summary.js";
import {
  createPresentationRule,
  isLinkedPresentationRule,
  type PresentationEffect,
  type PresentationRuleStore,
} from "./ui-rule-link.js";
import { ViewModel } from "./view-model.js";

export interface RuleNoticeState {
  readonly severity: "error" | "warning" | "info";
  readonly message: string;
}

export interface EffectRowState {
  readonly id: string;
  readonly fieldKey: string;
  readonly property: string;
  readonly propertyLabel: string;
  readonly control: string;
  readonly value: unknown;
  readonly baseValue: unknown;
  readonly valid: boolean;
  readonly node?: SchemaNode;
}

export interface PresentationOptionState {
  readonly fieldKey: string;
  readonly label: string;
  readonly effect?: PresentationEffect;
  readonly available: boolean;
}

export type RuleSaveStatus = "empty" | "saved" | "draft" | "invalid";

export interface RuleEditorState {
  readonly hostId: string;
  readonly hostLabel: string;
  readonly ruleId?: string;
  readonly name: string;
  readonly status: RuleSaveStatus;
  readonly structured: boolean;
  readonly jsonMode: boolean;
  readonly json: string;
  readonly jsonError?: string;
  readonly fields: readonly RuleOption[];
  readonly then: readonly EffectRowState[];
  readonly else: readonly EffectRowState[];
  readonly hasElse: boolean;
  readonly editingEffect?: string;
  readonly notices: readonly RuleNoticeState[];
  readonly presentation: readonly PresentationOptionState[];
  readonly pendingPresentation?: { readonly fieldKey: string; readonly effect: PresentationEffect };
  readonly conditionalFields: readonly RuleOption[];
  readonly readonly: boolean;
}

interface EffectDraft {
  id: string;
  path: string[];
  property: string;
  value: unknown;
}

export interface RuleEditorDependencies {
  readonly reader: RuleReader;
  readonly writer: RuleWriter;
  readonly fields: FieldCatalog;
  readonly properties: PropertyCatalog;
  readonly conditionKinds: ConditionKindCatalog;
  readonly effectKinds: EffectKindCatalog;
  readonly serializer: RuleSerializer;
  readonly summarizer: RuleSummarizer;
  readonly t: RuleTranslate;
  readonly presentation?: PresentationRuleStore;
  readonly promoteField?: (hostId: string, name: string) => void;
  readonly onSaved?: (ruleId: string) => void;
}

let nextEffectId = 0;
const effectId = () => `e${++nextEffectId}`;

const LOWER = new Set(["minimum", "exclusiveMinimum", "minLength", "minItems", "minProperties"]);
const UPPER = new Set(["maximum", "exclusiveMaximum", "maxLength", "maxItems", "maxProperties"]);

/** Holds the draft of one rule and writes valid states back to the model. */
export class RuleEditorViewModel extends ViewModel<RuleEditorState> {
  readonly conditions: ConditionEditorViewModel;
  readonly propertyList: PropertyListViewModel;

  private hostId = "";
  private ruleId?: string;
  private persisted = false;
  private original?: Rule;
  private name = "";
  private structured = true;
  private jsonMode = false;
  private json = "";
  private jsonError?: string;
  private branches: Record<RuleBranchName, EffectDraft[]> = { then: [], else: [] };
  private hasElse = false;
  private editingEffect?: string;
  private dirty = false;
  private readonlyMode = false;
  private pending?: { fieldKey: string; effect: PresentationEffect };
  private draftRule?: Rule;

  constructor(private readonly deps: RuleEditorDependencies) {
    super();
    this.conditions = new ConditionEditorViewModel(deps.fields, deps.conditionKinds, () => this.changed());
    this.propertyList = new PropertyListViewModel(deps.properties, deps.t, (id, value) => {
      if (this.editingEffect) this.setEffectProperty(this.editingEffect, id, value);
    });
    this.publish();
  }

  /** The current draft when it can be evaluated. */
  get draft(): Rule | undefined {
    return this.draftRule;
  }

  setReadonly(readonly: boolean): void {
    this.readonlyMode = readonly;
    this.publish();
  }

  clear(hostId = this.hostId): void {
    this.hostId = hostId;
    this.ruleId = undefined;
    this.original = undefined;
    this.draftRule = undefined;
    this.persisted = false;
    this.dirty = false;
    this.pending = undefined;
    this.editingEffect = undefined;
    this.publish();
  }

  open(hostId: string, ruleId: string): void {
    const rule = this.deps.reader.getRule(hostId, ruleId);
    if (!rule) {
      this.clear(hostId);
      return;
    }
    this.load(hostId, rule, true);
  }

  create(hostId: string, target?: FieldPath): void {
    if (this.readonlyMode) return;
    this.hostId = hostId;
    this.ruleId = createRuleId();
    this.original = undefined;
    this.draftRule = undefined;
    this.persisted = false;
    this.name = "";
    this.structured = true;
    this.jsonMode = false;
    this.json = "";
    this.jsonError = undefined;
    this.pending = undefined;
    this.editingEffect = undefined;
    this.conditions.load(hostId);
    const field = target ?? this.deps.fields.listFields(hostId)[0]?.path;
    this.branches = { then: field ? [this.newEffect(field)] : [], else: [] };
    this.hasElse = false;
    this.dirty = true;
    this.draftRule = this.buildDraft();
    this.publish();
  }

  /** Rebuilds from the model after an external change. */
  sync(): void {
    if (!this.ruleId || !this.persisted) {
      this.conditions.refresh();
      this.publish();
      return;
    }
    const rule = this.deps.reader.getRule(this.hostId, this.ruleId);
    if (!rule) {
      this.clear();
      return;
    }
    if (this.original && jsonEqual(rule.toJSON(), this.original.toJSON())) {
      this.original = rule;
      this.conditions.refresh();
      this.publish();
      return;
    }
    this.load(this.hostId, rule, true);
  }

  setName(name: string): void {
    if (this.readonlyMode || !this.ruleId) return;
    this.name = name;
    if (!this.structured) {
      const rule = this.original?.clone();
      if (!rule) return;
      rule.rename(name);
      this.save(rule);
      this.json = JSON.stringify(rule.toJSON(), null, 2);
      this.publish();
      return;
    }
    this.changed();
  }

  addEffect(branch: RuleBranchName): void {
    if (this.readonlyMode) return;
    const field = this.deps.fields.listFields(this.hostId)[0];
    if (!field) return;
    const effect = this.newEffect(field.path);
    this.branches[branch].push(effect);
    this.changed();
    this.editEffect(effect.id);
  }

  removeEffect(id: string): void {
    if (this.readonlyMode) return;
    for (const branch of ["then", "else"] as const) {
      this.branches[branch] = this.branches[branch].filter((effect) => effect.id !== id);
    }
    if (this.editingEffect === id) this.editingEffect = undefined;
    this.changed();
  }

  setEffectField(id: string, fieldKey: string): void {
    const effect = this.findEffect(id);
    if (!effect || this.readonlyMode) return;
    effect.path = parseFieldPathKey(fieldKey);
    const field = this.deps.fields.getField(this.hostId, effect.path);
    const property = field ? this.deps.properties.getProperty(field, effect.property) : undefined;
    if (!property) {
      const fallback = this.newEffect(effect.path);
      effect.property = fallback.property;
      effect.value = fallback.value;
    }
    this.changed();
    if (this.editingEffect === id) this.editEffect(id);
  }

  setEffectProperty(id: string, property: string, value: unknown): void {
    const effect = this.findEffect(id);
    if (!effect || this.readonlyMode) return;
    effect.property = property;
    effect.value = this.coerce(effect.path, property, value);
    this.changed();
  }

  setEffectValue(id: string, value: unknown): void {
    const effect = this.findEffect(id);
    if (!effect || this.readonlyMode) return;
    effect.value = this.coerce(effect.path, effect.property, value);
    this.changed();
    if (this.editingEffect === id) this.loadPropertyList(effect);
  }

  editEffect(id: string | undefined): void {
    const effect = id ? this.findEffect(id) : undefined;
    this.editingEffect = effect && this.editingEffect !== id ? id : undefined;
    if (effect && this.editingEffect) {
      this.propertyList.setQuery("");
      this.loadPropertyList(effect);
    }
    this.publish();
  }

  setHasElse(enabled: boolean): void {
    if (this.readonlyMode) return;
    this.hasElse = enabled;
    if (!enabled) this.branches.else = [];
    this.changed();
  }

  setJsonMode(enabled: boolean): void {
    if (!this.ruleId) return;
    if (!enabled && !this.structured) return;
    this.jsonMode = enabled;
    this.jsonError = undefined;
    if (enabled) {
      const rule = this.draftRule ?? this.original;
      this.json = rule ? JSON.stringify(rule.toJSON(), null, 2) : "";
    }
    this.publish();
  }

  setJson(text: string): void {
    if (this.readonlyMode) return;
    this.json = text;
    this.jsonError = undefined;
    this.dirty = true;
    this.publish();
  }

  apply(): boolean {
    if (this.readonlyMode || !this.ruleId) return false;
    if (this.jsonMode) return this.applyJson();
    const rule = this.buildDraft();
    if (!rule) {
      this.publish();
      return false;
    }
    this.save(rule);
    this.publish();
    return true;
  }

  discard(): void {
    if (!this.ruleId) return;
    const rule = this.persisted ? this.deps.reader.getRule(this.hostId, this.ruleId) : undefined;
    if (rule) this.load(this.hostId, rule, true);
    else this.clear();
  }

  setPresentation(fieldKey: string, effect: PresentationEffect | undefined): void {
    const store = this.deps.presentation;
    const host = this.deps.reader.getHost(this.hostId);
    const rule = this.original;
    if (!store || !host || !rule || this.readonlyMode) return;
    const target = parseFieldPathKey(fieldKey);
    const current = store.current(host, target);
    if (!effect) {
      if (isLinkedPresentationRule(host, rule, current)) store.write(host, target, undefined);
    } else if (current && !isLinkedPresentationRule(host, rule, current)) {
      this.pending = { fieldKey, effect };
    } else {
      store.write(host, target, createPresentationRule(host, rule, effect));
    }
    this.publish();
  }

  confirmPresentation(accept: boolean): void {
    const pending = this.pending;
    this.pending = undefined;
    const host = this.deps.reader.getHost(this.hostId);
    if (accept && pending && host && this.original && this.deps.presentation) {
      this.deps.presentation.write(host, parseFieldPathKey(pending.fieldKey), createPresentationRule(host, this.original, pending.effect));
    }
    this.publish();
  }

  promoteField(name: string): void {
    if (this.readonlyMode || !this.deps.promoteField) return;
    this.deps.promoteField(this.hostId, name);
    this.sync();
  }

  private load(hostId: string, rule: Rule, persisted: boolean): void {
    this.hostId = hostId;
    this.ruleId = rule.id;
    this.original = rule;
    this.draftRule = rule;
    this.persisted = persisted;
    this.name = rule.name ?? "";
    this.structured = isStructuredRule(rule);
    this.jsonMode = !this.structured;
    this.json = JSON.stringify(rule.toJSON(), null, 2);
    this.jsonError = undefined;
    this.editingEffect = undefined;
    this.pending = undefined;
    this.dirty = false;
    if (isStructuredRule(rule)) {
      this.conditions.load(hostId, rule.condition);
      this.branches = { then: toDrafts(rule.then), else: toDrafts(rule.else) };
      this.hasElse = rule.else !== undefined;
    } else {
      this.conditions.load(hostId);
      this.branches = { then: [], else: [] };
      this.hasElse = false;
    }
    this.publish();
  }

  private changed(): void {
    if (this.readonlyMode || !this.ruleId) return;
    this.dirty = true;
    this.draftRule = this.buildDraft();
    if (this.draftRule) this.save(this.draftRule);
    this.publish();
  }

  private save(rule: Rule): void {
    const previous = this.original;
    if (this.persisted) this.deps.writer.updateRule(this.hostId, rule);
    else {
      this.deps.writer.addRule(this.hostId, rule);
      this.persisted = true;
    }
    this.original = this.deps.reader.getRule(this.hostId, rule.id) ?? rule;
    this.draftRule = this.original;
    this.dirty = false;
    if (previous) this.relinkPresentation(previous, this.original);
    this.deps.onSaved?.(rule.id);
  }

  private relinkPresentation(previous: Rule, next: Rule): void {
    const store = this.deps.presentation;
    const host = this.deps.reader.getHost(this.hostId);
    if (!store || !host || jsonEqual(previous.fragment("if"), next.fragment("if"))) return;
    for (const target of uniquePaths(next.targetPaths())) {
      const current = store.current(host, target);
      if (current && isLinkedPresentationRule(host, previous, current) && (current.effect === "SHOW" || current.effect === "ENABLE")) {
        store.write(host, target, createPresentationRule(host, next, current.effect));
      }
    }
  }

  private applyJson(): boolean {
    try {
      const parsed: unknown = JSON.parse(this.json);
      if (!isRuleEntry(parsed)) throw new Error("invalid");
      const rule = this.deps.writer.parseRule(parsed as RuleFragment, this.ruleId);
      this.save(rule);
      this.load(this.hostId, this.original!, true);
      this.jsonMode = true;
      this.publish();
      return true;
    } catch {
      this.jsonError = this.deps.t("rules.notices.invalidJson");
      this.publish();
      return false;
    }
  }

  private buildDraft(): Rule | undefined {
    if (!this.ruleId || !this.structured) return this.original;
    const condition = this.conditions.build();
    if (!condition) return undefined;
    try {
      const then = this.buildBranch(this.branches.then);
      const otherwise = this.hasElse ? this.buildBranch(this.branches.else) : undefined;
      if (then.isEmpty && (!otherwise || otherwise.isEmpty)) return undefined;
      const base = this.original && isStructuredRule(this.original) ? this.original.clone() : undefined;
      const rule =
        base ??
        new StructuredRule({ id: this.ruleId, condition, then, else: otherwise, serializer: this.deps.serializer });
      if (base) {
        base.setCondition(condition);
        base.setBranch("then", then.isEmpty && !base.then ? undefined : then);
        base.setBranch("else", otherwise);
      }
      if ((rule.name ?? "") !== this.name.trim()) rule.rename(this.name);
      return rule;
    } catch {
      return undefined;
    }
  }

  private buildBranch(drafts: readonly EffectDraft[]): RuleBranch {
    const seen = new Set<string>();
    const effects: Effect[] = drafts.map((draft) => {
      const key = `${fieldPathKey(draft.path)}:${draft.property}`;
      if (seen.has(key)) throw new Error("Duplicate effect.");
      seen.add(key);
      return this.buildEffect(draft);
    });
    for (const draft of drafts) {
      if (this.deps.effectKinds.get(draft.property)?.placement !== "forbid") continue;
      const conflict = drafts.some(
        (other) =>
          other !== draft &&
          this.deps.effectKinds.get(other.property)?.placement !== "parent" &&
          draft.path.every((segment, index) => other.path[index] === segment),
      );
      if (conflict) throw new Error("Conflicting effect.");
    }
    return new RuleBranch(effects);
  }

  private buildEffect(draft: EffectDraft): Effect {
    const kind = this.deps.effectKinds.get(draft.property);
    if (!kind?.accepts(draft.value)) throw new Error("Invalid effect.");
    return kind.create(draft.path, draft.value);
  }

  private newEffect(path: FieldPath): EffectDraft {
    const field = this.deps.fields.getField(this.hostId, path);
    const property = field ? this.deps.properties.listProperties(field)[0] : undefined;
    return {
      id: effectId(),
      path: [...path],
      property: property?.id ?? "required",
      value: property?.kind.defaultValue?.() ?? true,
    };
  }

  private coerce(path: FieldPath, property: string, value: unknown): unknown {
    const type = this.deps.fields.getField(this.hostId, path)?.type;
    if (property === "enum" && Array.isArray(value) && (type === "number" || type === "integer")) {
      return value.map((entry) => (typeof entry === "string" && entry.trim() !== "" && Number.isFinite(Number(entry)) ? Number(entry) : entry));
    }
    return cloneJsonCompatible(value);
  }

  private findEffect(id: string): EffectDraft | undefined {
    return [...this.branches.then, ...this.branches.else].find((effect) => effect.id === id);
  }

  private loadPropertyList(effect: EffectDraft): void {
    const branch = this.branches.then.includes(effect) ? this.branches.then : this.branches.else;
    const taken = new Map<string, unknown>();
    for (const other of branch) {
      if (other !== effect && sameFieldPath(other.path, effect.path)) taken.set(other.property, other.value);
    }
    this.propertyList.load(this.deps.fields.getField(this.hostId, effect.path), taken, effect.property, effect.value);
  }

  private notices(): RuleNoticeState[] {
    const { t, fields, reader, summarizer } = this.deps;
    const notices: RuleNoticeState[] = [];
    const rule = this.draftRule ?? this.original;
    if (rule instanceof RawRule) {
      notices.push({
        severity: rule.reason === "missingCondition" ? "warning" : "info",
        message: t(rule.reason === "missingCondition" ? "rules.notices.missingCondition" : "rules.notices.raw"),
      });
    }
    const paths = this.structured
      ? [...this.conditions.sourcePaths(), ...this.branches.then.map((e) => e.path), ...this.branches.else.map((e) => e.path)]
      : rule
        ? [...rule.sourcePaths(), ...rule.targetPaths()]
        : [];
    for (const path of uniquePaths(paths)) {
      if (path.length > 0 && !fields.getField(this.hostId, path)) {
        notices.push({ severity: "error", message: t("rules.notices.missingField", { field: path.join(".") }) });
      }
    }
    if (!this.structured) return notices;
    if (!this.draftRule) notices.push({ severity: "error", message: t("rules.notices.incomplete") });

    for (const effect of [...this.branches.then, ...this.branches.else]) {
      const field = fields.getField(this.hostId, effect.path);
      const property = field ? this.deps.properties.getProperty(field, effect.property) : undefined;
      if (property && isIneffective(effect.property, effect.value, property.baseValue)) {
        notices.push({
          severity: "warning",
          message: t("rules.notices.ineffective", { field: field!.label, property: t(property.labelKey) }),
        });
      }
    }

    const others = reader.listRules(this.hostId);
    others.forEach((other, index) => {
      if (other.id === this.ruleId || !isStructuredRule(other)) return;
      for (const branch of [other.then, other.else]) {
        for (const candidate of branch?.effects ?? []) {
          const conflict = [...this.branches.then, ...this.branches.else].find(
            (effect) => sameFieldPath(effect.path, candidate.path) && conflicts(effect, candidate),
          );
          if (conflict) {
            notices.push({
              severity: "warning",
              message: t("rules.notices.conflict", {
                field: summarizer.fieldLabel(this.hostId, conflict.path),
                rule: summarizer.title(other, index),
              }),
            });
            return;
          }
        }
      }
    });
    return notices;
  }

  private presentationOptions(): PresentationOptionState[] {
    const store = this.deps.presentation;
    const host = this.deps.reader.getHost(this.hostId);
    const rule = this.original;
    if (!store || !host || !rule || !this.persisted || rule.fragment("if") === undefined) return [];
    const targets = isStructuredRule(rule) ? (rule.then?.targetPaths() ?? []) : rule.targetPaths();
    return uniquePaths(targets).map((target) => {
      const current = store.current(host, target);
      const linked = current && isLinkedPresentationRule(host, rule, current) ? current.effect : undefined;
      return {
        fieldKey: fieldPathKey(target),
        label: this.deps.summarizer.fieldLabel(this.hostId, target),
        effect: linked === "SHOW" || linked === "ENABLE" ? linked : undefined,
        available: store.available(host, target),
      };
    });
  }

  private effectState(effect: EffectDraft): EffectRowState {
    const field = this.deps.fields.getField(this.hostId, effect.path);
    const property = field ? this.deps.properties.getProperty(field, effect.property) : undefined;
    const kind = this.deps.effectKinds.get(effect.property);
    return {
      id: effect.id,
      fieldKey: fieldPathKey(effect.path),
      property: effect.property,
      propertyLabel: this.deps.t(property?.labelKey ?? kind?.labelKey ?? effect.property),
      control: property?.control ?? kind?.control ?? "json",
      value: effect.value,
      baseValue: property?.baseValue,
      valid: !!kind && kind.accepts(effect.value) && effect.path.length > 0,
      node: field?.node,
    };
  }

  private publish(): void {
    const fields = this.deps.fields.listFields(this.hostId);
    let status: RuleSaveStatus = "empty";
    if (this.ruleId) {
      if (this.structured && !this.draftRule) status = "invalid";
      else status = this.dirty || !this.persisted ? "draft" : "saved";
    }
    const rule = this.original;
    const conditionalFields = rule
      ? fields
          .filter((field) => field.conditional && field.path.length === 1 && rule.targetPaths().some((path) => path[0] === field.path[0]))
          .map((field) => ({ value: field.path[0], label: field.label }))
      : [];
    this.setState({
      hostId: this.hostId,
      hostLabel: this.deps.reader.getHost(this.hostId)?.label ?? "",
      ruleId: this.ruleId,
      name: this.name,
      status,
      structured: this.structured,
      jsonMode: this.jsonMode,
      json: this.json,
      jsonError: this.jsonError,
      fields: fieldOptions(fields),
      then: this.branches.then.map((effect) => this.effectState(effect)),
      else: this.branches.else.map((effect) => this.effectState(effect)),
      hasElse: this.hasElse,
      editingEffect: this.editingEffect,
      notices: this.ruleId ? [...new Map(this.notices().map((notice) => [notice.message, notice])).values()] : [],
      presentation: this.presentationOptions(),
      pendingPresentation: this.pending,
      conditionalFields,
      readonly: this.readonlyMode,
    });
  }
}

function toDrafts(branch: RuleBranch | undefined): EffectDraft[] {
  return (branch?.effects ?? []).map((effect) => ({
    id: effectId(),
    path: [...effect.path],
    property: effect.kind,
    value: effect.value,
  }));
}

function uniquePaths(paths: readonly FieldPath[]): FieldPath[] {
  const seen = new Map<string, FieldPath>();
  for (const path of paths) seen.set(fieldPathKey(path), path);
  return [...seen.values()];
}

function isIneffective(property: string, value: unknown, base: unknown): boolean {
  if (property === "required") return base === true;
  if (typeof value === "number" && typeof base === "number") {
    if (LOWER.has(property)) return value <= base;
    if (UPPER.has(property)) return value >= base;
  }
  if (property === "enum" && Array.isArray(value) && Array.isArray(base)) {
    return base.every((entry) => value.some((candidate) => jsonEqual(candidate, entry)));
  }
  return false;
}

function conflicts(effect: EffectDraft, other: Effect): boolean {
  if (effect.property === "forbidden" || other.kind === "forbidden") return effect.property !== other.kind;
  if (effect.property !== other.kind || effect.property === "required") return false;
  if (LOWER.has(effect.property) || UPPER.has(effect.property)) return false;
  if (effect.property === "enum" && Array.isArray(effect.value) && Array.isArray(other.value)) {
    const values = other.value as unknown[];
    return !effect.value.some((entry) => values.some((candidate) => jsonEqual(entry, candidate)));
  }
  return !jsonEqual(effect.value, other.value);
}
