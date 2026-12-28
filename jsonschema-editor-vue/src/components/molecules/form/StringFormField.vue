<script setup lang="ts">
import { computed, toRef } from "vue";
import type { SchemaDocument, SchemaNode } from "@jsonschema-editor/json-schema";
import { StringSchema, resolveFormatFormPresentation } from "@jsonschema-editor/json-schema";
import { formatIsoDateForLocale, formatIsoDateTimeForLocale } from "@jsonschema-editor/ui-schema";
import { useFormFieldLabel } from "../../../composables/useFormFieldLabel";
import { useJseI18n } from "../../../composables/useJseI18n";
import { useScopedField } from "../../../composables/useScopedField";
import JseInput from "../../atoms/JseInput.vue";
import ColorAttributeControl from "./ColorAttributeControl.vue";
import JseSchemaFormField from "./JseSchemaFormField.vue";

const FORMAT_FORM_CONTROLS = {
  color: ColorAttributeControl,
} as const;

const props = defineProps<{
  schema: SchemaNode;
  document?: SchemaDocument;
  scope: string;
  label?: string;
  i18nKey?: string;
  readonly?: boolean;
}>();

const rootSchema = toRef(props, "schema");
const documentRef = toRef(props, "document");
const labelRef = toRef(props, "label");
const i18nKeyRef = toRef(props, "i18nKey");
const rootData = defineModel<Record<string, unknown>>({ required: true });

const i18n = useJseI18n();
const { fieldSchema, value } = useScopedField(rootSchema, rootData, props.scope, documentRef);
const { resolvedSchema, displayLabel, description } = useFormFieldLabel(
  rootSchema,
  props.scope,
  labelRef,
  fieldSchema,
  i18nKeyRef,
);

const formPresentation = computed(() => {
  const node = resolvedSchema.value;
  const format = node instanceof StringSchema ? node.format : undefined;
  return resolveFormatFormPresentation(format);
});

const inputType = computed(() => formPresentation.value.inputType);

const formatFormControl = computed(() => {
  const control = formPresentation.value.formControl;
  if (!control || !(control in FORMAT_FORM_CONTROLS)) return null;
  return FORMAT_FORM_CONTROLS[control as keyof typeof FORMAT_FORM_CONTROLS];
});

const colorText = computed(() => (typeof value.value === "string" ? value.value : ""));

const localeDateLabel = computed(() => {
  const raw = typeof value.value === "string" ? value.value : "";
  if (!raw) return "";
  if (inputType.value === "date") return formatIsoDateForLocale(raw, i18n.locale);
  if (inputType.value === "datetime-local") return formatIsoDateTimeForLocale(raw, i18n.locale);
  return "";
});
</script>

<template>
  <JseSchemaFormField :label="displayLabel" :description="description" :scope="scope">
    <div
      v-if="inputType === 'date' || inputType === 'datetime-local'"
      class="jse-date-input"
      :class="{ 'jse-date-input--filled': !!localeDateLabel }"
    >
      <span v-if="localeDateLabel" class="jse-date-input__display" aria-hidden="true">{{
        localeDateLabel
      }}</span>
      <JseInput
        :model-value="value as string"
        class="jse-field__input"
        :type="inputType"
        :lang="i18n.locale"
        :disabled="readonly"
        @update:model-value="value = $event"
      />
    </div>
    <component
      :is="formatFormControl"
      v-else-if="formatFormControl"
      :model-value="colorText"
      :label="displayLabel"
      :readonly="readonly"
      @update:model-value="value = $event"
    />
    <JseInput
      v-else
      :model-value="value as string"
      class="jse-field__input"
      :type="inputType"
      :disabled="readonly"
      @update:model-value="value = $event"
    />
  </JseSchemaFormField>
</template>
