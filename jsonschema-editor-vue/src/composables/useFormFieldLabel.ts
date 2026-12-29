import { computed, type Ref } from "vue";
import type { SchemaNode } from "@jsonschema-editor/json-schema";
import {
  deriveUiI18nPrefix,
  resolveUiI18nString,
  slugifySchemaTitle,
} from "@jsonschema-editor/ui-schema";
import { useJseI18n } from "./useJseI18n";
import { readFormRules, useFormRules } from "./useFormRules";

export function useFormFieldLabel(
  rootSchema: Ref<SchemaNode>,
  scope: string,
  label: Ref<string | undefined> | undefined,
  fieldSchema: Ref<SchemaNode | undefined>,
  i18nKey?: Ref<string | undefined>,
) {
  const { t, te } = useJseI18n();
  const resolvedSchema = computed(() => fieldSchema.value ?? rootSchema.value);

  const effectiveI18n = computed(
    () =>
      i18nKey?.value ??
      deriveUiI18nPrefix(
        slugifySchemaTitle(rootSchema.value.title),
        { elementKind: "Control", scope },
        [],
      ),
  );

  const rules = useFormRules();
  const ruleKeywords = computed(() => readFormRules(rules)?.fieldState(scope)?.keywords);

  const displayLabel = computed(() => {
    if (typeof ruleKeywords.value?.title === "string") return ruleKeywords.value.title;
    const fromI18n = resolveUiI18nString(
      {
        i18n: effectiveI18n.value,
        defaultMessage: label?.value,
        suffix: "label",
      },
      (key) => (te(key) ? t(key) : undefined),
    );
    if (fromI18n) return fromI18n;
    if (resolvedSchema.value?.title) return resolvedSchema.value.title;
    const segment = scope.split("/").pop();
    if (segment) return segment;
    return t("form.fallbackLabel");
  });

  const description = computed(() => {
    if (typeof ruleKeywords.value?.description === "string") return ruleKeywords.value.description;
    const fromI18n = resolveUiI18nString(
      {
        i18n: effectiveI18n.value,
        defaultMessage: resolvedSchema.value?.description,
        suffix: "description",
      },
      (key) => (te(key) ? t(key) : undefined),
    );
    return fromI18n;
  });

  return { resolvedSchema, displayLabel, description };
}
