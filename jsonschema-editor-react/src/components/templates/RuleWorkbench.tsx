import { useEffect, useRef, useState } from "react";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import type { UiSchema } from "@jsonschema-editor/ui-schema/bridge";
import { RuleWorkbenchController, type RuleWorkbenchRequest } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../context/JseI18nContext.js";
import { useRuleServices } from "../../context/RegistriesContext.js";
import { useViewModel } from "../../hooks/useViewModel.js";
import { RuleEditor } from "../organisms/rules/RuleEditor.js";
import { RuleList } from "../organisms/rules/RuleList.js";
import { RulePreview } from "../organisms/rules/RulePreview.js";

export interface RuleWorkbenchProps {
  document: SchemaDocument;
  uiSchema: UiSchema;
  readonly?: boolean;
  request?: RuleWorkbenchRequest;
  onDocumentChange: (document: SchemaDocument) => void;
  onUiSchemaChange: (uiSchema: UiSchema) => void;
}

export function RuleWorkbench({ document, uiSchema, readonly = false, request, onDocumentChange, onUiSchemaChange }: RuleWorkbenchProps) {
  const { t } = useJseI18n();
  const services = useRuleServices();
  const latest = useRef({ t, onDocumentChange, onUiSchemaChange });
  latest.current = { t, onDocumentChange, onUiSchemaChange };

  const [controller] = useState(() => {
    const created = new RuleWorkbenchController({
      document,
      uiSchema,
      readonly,
      services,
      t: (key, params) => latest.current.t(key, params),
      onDocumentChange: (next) => latest.current.onDocumentChange(next),
      onUiSchemaChange: (next) => latest.current.onUiSchemaChange(next),
    });
    if (request) created.open(request);
    return created;
  });
  const handled = useRef(request);

  useEffect(() => {
    controller.update(document, uiSchema);
  }, [controller, document, uiSchema]);

  useEffect(() => {
    controller.setReadonly(readonly);
  }, [controller, readonly]);

  useEffect(() => {
    if (request && request !== handled.current) {
      handled.current = request;
      controller.open(request);
    }
  }, [controller, request]);

  const list = useViewModel(controller.list);
  if (list.hosts.length === 0) return <p className="jse-rule-hint">{t("rules.workbench.noHost")}</p>;

  return (
    <div className="jse-rule-workbench">
      <RuleList viewModel={controller.list} onCreate={() => controller.createRule()} />
      <RuleEditor viewModel={controller.editor} />
      <RulePreview viewModel={controller.preview} />
    </div>
  );
}
