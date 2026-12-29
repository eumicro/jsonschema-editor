import {
  ConditionGroup,
  FieldCondition,
  ObjectSchema,
  SchemaDocument,
  cloneJsonCompatible,
  createDefaultForSchema,
  isRecord,
  isStructuredRule,
  parseScope,
  setValueAtPath,
  tryGetNodeAtPath,
  type Condition,
  type ConditionKindCatalog,
  type FieldPath,
  type Rule,
  type RuleBranchName,
  type RuleHostInfo,
} from "@jsonschema-editor/json-schema";
import { UiSchema } from "../bridge/form-definition.js";
import { filterConditionalErrors } from "../validation/schema-validator.js";
import type { SchemaValidationError, SchemaValidator } from "../validation/validator-contract.js";
import type { FormRuleStateViewModel } from "./form-rule-state.js";
import type { RuleSummarizer } from "./rule-summary.js";
import { ViewModel } from "./view-model.js";

export interface RuleStatusItemState {
  readonly id: string;
  readonly ruleId: string;
  readonly title: string;
  readonly matched: boolean;
  readonly branch?: RuleBranchName;
  readonly failed: boolean;
  readonly hasErrors: boolean;
}

export interface EffectiveFieldItemState {
  readonly id: string;
  readonly label: string;
  readonly required: boolean;
  readonly forbidden: boolean;
  readonly hidden: boolean;
  readonly properties: readonly { readonly name: string; readonly value: unknown }[];
}

export interface RulePreviewState {
  readonly document?: SchemaDocument;
  readonly uiSchema?: UiSchema;
  readonly data: Record<string, unknown>;
  readonly statuses: readonly RuleStatusItemState[];
  readonly fields: readonly EffectiveFieldItemState[];
  readonly errorCount: number;
  readonly highlightedScopes: readonly string[];
}

export interface RulePreviewDependencies {
  readonly createRuleState: (document: SchemaDocument) => FormRuleStateViewModel;
  readonly validator: SchemaValidator;
  readonly conditionKinds: ConditionKindCatalog;
  readonly summarizer: RuleSummarizer;
}

/** Runs the form runtime against test data for the rule workbench. */
export class RulePreviewViewModel extends ViewModel<RulePreviewState> {
  private host?: RuleHostInfo;
  private document?: SchemaDocument;
  private uiSchema?: UiSchema;
  private ruleState?: FormRuleStateViewModel;
  private data: Record<string, unknown> = {};
  private selected?: Rule;
  private prefix: string[] = [];
  private schemaJson?: ReturnType<SchemaDocument["toJSON"]>;
  private sourceKey = "";

  constructor(private readonly deps: RulePreviewDependencies) {
    super();
    this.setState({ data: {}, statuses: [], fields: [], errorCount: 0, highlightedScopes: [] });
  }

  load(document: SchemaDocument, host: RuleHostInfo | undefined, uiSchema: UiSchema | undefined, draft?: Rule): void {
    const hostChanged = host?.id !== this.host?.id;
    this.host = host;
    this.selected = draft;
    if (!host) {
      this.document = undefined;
      this.ruleState = undefined;
      this.setState({ data: {}, statuses: [], fields: [], errorCount: 0, highlightedScopes: [] });
      return;
    }
    const next = withDraft(document, host, draft);
    if (host.scope !== undefined) {
      this.document = next;
      this.prefix = parseScope(host.scope);
      this.uiSchema = uiSchema ?? UiSchema.generateForSchema(next.root, "#", (ref) => next.resolveRef(ref));
    } else {
      const node = tryGetNodeAtPath(next, [...host.path]);
      const isolated = next.clone();
      if (node) isolated.root = node.clone();
      this.document = isolated;
      this.prefix = [];
      this.uiSchema = UiSchema.generateForSchema(isolated.root, "#", (ref) => isolated.resolveRef(ref));
    }
    this.schemaJson = this.document.toJSON();
    this.ruleState = this.deps.createRuleState(this.document);
    if (hostChanged || this.sourceKey === "") {
      this.data = this.initialData();
      this.sourceKey = host.id;
    }
    this.publish();
  }

  setData(data: Record<string, unknown>): void {
    this.data = data;
    this.publish();
  }

  reset(): void {
    this.setData(this.initialData());
  }

