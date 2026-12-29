import type { RuleBranchName } from "@jsonschema-editor/json-schema";
import type { RuleEditorViewModel } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import { useViewModel } from "../../../hooks/useViewModel.js";
import { JseButton } from "../../atoms/JseButton.js";
import { AttributeControlResolver } from "../../molecules/attributes/AttributeControlResolver.js";
import { EffectRow } from "../../molecules/rules/EffectRow.js";
import { PropertyList } from "./PropertyList.js";

export interface BranchEditorProps {
  viewModel: RuleEditorViewModel;
  branch: RuleBranchName;
}

export function BranchEditor({ viewModel, branch }: BranchEditorProps) {
  const { t } = useJseI18n();
  const state = useViewModel(viewModel);
  const labels = {
    field: t("rules.effect.field"),
    property: t("rules.effect.property"),
    choose: t("rules.effect.choose"),
    remove: t("rules.effect.remove"),
  };
  return (
    <div className="jse-branch-editor">
      {state[branch].map((effect) => {
        const editing = state.editingEffect === effect.id;
        return (
          <EffectRow
            key={effect.id}
            fieldKey={effect.fieldKey}
            fields={state.fields}
            propertyLabel={effect.propertyLabel}
            labels={labels}
            editing={editing}
            readonly={state.readonly}
            picker={editing ? <PropertyList viewModel={viewModel.propertyList} /> : undefined}
            valueInput={
              effect.control !== "none" && effect.node ? (
                <AttributeControlResolver
                  key={effect.property}
                  node={effect.node}
                  attributeName={effect.property}
                  label={effect.propertyLabel}
                  control={effect.control}
                  mode="schema"
                  readonly={state.readonly}
                  modelValue={effect.value}
                  onModelValueChange={(value) => viewModel.setEffectValue(effect.id, value)}
                />
              ) : undefined
            }
            onFieldChange={(value) => viewModel.setEffectField(effect.id, value)}
            onChoose={() => viewModel.editEffect(effect.id)}
            onRemove={() => viewModel.removeEffect(effect.id)}
          />
        );
      })}
      {state.readonly ? null : (
        <JseButton onClick={() => viewModel.addEffect(branch)}>{t("rules.effect.add")}</JseButton>
      )}
    </div>
  );
}
