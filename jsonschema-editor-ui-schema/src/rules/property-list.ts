import type { EffectGroup, PropertyCatalog, RuleFieldInfo, RulePropertyInfo } from "@jsonschema-editor/json-schema";
import type { RuleTranslate } from "./rule-summary.js";
import { ViewModel } from "./view-model.js";

export interface PropertyListItemState {
  readonly id: string;
  readonly label: string;
  readonly group: EffectGroup;
  readonly control: string;
  readonly baseValue: unknown;
  readonly value: unknown;
  readonly taken: boolean;
  readonly selected: boolean;
}

export interface PropertyListState {
  readonly query: string;
  readonly groups: readonly { readonly group: EffectGroup; readonly items: readonly PropertyListItemState[] }[];
  readonly selected?: string;
  readonly value: unknown;
}

/** Selects the property an effect changes. */
export class PropertyListViewModel extends ViewModel<PropertyListState> {
  private properties: readonly RulePropertyInfo[] = [];
  private taken = new Map<string, unknown>();
  private query = "";
  private selected?: string;
  private value: unknown;

  constructor(
    private readonly catalog: PropertyCatalog,
    private readonly t: RuleTranslate,
    private readonly onSelect: (id: string, value: unknown) => void = () => undefined,
  ) {
    super();
    this.publish();
  }

  load(field: RuleFieldInfo | undefined, taken: ReadonlyMap<string, unknown>, selected?: string, value?: unknown): void {
    this.properties = field ? this.catalog.listProperties(field) : [];
    this.taken = new Map(taken);
    this.selected = selected;
    this.value = value;
    this.publish();
  }

  setQuery(query: string): void {
    this.query = query;
    this.publish();
  }

  select(id: string): void {
    const property = this.properties.find((entry) => entry.id === id);
    if (!property || (this.taken.has(id) && id !== this.selected)) return;
    this.selected = id;
    this.value = property.kind.defaultValue?.();
    if (property.baseValue !== undefined && property.kind.accepts(property.baseValue) && property.control !== "none") {
      this.value = property.baseValue;
    } else if (property.id === "const") {
      if (property.control === "number") this.value = 0;
      if (property.control === "boolean") this.value = true;
    }
    this.publish();
    this.onSelect(id, this.value);
  }

  setValue(value: unknown): void {
    if (!this.selected) return;
    this.value = value;
    this.publish();
    this.onSelect(this.selected, value);
  }

  private publish(): void {
    const query = this.query.trim().toLowerCase();
    const items = this.properties
      .map((property) => {
        const selected = property.id === this.selected;
        return {
          id: property.id,
          label: this.t(property.labelKey),
          group: property.group,
          control: property.control,
          baseValue: property.baseValue,
          value: selected ? this.value : this.taken.get(property.id),
          taken: !selected && this.taken.has(property.id),
          selected,
        };
      })
      .filter((item) => !query || item.label.toLowerCase().includes(query) || item.id.toLowerCase().includes(query));
    const groups = (["validation", "presentation"] as const)
      .map((group) => ({ group, items: items.filter((item) => item.group === group) }))
      .filter((entry) => entry.items.length > 0);
    this.setState({ query: this.query, groups, selected: this.selected, value: this.value });
  }
}