  /** Fills the test data so that the selected rule's condition holds. */
  satisfySelected(): void {
    const rule = this.selected;
    if (!rule || !isStructuredRule(rule)) return;
    let data = cloneJsonCompatible(this.data);
    const apply = (condition: Condition) => {
      if (condition instanceof ConditionGroup) {
        const children = condition.operator === "any" ? condition.children.slice(0, 1) : condition.children;
        children.forEach(apply);
        return;
      }
      if (!(condition instanceof FieldCondition)) return;
      const path = [...this.prefix, ...condition.path];
      if (condition.kind === "missing") {
        data = removeAt(data, path);
        return;
      }
      const kind = this.deps.conditionKinds.get(condition.kind);
      let value = kind?.sample?.(condition);
      if (value === undefined) value = this.sampleFor(condition.path);
      data = setValueAtPath(data, path, value);
    };
    apply(rule.condition);
    this.setData(data);
  }

  private sampleFor(path: FieldPath): unknown {
    let node = this.document?.resolveNode(this.document.root);
    for (const segment of [...this.prefix, ...path]) {
      if (!(node instanceof ObjectSchema) || !this.document) return "";
      const child = node.getProperty(segment) ?? node.conditionalProperties.get(segment);
      node = child ? this.document.resolveNode(child) : undefined;
    }
    if (!node) return "";
    if (node.enumValues?.length) return node.enumValues[0];
    const value = createDefaultForSchema(node);
    return value === "" ? "x" : value;
  }

  private initialData(): Record<string, unknown> {
    const example = this.document?.root.examples?.[0];
    return isRecord(example) ? (cloneJsonCompatible(example) as Record<string, unknown>) : {};
  }

  private errors(): SchemaValidationError[] {
    if (!this.schemaJson) return [];
    try {
      return filterConditionalErrors(this.deps.validator.validate(this.schemaJson, this.data).errors);
    } catch {
      return [];
    }
  }

  private publish(): void {
    if (!this.ruleState || !this.host) return;
    const state = this.ruleState.update(this.data);
    const errors = this.errors();
    const hostId = this.host.id;
    const hostRules = state.rules.filter(
      (status) => status.path.length === this.prefix.length && this.prefix.every((segment, index) => status.path[index] === segment),
    );
    const ids = [...new Set(hostRules.map((status) => status.rule.id))];
    const statuses = hostRules.map((status) => {
      const branchPath = status.branch ? `${status.schemaPath}/${status.branch}/` : undefined;
      const instancePath = status.path.length ? `/${status.path.join("/")}` : "";
      return {
        id: `${status.rule.id}:${status.path.join("/")}`,
        ruleId: status.rule.id,
        title: this.deps.summarizer.title(status.rule, ids.indexOf(status.rule.id)),
        matched: status.matched,
        branch: status.branch,
        failed: status.failed,
        hasErrors:
          branchPath !== undefined &&
          errors.some((error) => error.schemaPath.startsWith(branchPath) && error.instancePath.startsWith(instancePath)),
      };
    });
    const fields = [...state.fields.values()]
      .filter((field) => field.path.length > this.prefix.length && this.prefix.every((segment, index) => field.path[index] === segment))
      .map((field) => ({
        id: field.path.join("/"),
        label: this.deps.summarizer.fieldLabel(hostId, field.path.slice(this.prefix.length)),
        required: field.required,
        forbidden: field.forbidden,
        hidden: field.hidden,
        properties: Object.entries(field.keywords)
          .filter(([name]) => name !== "required")
          .map(([name, value]) => ({ name, value })),
      }));
    const highlightedScopes = [...state.fields.values()]
      .filter((field) => field.path.length > this.prefix.length && (!this.selected || field.ruleIds.includes(this.selected.id)))
      .map((field) => field.path.join("/"));
    this.setState({
      document: this.document,
      uiSchema: this.uiSchema,
      data: this.data,
      statuses,
      fields,
      errorCount: errors.length,
      highlightedScopes,
    });
  }
}

function withDraft(document: SchemaDocument, host: RuleHostInfo, draft: Rule | undefined): SchemaDocument {
  if (!draft) return document;
  const current = tryGetNodeAtPath(document, [...host.path]);
  if (!(current instanceof ObjectSchema)) return document;
  const stored = current.rules.get(draft.id);
  if (stored && JSON.stringify(stored.toJSON()) === JSON.stringify(draft.toJSON())) return document;
  const next = document.clone();
  const target = tryGetNodeAtPath(next, [...host.path]) as ObjectSchema;
  if (stored) target.rules.replace(draft);
  else target.rules.add(draft);
  return next;
}

function removeAt(data: Record<string, unknown>, path: readonly string[]): Record<string, unknown> {
  let current: unknown = data;
  for (const segment of path.slice(0, -1)) {
    current = isRecord(current) ? current[segment] : undefined;
  }
  if (isRecord(current)) delete current[path[path.length - 1]];
  return data;
}
