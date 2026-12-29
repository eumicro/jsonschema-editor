import type { ConditionEditorViewModel, ConditionGroupState } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import { useConditionInputRegistry } from "../../../context/RegistriesContext.js";
import { useViewModel } from "../../../hooks/useViewModel.js";
import { JseButton } from "../../atoms/JseButton.js";
import { ConditionRow } from "../../molecules/rules/ConditionRow.js";
import { ConditionValueInput } from "../../molecules/rules/ConditionValueInput.js";
import { RuleFieldSelect } from "../../molecules/rules/RuleFieldSelect.js";

export interface ConditionBuilderProps {
  viewModel: ConditionEditorViewModel;
  readonly?: boolean;
}

export function ConditionBuilder({ viewModel, readonly }: ConditionBuilderProps) {
  const { t } = useJseI18n();
  const registry = useConditionInputRegistry();
  const state = useViewModel(viewModel);
  const labels = {
    field: t("rules.condition.field"),
    operator: t("rules.condition.operator"),
    remove: t("rules.condition.remove"),
    optional: t("rules.condition.optional"),
    requirePresence: t("rules.condition.requirePresence"),
  };

  const renderGroup = (group: ConditionGroupState, nested: boolean) => (
    <div key={group.id} className={`jse-condition-group${nested ? " jse-condition-group--nested" : ""}`}>
      {group.children.length > 1 || nested ? (
        <RuleFieldSelect
          label={t("rules.condition.group")}
          value={group.operator}
          options={[
            { value: "all", label: t("rules.condition.all") },
            { value: "any", label: t("rules.condition.any") },
          ]}
          disabled={readonly}
          onChange={(value) => viewModel.setGroupOperator(group.id, value === "any" ? "any" : "all")}
        />
      ) : null}
      {group.children.map((child) => {
        if (child.type === "group") return renderGroup(child, true);
        const Input = registry.resolve(child.input) ?? ConditionValueInput;
        return (
          <ConditionRow
            key={child.id}
            fieldKey={child.fieldKey}
            operator={child.operator}
            fields={state.fields}
            operators={child.operators.map((option) => ({
              value: option.value,
              label: option.labelKey ? t(option.labelKey) : option.label,
            }))}
            labels={labels}
            optional={!child.requirePresence}
            readonly={readonly}
            valueInput={
              <Input
                condition={child}
                label={t("rules.condition.value")}
                readonly={readonly}
                onChange={(value) => viewModel.setValue(child.id, value)}
              />
            }
            onFieldChange={(value) => viewModel.setField(child.id, value)}
            onOperatorChange={(value) => viewModel.setOperator(child.id, value)}
            onRequirePresence={() => viewModel.setRequirePresence(child.id, true)}
            onRemove={() => viewModel.remove(child.id)}
          />
        );
      })}
      {readonly ? null : (
        <div className="jse-rule-actions">
          <JseButton onClick={() => viewModel.addCondition(group.id)}>{t("rules.condition.add")}</JseButton>
          <JseButton onClick={() => viewModel.addGroup(group.id)}>{t("rules.condition.addGroup")}</JseButton>
        </div>
      )}
    </div>
  );

  return renderGroup(state.root, false);
}
