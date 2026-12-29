import { useMemo } from "react";
import type { UiRule } from "@jsonschema-editor/ui-schema";
import type { RuleReferenceState } from "@jsonschema-editor/ui-schema/rules";
import { useEditorContext } from "../../../context/EditorContext.js";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import { JseButton } from "../../atoms/JseButton.js";
import { RuleSummaryItem } from "../../molecules/rules/RuleSummaryItem.js";

export interface RuleAttributesGroupProps {
  path?: readonly string[];
  scope?: string;
  uiRule?: UiRule;
}

export function RuleAttributesGroup({ path, scope, uiRule }: RuleAttributesGroupProps) {
  const { t } = useJseI18n();
  const { ruleOverview, openRules, readonly } = useEditorContext();
  const attributes = useMemo(() => (ruleOverview && path ? ruleOverview.attributes(path) : undefined), [path, ruleOverview]);
  const rules: readonly RuleReferenceState[] = useMemo(
    () => attributes?.rules ?? (ruleOverview && scope ? ruleOverview.forScope(scope) : []),
    [attributes, ruleOverview, scope],
  );

  if (!ruleOverview || !openRules) return null;
  if (path && !attributes?.hostId && rules.length === 0) return null;
  if (scope && rules.length === 0 && !uiRule) return null;

  return (
    <fieldset className="jse-attributes-group jse-rule-attributes">
      <legend>{t("rules.attributes.group")}</legend>
      {uiRule ? (
        <p className="jse-rule-hint">{t("rules.attributes.uiRule", { effect: uiRule.effect, scope: uiRule.conditionScope })}</p>
      ) : null}
      {rules.length === 0 ? (
        uiRule ? null : <p className="jse-rule-hint">{t("rules.attributes.empty")}</p>
      ) : (
        <ul className="jse-rule-items">
          {rules.map((rule) => (
            <RuleSummaryItem
              key={`${rule.hostId}-${rule.ruleId}`}
              title={rule.title}
              summary={rule.summary}
              badge={rule.role ? t(`rules.attributes.${rule.role}`) : undefined}
              label={t("rules.attributes.open", { rule: rule.title })}
              onSelect={() => openRules({ hostId: rule.hostId, ruleId: rule.ruleId })}
            />
          ))}
        </ul>
      )}
      {attributes?.hostId && !readonly ? (
        <JseButton onClick={() => openRules({ hostId: attributes.hostId!, create: true, target: attributes.target })}>
          {t("rules.list.add")}
        </JseButton>
      ) : null}
    </fieldset>
  );
}
