import { formatRuleValue, type RulePreviewViewModel } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import { useViewModel } from "../../../hooks/useViewModel.js";
import { JseButton } from "../../atoms/JseButton.js";
import { RuleStatusItem } from "../../molecules/rules/RuleStatusItem.js";
import { JsonSchemaForm } from "../../templates/JsonSchemaForm.js";

export function RulePreview({ viewModel }: { viewModel: RulePreviewViewModel }) {
  const { t, te, locale, fallbackLocale, messages, translate } = useJseI18n();
  const state = useViewModel(viewModel);
  return (
    <section className="jse-rule-panel jse-rule-preview" aria-label={t("rules.preview.title")}>
      <h3 className="jse-rule-panel__title">{t("rules.preview.title")}</h3>
      <div className="jse-rule-actions">
        <JseButton onClick={() => viewModel.reset()}>{t("rules.preview.reset")}</JseButton>
        <JseButton onClick={() => viewModel.satisfySelected()}>{t("rules.preview.satisfy")}</JseButton>
      </div>
      <ul className="jse-rule-statuses" aria-live="polite">
        {state.statuses.map((status) => (
          <RuleStatusItem
            key={status.id}
            title={status.title}
            status={status.failed || status.hasErrors ? "error" : status.matched ? "on" : "off"}
            statusLabel={t(status.failed ? "rules.preview.failed" : status.matched ? "rules.preview.matched" : "rules.preview.unmatched")}
            branchLabel={t(
              status.failed
                ? "rules.preview.failed"
                : status.branch === "then"
                  ? "rules.preview.then"
                  : status.branch === "else"
                    ? "rules.preview.else"
                    : "rules.preview.none",
            )}
          />
        ))}
      </ul>
      {state.errorCount > 0 ? <p className="jse-rule-hint">{t("rules.preview.errors", { count: state.errorCount })}</p> : null}
      {state.fields.length > 0 ? (
        <details className="jse-rule-effective">
          <summary>{t("rules.preview.effective")}</summary>
          <ul>
            {state.fields.map((field) => (
              <li key={field.id}>
                <strong>{field.label}</strong>:{" "}
                {[
                  field.required ? t("rules.preview.required") : "",
                  field.forbidden ? t("rules.preview.forbidden") : "",
                  field.hidden ? t("rules.preview.hidden") : "",
                  ...field.properties.map((property) => {
                    const key = `schemaAttributes.${property.name}`;
                    return `${te(key) ? t(key) : property.name} = ${formatRuleValue(property.value, t)}`;
                  }),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {state.document && state.uiSchema ? (
        <JsonSchemaForm
          schema={state.document}
          uiSchema={state.uiSchema}
          data={state.data}
          onDataChange={(data) => viewModel.setData(data)}
          locale={locale}
          fallbackLocale={fallbackLocale}
          messages={messages}
          translate={translate}
          highlightedRuleFields={state.highlightedScopes}
        />
      ) : null}
    </section>
  );
}
