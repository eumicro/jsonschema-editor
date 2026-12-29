import {
  KeywordPropertyCatalog,
  SchemaDocumentRuleStore,
  defaultRuleMapper,
  parseScope,
  sameFieldPath,
  type FieldPath,
  type RuleMapper,
  type RuleReference,
  type SchemaDocument,
} from "@jsonschema-editor/json-schema";
import { UiSchema } from "../bridge/form-definition.js";
import type { UiElement } from "../model/node.js";
import { AjvSchemaValidator, createFormRuleState } from "../validation/schema-validator.js";
import type { SchemaValidator } from "../validation/validator-contract.js";
import { RuleEditorViewModel } from "./rule-editor.js";
import { RuleListViewModel } from "./rule-list.js";
import { RulePreviewViewModel } from "./rule-preview.js";
import { RuleSummarizer, type RuleTranslate } from "./rule-summary.js";
import { UiSchemaPresentationStore } from "./ui-rule-link.js";

/** Services the rule views depend on. */
export interface RuleServices {
  readonly mapper: RuleMapper;
  readonly validator: SchemaValidator;
}

export function createRuleServices(overrides: Partial<RuleServices> = {}): RuleServices {
  return {
    mapper: overrides.mapper ?? defaultRuleMapper,
    validator: overrides.validator ?? new AjvSchemaValidator(),
  };
}

export interface RuleWorkbenchOptions {
  readonly document: SchemaDocument;
  readonly uiSchema: UiSchema;
  readonly t: RuleTranslate;
  readonly services?: RuleServices;
  readonly readonly?: boolean;
  readonly onDocumentChange: (document: SchemaDocument) => void;
  readonly onUiSchemaChange: (uiSchema: UiSchema) => void;
}

/** Composes the rule view models for one workbench. */
export class RuleWorkbenchController {
  readonly store: SchemaDocumentRuleStore;
  readonly list: RuleListViewModel;
  readonly editor: RuleEditorViewModel;
  readonly preview: RulePreviewViewModel;
  private uiSchema: UiSchema;
  private readonly unsubscribe: (() => void)[] = [];

  constructor(options: RuleWorkbenchOptions) {
    const services = options.services ?? createRuleServices();
    this.uiSchema = options.uiSchema;
    this.store = new SchemaDocumentRuleStore(options.document, services.mapper);
    const summarizer = new RuleSummarizer(this.store, services.mapper.conditionKinds, services.mapper.effectKinds, options.t);
    const presentation = new UiSchemaPresentationStore(
      () => this.uiSchema.root,
      (root: UiElement) => {
        this.uiSchema = new UiSchema(root);
        options.onUiSchemaChange(this.uiSchema);
      },
    );
    this.editor = new RuleEditorViewModel({
      reader: this.store,
      writer: this.store,
      fields: this.store,
      properties: new KeywordPropertyCatalog(() => this.store.document, services.mapper.effectKinds),
      conditionKinds: services.mapper.conditionKinds,
      effectKinds: services.mapper.effectKinds,
      serializer: services.mapper.serializer,
      summarizer,
      t: options.t,
      presentation,
      promoteField: (hostId, name) => this.store.promoteConditionalField(hostId, name),
      onSaved: (ruleId) => this.list.select(ruleId, false),
    });
    this.preview = new RulePreviewViewModel({
      createRuleState: (document) => createFormRuleState(document),
      validator: services.validator,
      conditionKinds: services.mapper.conditionKinds,
      summarizer,
    });
    this.list = new RuleListViewModel(this.store, this.store, summarizer, (hostId, ruleId) => {
      if (ruleId) this.editor.open(hostId, ruleId);
      else this.editor.clear(hostId);
    });
    this.setReadonly(options.readonly ?? false);
    this.unsubscribe.push(
      this.store.subscribe((document) => {
        options.onDocumentChange(document);
        this.list.refresh(true);
      }),
      this.editor.subscribe(() => this.refreshPreview()),
    );
    this.refreshPreview();
  }

  setReadonly(readonly: boolean): void {
    this.list.setReadonly(readonly);
    this.editor.setReadonly(readonly);
  }

  update(document: SchemaDocument, uiSchema: UiSchema): void {
    const documentChanged = document !== this.store.document;
    const uiChanged = uiSchema !== this.uiSchema;
    if (!documentChanged && !uiChanged) return;
    this.uiSchema = uiSchema;
    if (documentChanged) {
      this.store.setDocument(document);
      this.list.refresh();
    }
    this.editor.sync();
    this.refreshPreview();
  }

  createRule(hostId: string = this.list.state.hostId, target?: FieldPath): void {
    if (!hostId) return;
    if (hostId !== this.list.state.hostId) this.list.focus(hostId);
    this.list.select(undefined, false);
    this.editor.create(hostId, target);
  }

