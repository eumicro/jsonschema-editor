import {
  ConditionGroup,
  FieldCondition,
  cloneJsonCompatible,
  fieldPathKey,
  parseFieldPathKey,
  type Condition,
  type ConditionGroupLayout,
  type ConditionGroupOperator,
  type ConditionInput,
  type ConditionKindCatalog,
  type FieldCatalog,
  type FieldPath,
  type RuleFieldInfo,
} from "@jsonschema-editor/json-schema";
import { ViewModel } from "./view-model.js";

export interface RuleOption {
  readonly value: string;
  readonly label: string;
  readonly labelKey?: string;
}

export interface ConditionRowState {
  readonly type: "condition";
  readonly id: string;
  readonly fieldKey: string;
  readonly operator: string;
  readonly value: unknown;
  readonly input: ConditionInput;
  readonly requirePresence: boolean;
  readonly operators: readonly RuleOption[];
  readonly choices?: readonly unknown[];
  readonly fieldType: string;
  readonly valid: boolean;
}

export interface ConditionGroupState {
  readonly type: "group";
  readonly id: string;
  readonly operator: ConditionGroupOperator;
  readonly children: readonly ConditionNodeState[];
}

export type ConditionNodeState = ConditionRowState | ConditionGroupState;

export interface ConditionEditorState {
  readonly root: ConditionGroupState;
  readonly fields: readonly RuleOption[];
  readonly valid: boolean;
}

interface RowDraft {
  type: "condition";
  id: string;
  path: string[];
  operator: string;
  value: unknown;
  requirePresence: boolean;
}

interface GroupDraft {
  type: "group";
  id: string;
  operator: ConditionGroupOperator;
  layout: ConditionGroupLayout;
  children: NodeDraft[];
}

type NodeDraft = RowDraft | GroupDraft;

let nextId = 0;
const newId = () => `c${++nextId}`;

export function fieldOptions(fields: readonly RuleFieldInfo[]): RuleOption[] {
  return fields.map((field) => ({ value: field.key, label: field.label }));
}

export function defaultValueFor(field: RuleFieldInfo | undefined, input: ConditionInput): unknown {
  switch (input) {
    case "none":
      return undefined;
    case "number":
    case "count":
      return 0;
    case "values":
      return field?.enumValues?.length ? [field.enumValues[0]] : [];
    case "text":
      return "";
    default:
      if (field?.enumValues?.length) return field.enumValues[0];
      if (field?.type === "boolean") return true;
      if (field?.type === "number" || field?.type === "integer") return 0;
      if (field?.type === "null") return null;
      return "";
  }
}

/** Edits the condition tree of a rule draft. */
export class ConditionEditorViewModel extends ViewModel<ConditionEditorState> {
  private root: GroupDraft = { type: "group", id: newId(), operator: "all", layout: "inline", children: [] };
  private hostId = "";

  constructor(
    private readonly fields: FieldCatalog,
    private readonly kinds: ConditionKindCatalog,
    private readonly onChange: () => void = () => undefined,
  ) {
    super();
    this.publish();
  }

  load(hostId: string, condition?: Condition): void {
    this.hostId = hostId;
    if (!condition) {
      this.root = { type: "group", id: newId(), operator: "all", layout: "inline", children: [this.createRow()] };
    } else if (condition instanceof ConditionGroup) {
      this.root = this.fromCondition(condition) as GroupDraft;
    } else {
      this.root = { type: "group", id: newId(), operator: "all", layout: "inline", children: [this.fromCondition(condition)] };
    }
    this.publish();
  }

  refresh(): void {
    this.publish();
  }

  addCondition(groupId: string = this.root.id): void {
    const group = this.find(groupId);
    if (group?.type !== "group") return;
    group.children.push(this.createRow());
    this.changed();
  }

  addGroup(groupId: string = this.root.id): void {
    const group = this.find(groupId);
    if (group?.type !== "group") return;
    group.children.push({ type: "group", id: newId(), operator: "any", layout: "composed", children: [this.createRow()] });
    this.changed();
  }

  remove(id: string): void {
    const parent = this.parentOf(id);
    if (!parent) return;
    if (parent === this.root && parent.children.length === 1) return;
    parent.children = parent.children.filter((child) => child.id !== id);
    if (parent.children.length === 0) {
      const grand = this.parentOf(parent.id);
      if (grand) grand.children = grand.children.filter((child) => child.id !== parent.id);
    }
    this.changed();
  }

  setGroupOperator(groupId: string, operator: ConditionGroupOperator): void {
    const group = this.find(groupId);
    if (group?.type !== "group") return;
    group.operator = operator;
    if (operator === "any") group.layout = "composed";
    this.changed();
  }

  setField(id: string, fieldKey: string): void {
    const row = this.row(id);
    if (!row) return;
    row.path = parseFieldPathKey(fieldKey);
    const field = this.fields.getField(this.hostId, row.path);
    const available = field ? this.kinds.forFieldType(field.type) : [];
    if (!available.some((kind) => kind.id === row.operator)) row.operator = available[0]?.id ?? row.operator;
    const kind = this.kinds.get(row.operator);
    row.value = defaultValueFor(field, kind?.input ?? "value");
    row.requirePresence = true;
    this.changed();
  }

