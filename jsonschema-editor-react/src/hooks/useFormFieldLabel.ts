import { useMemo } from "react";
import type { SchemaNode } from "@jsonschema-editor/json-schema";
import {
  deriveUiI18nPrefix,
  resolveUiI18nString,
  slugifySchemaTitle,
} from "@jsonschema-editor/ui-schema";
import { useJseI18n } from "../context/JseI18nContext.js";

export function useFormFieldLabel(
  rootSchema: SchemaNode,
  scope: string,
  label?: string,
  fieldSchema?: SchemaNode,
  i18nKey?: string,
) {
  const { t, te } = useJseI18n();
  const resolvedSchema = fieldSchema ?? rootSchema;

  const effectiveI18n =
    i18nKey ??
    deriveUiI18nPrefix(
      slugifySchemaTitle(rootSchema.title),
      { elementKind: "Control", scope },
      [],
    );

  const displayLabel = useMemo(() => {
    const fromI18n = resolveUiI18nString(
      { i18n: effectiveI18n, defaultMessage: label, suffix: "label" },
      (key) => (te(key) ? t(key) : undefined),
    );
    if (fromI18n) return fromI18n;
    if (resolvedSchema?.title) return resolvedSchema.title;
    const segment = scope.split("/").pop();
    if (segment) return segment;
    return t("form.fallbackLabel");
  }, [effectiveI18n, label, resolvedSchema?.title, scope, t, te]);

  const description = useMemo(() => {
    return resolveUiI18nString(
      {
        i18n: effectiveI18n,
        defaultMessage: resolvedSchema?.description,
        suffix: "description",
      },
      (key) => (te(key) ? t(key) : undefined),
    );
  }, [effectiveI18n, resolvedSchema?.description, t, te]);

  return { resolvedSchema, displayLabel, description };
}
