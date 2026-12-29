import {
  ConditionGroup,
  FieldCondition,
  RawRule,
  isStructuredRule,
  type Condition,
  type ConditionKindCatalog,
  type Effect,
  type EffectKindCatalog,
  type FieldCatalog,
  type FieldPath,
  type Rule,
} from "@jsonschema-editor/json-schema";

export type RuleTranslate = (key: string, params?: Record<string, string | number>) => string;

export function formatRuleValue(value: unknown, t: RuleTranslate): string {
  if (value === true) return t("rules.values.yes");
  if (value === false) return t("rules.values.no");
  if (value === null) return "null";
  if (value === undefined) return "…";
  if (Array.isArray(value)) return value.map((entry) => formatRuleValue(entry, t)).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** Renders rules as readable sentences. */
export class RuleSummarizer {
  constructor(
    private readonly fields: FieldCatalog,
    private readonly conditions: ConditionKindCatalog,
    private readonly effects: EffectKindCatalog,
    private readonly t: RuleTranslate,
  ) {}

  fieldLabel(hostId: string, path: FieldPath): string {
    return this.fields.getField(hostId, path)?.label ?? path.join(".");
  }

  title(rule: Rule, index: number): string {
    return rule.name ?? this.t("rules.defaultName", { index: index + 1 });
  }

  summarize(hostId: string, rule: Rule): string {
    if (!isStructuredRule(rule)) {
      return rule instanceof RawRule && rule.reason === "missingCondition"
        ? this.t("rules.summary.inactive")
        : this.t("rules.summary.raw");
    }
    const condition = this.condition(hostId, rule.condition);
    const then = rule.then && !rule.then.isEmpty ? this.describeEffects(hostId, rule.then.effects) : this.t("rules.summary.nothing");
    let text = this.t("rules.summary.rule", { condition, then });
    if (rule.else && !rule.else.isEmpty) {
      text = `${text} ${this.t("rules.summary.otherwise", { effects: this.describeEffects(hostId, rule.else.effects) })}`;
    }
    return text;
  }

  private condition(hostId: string, condition: Condition): string {
    if (condition instanceof ConditionGroup) {
      const joiner = ` ${this.t(condition.operator === "all" ? "rules.summary.and" : "rules.summary.or")} `;
      const parts = condition.children.map((child) => {
        const text = this.condition(hostId, child);
        return child instanceof ConditionGroup ? `(${text})` : text;
      });
      return parts.join(joiner);
    }
    if (!(condition instanceof FieldCondition)) return condition.kind;
    const kind = this.conditions.get(condition.kind);
    const operator = kind ? this.t(kind.labelKey) : condition.kind;
    const field = this.fieldLabel(hostId, condition.path);
    return kind?.input === "none"
      ? this.t("rules.summary.presence", { field, operator })
      : this.t("rules.summary.condition", { field, operator, value: formatRuleValue(condition.value, this.t) });
  }

  private describeEffects(hostId: string, effects: readonly Effect[]): string {
    return effects
      .map((effect) => {
        const field = this.fieldLabel(hostId, effect.path);
        if (effect.kind === "required") return this.t("rules.summary.required", { field });
        if (effect.kind === "forbidden") return this.t("rules.summary.forbidden", { field });
        const kind = this.effects.get(effect.kind);
        return this.t("rules.summary.effect", {
          field,
          property: kind ? this.t(kind.labelKey) : effect.kind,
          value: formatRuleValue(effect.value, this.t),
        });
      })
      .join(` ${this.t("rules.summary.and")} `);
  }
}
