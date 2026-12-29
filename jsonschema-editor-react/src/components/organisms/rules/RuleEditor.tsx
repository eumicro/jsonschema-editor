import { useId } from "react";
import type { PresentationEffect, RuleEditorViewModel } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import { useViewModel } from "../../../hooks/useViewModel.js";
import { JseBadge } from "../../atoms/JseBadge.js";
import { JseButton } from "../../atoms/JseButton.js";
import { JseCheckbox } from "../../atoms/JseCheckbox.js";
import { JseInput } from "../../atoms/JseInput.js";
import { JseTextarea } from "../../atoms/JseTextarea.js";
import { RuleFieldSelect } from "../../molecules/rules/RuleFieldSelect.js";
import { RuleNotice } from "../../molecules/rules/RuleNotice.js";
import { BranchEditor } from "./BranchEditor.js";
import { ConditionBuilder } from "./ConditionBuilder.js";

export function RuleEditor({ viewModel }: { viewModel: RuleEditorViewModel }) {
  const { t } = useJseI18n();
  const state = useViewModel(viewModel);
  const nameId = useId();
  const elseId = useId();

  if (!state.ruleId || state.status === "empty") {
    return (
      <section className="jse-rule-panel jse-rule-editor" aria-label={t("rules.editor.title")}>
        <p className="jse-rule-hint">{t("rules.editor.empty")}</p>
      </section>
    );
  }

  const tone = state.status === "saved" ? "success" : state.status === "invalid" ? "warning" : "muted";
  return (
    <section className="jse-rule-panel jse-rule-editor" aria-label={t("rules.editor.title")}>
      <header className="jse-rule-editor__header">
        <div className="jse-rule-control">
          <label className="jse-rule-control__label" htmlFor={nameId}>
            {t("rules.editor.name")}
          </label>
          <JseInput id={nameId} modelValue={state.name} disabled={state.readonly} onModelValueChange={(value) => viewModel.setName(value)} />
        </div>
        <span className="jse-rule-hint">{t("rules.editor.host", { host: state.hostLabel })}</span>
        <JseBadge tone={tone}>{t(`rules.editor.status.${state.status}`)}</JseBadge>
      </header>

      {state.notices.map((notice) => (
        <RuleNotice key={notice.message} severity={notice.severity} message={notice.message} />
      ))}

      {state.structured ? (
        <div className="jse-rule-actions">
          <JseButton aria-pressed={state.jsonMode} onClick={() => viewModel.setJsonMode(!state.jsonMode)}>
            {state.jsonMode ? t("rules.editor.structured") : t("rules.editor.json")}
          </JseButton>
        </div>
      ) : null}

      {state.jsonMode ? (
        <div className="jse-rule-section">
          <JseTextarea
            aria-label={t("rules.editor.json")}
            rows={14}
            modelValue={state.json}
            readOnly={state.readonly}
            aria-invalid={state.jsonError ? true : undefined}
            onModelValueChange={(value) => viewModel.setJson(value)}
          />
          {state.jsonError ? <RuleNotice severity="error" message={state.jsonError} /> : null}
        </div>
      ) : (
        <>
          <fieldset className="jse-rule-section">
            <legend>{t("rules.editor.if")}</legend>
            <ConditionBuilder viewModel={viewModel.conditions} readonly={state.readonly} />
          </fieldset>
          <fieldset className="jse-rule-section">
            <legend>{t("rules.editor.then")}</legend>
            <BranchEditor viewModel={viewModel} branch="then" />
          </fieldset>
          <fieldset className="jse-rule-section">
            <legend>{t("rules.editor.else")}</legend>
            <div className="jse-rule-check">
              <JseCheckbox
                id={elseId}
                modelValue={state.hasElse}
                disabled={state.readonly}
                onModelValueChange={(value) => viewModel.setHasElse(value)}
              />
              <label htmlFor={elseId}>{t("rules.editor.enableElse")}</label>
            </div>
            {state.hasElse ? <BranchEditor viewModel={viewModel} branch="else" /> : null}
          </fieldset>
        </>
      )}

      {state.presentation.length > 0 ? (
        <fieldset className="jse-rule-section">
          <legend>{t("rules.editor.presentation")}</legend>
          {state.presentation.map((option) =>
            option.available ? (
              <RuleFieldSelect
                key={option.fieldKey}
                label={option.label}
                value={option.effect ?? ""}
                options={[
                  { value: "", label: t("rules.presentation.none") },
                  { value: "SHOW", label: t("rules.presentation.show") },
                  { value: "ENABLE", label: t("rules.presentation.enable") },
                ]}
                disabled={state.readonly}
                onChange={(value) => viewModel.setPresentation(option.fieldKey, (value || undefined) as PresentationEffect | undefined)}
              />
            ) : (
              <p key={option.fieldKey} className="jse-rule-hint">
                {option.label}: {t("rules.presentation.unavailable")}
              </p>
            ),
          )}
          {state.pendingPresentation ? (
            <div className="jse-rule-confirm">
              <RuleNotice severity="warning" message={t("rules.presentation.replace")} />
              <div className="jse-rule-actions">
                <JseButton onClick={() => viewModel.confirmPresentation(true)}>{t("rules.presentation.confirm")}</JseButton>
                <JseButton onClick={() => viewModel.confirmPresentation(false)}>{t("rules.presentation.cancel")}</JseButton>
              </div>
            </div>
          ) : null}
        </fieldset>
      ) : null}

      {!state.readonly && state.conditionalFields.length > 0 ? (
        <div className="jse-rule-actions">
          {state.conditionalFields.map((field) => (
            <JseButton key={field.value} onClick={() => viewModel.promoteField(field.value)}>
              {t("rules.editor.promote", { field: field.label })}
            </JseButton>
          ))}
        </div>
      ) : null}

      {state.readonly ? null : (
        <div className="jse-rule-actions">
          <JseButton disabled={state.status === "saved"} onClick={() => viewModel.apply()}>
            {t("rules.editor.apply")}
          </JseButton>
          <JseButton disabled={state.status === "saved"} onClick={() => viewModel.discard()}>
            {t("rules.editor.discard")}
          </JseButton>
        </div>
      )}
    </section>
  );
}
