import type { SchemaDocument } from "../document.js";
import { resolveSchemaKeywordStrategies } from "../editor/schema-attributes.js";
import type { SchemaKeywordStrategyRegistry } from "../editor/keyword-strategies/schema-keyword-registry.js";
import type { SchemaKeywordContext } from "../editor/keyword-strategies/schema-keyword-strategy.js";
import { globalEffectKindRegistry, type EffectGroup, type EffectKind, type EffectKindCatalog } from "./effect-kinds.js";
import type { RuleFieldInfo } from "./rule-store.js";

export interface RulePropertyInfo {
  readonly id: string;
  readonly labelKey: string;
  readonly group: EffectGroup;
  readonly control: string;
  readonly baseValue: unknown;
  readonly kind: EffectKind;
}

export interface PropertyCatalog {
  listProperties(field: RuleFieldInfo): readonly RulePropertyInfo[];
  getProperty(field: RuleFieldInfo, id: string): RulePropertyInfo | undefined;
}

/** Lists conditionally settable properties, using the schema keyword strategies where available. */
export class KeywordPropertyCatalog implements PropertyCatalog {
  constructor(
    private readonly document: () => SchemaDocument,
    private readonly kinds: EffectKindCatalog = globalEffectKindRegistry,
    private readonly strategies?: SchemaKeywordStrategyRegistry,
  ) {}

  listProperties(field: RuleFieldInfo): readonly RulePropertyInfo[] {
    const context: SchemaKeywordContext = field.conditional
      ? { node: field.node }
      : { node: field.node, document: this.document(), path: [...field.schemaPath] };
    const resolved = new Map(resolveSchemaKeywordStrategies(context, this.strategies).map((entry) => [entry.keyword, entry]));
    const result: RulePropertyInfo[] = [];
    for (const kind of this.kinds.forFieldType(field.type)) {
      const strategy = resolved.get(kind.id);
      let baseValue: unknown;
      if (kind.placement === "parent") baseValue = field.required;
      else if (kind.placement === "forbid") baseValue = false;
      else if (strategy) baseValue = strategy.strategy.read(context);
      else baseValue = field.node.getCustomAttribute(kind.id);
      result.push({
        id: kind.id,
        labelKey: strategy?.labelKey ?? kind.labelKey,
        group: strategy?.group === "presentation" ? "presentation" : kind.group,
        control: controlFor(kind, strategy?.control, field),
        baseValue,
        kind,
      });
    }
    return result;
  }

  getProperty(field: RuleFieldInfo, id: string): RulePropertyInfo | undefined {
    return this.listProperties(field).find((property) => property.id === id);
  }
}

function controlFor(kind: EffectKind, strategyControl: string | undefined, field: RuleFieldInfo): string {
  if (kind.control === "none") return "none";
  if (kind.id === "const") {
    if (field.type === "string") return "string";
    if (field.type === "number" || field.type === "integer") return "number";
    if (field.type === "boolean") return "boolean";
  }
  return strategyControl ?? kind.control;
}