  setOperator(id: string, operator: string): void {
    const row = this.row(id);
    const kind = this.kinds.get(operator);
    if (!row || !kind) return;
    const previous = this.kinds.get(row.operator);
    row.operator = operator;
    if (previous?.input !== kind.input) {
      row.value = defaultValueFor(this.fields.getField(this.hostId, row.path), kind.input);
    }
    this.changed();
  }

  setValue(id: string, value: unknown): void {
    const row = this.row(id);
    if (!row) return;
    row.value = cloneJsonCompatible(value);
    this.changed();
  }

  setRequirePresence(id: string, requirePresence: boolean): void {
    const row = this.row(id);
    if (!row) return;
    row.requirePresence = requirePresence;
    this.changed();
  }

  sourcePaths(): FieldPath[] {
    const result: FieldPath[] = [];
    const walk = (node: NodeDraft) => {
      if (node.type === "condition") result.push(node.path);
      else node.children.forEach(walk);
    };
    walk(this.root);
    return result;
  }

  /** Builds the domain condition, or `undefined` while the draft is incomplete. */
  build(): Condition | undefined {
    try {
      if (this.root.children.length === 1 && this.root.children[0].type === "condition" && this.root.layout === "inline") {
        return this.toCondition(this.root.children[0]);
      }
      return this.toCondition(this.root);
    } catch {
      return undefined;
    }
  }

  private toCondition(node: NodeDraft): Condition {
    if (node.type === "group") {
      return new ConditionGroup(node.operator, node.children.map((child) => this.toCondition(child)), node.layout);
    }
    const kind = this.kinds.get(node.operator);
    if (!kind) throw new Error(`Unknown condition kind ${node.operator}.`);
    return kind.create(node.path, node.value, node.requirePresence);
  }

  private fromCondition(condition: Condition): NodeDraft {
    if (condition instanceof ConditionGroup) {
      return {
        type: "group",
        id: newId(),
        operator: condition.operator,
        layout: condition.layout,
        children: condition.children.map((child) => this.fromCondition(child)),
      };
    }
    const field = condition as FieldCondition;
    return {
      type: "condition",
      id: newId(),
      path: [...field.path],
      operator: field.kind,
      value: field.value,
      requirePresence: field.requirePresence,
    };
  }

  private createRow(): RowDraft {
    const field = this.fields.listFields(this.hostId)[0];
    const kind = field ? this.kinds.forFieldType(field.type)[0] : undefined;
    return {
      type: "condition",
      id: newId(),
      path: field ? [...field.path] : [],
      operator: kind?.id ?? "",
      value: defaultValueFor(field, kind?.input ?? "value"),
      requirePresence: true,
    };
  }

  private find(id: string, node: NodeDraft = this.root): NodeDraft | undefined {
    if (node.id === id) return node;
    if (node.type === "group") {
      for (const child of node.children) {
        const found = this.find(id, child);
        if (found) return found;
      }
    }
    return undefined;
  }

  private parentOf(id: string, node: GroupDraft = this.root): GroupDraft | undefined {
    for (const child of node.children) {
      if (child.id === id) return node;
      if (child.type === "group") {
        const found = this.parentOf(id, child);
        if (found) return found;
      }
    }
    return undefined;
  }

  private row(id: string): RowDraft | undefined {
    const node = this.find(id);
    return node?.type === "condition" ? node : undefined;
  }

  private changed(): void {
    this.publish();
    this.onChange();
  }

  private publish(): void {
    const root = this.toState(this.root) as ConditionGroupState;
    this.setState({
      root,
      fields: fieldOptions(this.fields.listFields(this.hostId)),
      valid: this.root.children.length > 0 && this.build() !== undefined,
    });
  }

  private toState(node: NodeDraft): ConditionNodeState {
    if (node.type === "group") {
      return { type: "group", id: node.id, operator: node.operator, children: node.children.map((child) => this.toState(child)) };
    }
    const field = this.fields.getField(this.hostId, node.path);
    const kind = this.kinds.get(node.operator);
    const available = field ? [...this.kinds.forFieldType(field.type)] : [];
    if (kind && !available.includes(kind)) available.unshift(kind);
    let valid = true;
    try {
      this.toCondition(node);
    } catch {
      valid = false;
    }
    return {
      type: "condition",
      id: node.id,
      fieldKey: fieldPathKey(node.path),
      operator: node.operator,
      value: node.value,
      input: kind?.input ?? "value",
      requirePresence: node.requirePresence,
      operators: available.map((entry) => ({ value: entry.id, label: entry.id, labelKey: entry.labelKey })),
      choices: field?.enumValues,
      fieldType: field?.type ?? "untyped",
      valid,
    };
  }
}

/** Parses text entered for a condition value according to the field type. */
export function parseConditionInput(text: string, fieldType: string, input: ConditionInput): unknown {
  const scalar = (raw: string): unknown => {
    if (fieldType === "number" || fieldType === "integer") return raw.trim() === "" ? Number.NaN : Number(raw);
    if (fieldType === "boolean") return raw === "true";
    return raw;
  };
  if (input === "number" || input === "count") return text.trim() === "" ? Number.NaN : Number(text);
  if (input === "values") {
    return text
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map(scalar);
  }
  if (input === "text") return text;
  return scalar(text);
}

export function formatConditionInput(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (Array.isArray(value)) return value.map(formatConditionInput).join(", ");
  if (typeof value === "number" && Number.isNaN(value)) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