  open(request: RuleWorkbenchRequest): void {
    if (request.create) this.createRule(request.hostId, request.target);
    else this.list.focus(request.hostId, request.ruleId);
  }

  dispose(): void {
    for (const unsubscribe of this.unsubscribe) unsubscribe();
  }

  private refreshPreview(): void {
    const hostId = this.editor.state.hostId || this.list.state.hostId;
    this.preview.load(this.store.document, this.store.getHost(hostId), this.uiSchema, this.editor.draft);
  }
}

export interface RuleWorkbenchRequest {
  readonly hostId: string;
  readonly ruleId?: string;
  readonly create?: boolean;
  readonly target?: FieldPath;
}

export interface RuleBadgeState {
  readonly count: number;
  readonly affected: boolean;
  readonly tooltip: string;
}

export interface RuleReferenceState {
  readonly hostId: string;
  readonly ruleId: string;
  readonly title: string;
  readonly summary: string;
  readonly role?: RuleReference["role"];
}

export interface RuleAttributesState {
  readonly hostId?: string;
  readonly target?: FieldPath;
  readonly rules: readonly RuleReferenceState[];
  readonly isHost: boolean;
}

/** Read-only view of rules for the schema tree, attribute panels and UI editor. */
export class RuleOverview {
  readonly store: SchemaDocumentRuleStore;
  private readonly summarizer: RuleSummarizer;
  private readonly badges = new Map<string, RuleBadgeState | null>();

  constructor(document: SchemaDocument, t: RuleTranslate, mapper: RuleMapper = defaultRuleMapper) {
    this.store = new SchemaDocumentRuleStore(document, mapper);
    this.summarizer = new RuleSummarizer(this.store, mapper.conditionKinds, mapper.effectKinds, t);
  }

  badge(path: readonly string[]): RuleBadgeState | undefined {
    const key = JSON.stringify(path);
    const cached = this.badges.get(key);
    if (cached !== undefined) return cached ?? undefined;
    const host = this.store.hostForPath(path);
    const own = host && !host.field ? this.store.listRules(host.hostId) : [];
    const references = this.store.referencesForPath(path).filter((reference) => reference.role === "target");
    let badge: RuleBadgeState | null = null;
    if (own.length > 0 || references.length > 0) {
      const lines = [
        ...own.map((rule, index) => `${this.summarizer.title(rule, index)}: ${this.summarizer.summarize(host!.hostId, rule)}`),
        ...references.map((reference) => this.describe(reference).title),
      ];
      badge = { count: own.length, affected: references.length > 0, tooltip: lines.join("\n") };
    }
    this.badges.set(key, badge);
    return badge ?? undefined;
  }

  attributes(path: readonly string[]): RuleAttributesState {
    const host = this.store.hostForPath(path);
    const references = this.store.referencesForPath(path).map((reference) => this.describe(reference));
    if (!host) return { rules: references, isHost: false };
    if (host.field) return { hostId: host.hostId, target: host.field, rules: references, isHost: false };
    const own = this.store.listRules(host.hostId).map((rule, index) => ({
      hostId: host.hostId,
      ruleId: rule.id,
      title: this.summarizer.title(rule, index),
      summary: this.summarizer.summarize(host.hostId, rule),
    }));
    return { hostId: host.hostId, rules: [...own, ...references], isHost: true };
  }

  /** Rules that would lose a referenced field when the node at `path` is deleted. */
  affectedByRemoval(path: readonly string[]): RuleReferenceState[] {
    return this.store.referencesForPath(path).map((reference) => this.describe(reference));
  }

  forScope(scope: string): RuleReferenceState[] {
    const path = parseScope(scope);
    const result: RuleReferenceState[] = [];
    for (const host of this.store.listHosts()) {
      if (host.ruleCount === 0 || host.scope === undefined) continue;
      const prefix = parseScope(host.scope);
      if (path.length <= prefix.length || !prefix.every((segment, index) => path[index] === segment)) continue;
      const relative = path.slice(prefix.length);
      for (const rule of this.store.listRules(host.id)) {
        if (rule.targetPaths().some((target) => sameFieldPath(target, relative))) {
          result.push(this.describe({ hostId: host.id, rule, role: "target" }));
        }
      }
    }
    return result;
  }

  private describe(reference: RuleReference): RuleReferenceState {
    const index = this.store.listRules(reference.hostId).findIndex((rule) => rule.id === reference.rule.id);
    return {
      hostId: reference.hostId,
      ruleId: reference.rule.id,
      title: this.summarizer.title(reference.rule, index),
      summary: this.summarizer.summarize(reference.hostId, reference.rule),
      role: reference.role,
    };
  }
}
