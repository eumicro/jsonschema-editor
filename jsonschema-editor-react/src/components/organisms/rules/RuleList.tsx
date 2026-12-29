import type { RuleListViewModel } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import { useViewModel } from "../../../hooks/useViewModel.js";
import { JseButton } from "../../atoms/JseButton.js";
import { JseIconButton } from "../../atoms/JseIconButton.js";
import { JseInput } from "../../atoms/JseInput.js";
import { RuleFieldSelect } from "../../molecules/rules/RuleFieldSelect.js";
import { RuleSummaryItem } from "../../molecules/rules/RuleSummaryItem.js";

export interface RuleListProps {
  viewModel: RuleListViewModel;
  onCreate: () => void;
}

export function RuleList({ viewModel, onCreate }: RuleListProps) {
  const { t } = useJseI18n();
  const state = useViewModel(viewModel);
  return (
    <section className="jse-rule-panel jse-rule-list" aria-label={t("rules.list.title")}>
      <h3 className="jse-rule-panel__title">{t("rules.list.title")}</h3>
      <RuleFieldSelect
        label={t("rules.list.host")}
        value={state.hostId}
        options={state.hosts.map((host) => ({
          value: host.id,
          label: host.ruleCount ? `${host.label} (${host.ruleCount})` : host.label,
        }))}
        onChange={(hostId) => viewModel.selectHost(hostId)}
      />
      <JseInput
        type="search"
        aria-label={t("rules.list.filter")}
        placeholder={t("rules.list.filter")}
        modelValue={state.filter}
        onModelValueChange={(value) => viewModel.setFilter(value)}
      />
      {state.readonly ? null : <JseButton onClick={onCreate}>{t("rules.list.add")}</JseButton>}
      {state.items.length === 0 ? (
        <p className="jse-rule-hint">{t("rules.list.empty")}</p>
      ) : (
        <ul className="jse-rule-items">
          {state.items.map((item) => (
            <RuleSummaryItem
              key={item.id}
              title={item.title}
              summary={item.summary}
              badge={item.structured ? undefined : t("rules.list.raw")}
              selected={item.selected}
              onSelect={() => viewModel.select(item.id)}
              actions={
                state.readonly ? undefined : (
                  <>
                    <JseIconButton
                      label={t("rules.list.moveUp", { rule: item.title })}
                      disabled={!item.canMoveUp}
                      onClick={() => viewModel.move(item.id, -1)}
                    >
                      ↑
                    </JseIconButton>
                    <JseIconButton
                      label={t("rules.list.moveDown", { rule: item.title })}
                      disabled={!item.canMoveDown}
                      onClick={() => viewModel.move(item.id, 1)}
                    >
                      ↓
                    </JseIconButton>
                    <JseIconButton
                      label={t("rules.list.duplicate", { rule: item.title })}
                      onClick={() => viewModel.duplicate(item.id)}
                    >
                      ⧉
                    </JseIconButton>
                    <JseIconButton
                      label={t("rules.list.delete", { rule: item.title })}
                      variant="danger"
                      onClick={() => viewModel.remove(item.id)}
                    >
                      ×
                    </JseIconButton>
                  </>
                )
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
}
