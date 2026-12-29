import { formatRuleValue, type PropertyListViewModel } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import { useViewModel } from "../../../hooks/useViewModel.js";
import { JseInput } from "../../atoms/JseInput.js";
import { PropertyListItem } from "../../molecules/rules/PropertyListItem.js";

export function PropertyList({ viewModel }: { viewModel: PropertyListViewModel }) {
  const { t } = useJseI18n();
  const state = useViewModel(viewModel);
  const show = (value: unknown) => (value === undefined || value === "" ? "–" : formatRuleValue(value, t));
  return (
    <div className="jse-property-list">
      <JseInput
        type="search"
        aria-label={t("rules.properties.search")}
        placeholder={t("rules.properties.search")}
        modelValue={state.query}
        onModelValueChange={(value) => viewModel.setQuery(value)}
      />
      {state.groups.map((group) => (
        <div key={group.group}>
          <h5 className="jse-property-list__group">{t(`rules.properties.${group.group}`)}</h5>
          <ul className="jse-property-list__items">
            {group.items.map((item) => (
              <PropertyListItem
                key={item.id}
                label={item.label}
                baseLabel={t("rules.properties.base")}
                baseValue={show(item.baseValue)}
                valueLabel={t("rules.properties.conditional")}
                value={show(item.value)}
                takenLabel={item.taken ? t("rules.properties.taken") : undefined}
                selected={item.selected}
                disabled={item.taken}
                onSelect={() => viewModel.select(item.id)}
              />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
