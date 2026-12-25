<script setup lang="ts">
import { computed, toRef } from "vue";
import type { SchemaDocument, SchemaNode } from "@jsonschema-editor/json-schema";
import { useFormFieldLabel } from "../../../composables/useFormFieldLabel";
import { useScopedField } from "../../../composables/useScopedField";
import JseCheckbox from "../../atoms/JseCheckbox.vue";
import JseInput from "../../atoms/JseInput.vue";
import JseSelect from "../../atoms/JseSelect.vue";
import JseSchemaFormField from "./JseSchemaFormField.vue";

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

const { fieldSchema, value } = useScopedField(rootSchema, rootData, props.scope, documentRef);
const { resolvedSchema, displayLabel, description } = useFormFieldLabel(
  rootSchema,
  props.scope,
  labelRef,
  fieldSchema,
  i18nKeyRef,
);

const inputType = computed(() => {
  switch (resolvedSchema.value?.kind) {
    case "integer":
    case "number":
      return "number";
    case "boolean":
      return "checkbox";
    default:
      return "text";
  }
});

const enumValues = computed(() => resolvedSchema.value?.enumValues ?? []);
const isCheckbox = computed(() => inputType.value === "checkbox");
</script>

<template>
  <JseSchemaFormField
    :boolean="isCheckbox"
    :label="displayLabel"
    :description="description"
    :scope="scope"
  >
    <JseSelect
      v-if="enumValues.length"
      :model-value="(value as string | number | undefined) ?? ''"
      class="jse-field__input"
      :disabled="readonly"
      @update:model-value="value = $event"
    >
      <option v-if="value == null || value === ''" value=""></option>
      <option v-for="option in enumValues" :key="String(option)" :value="option as string | number">
        {{ option }}
      </option>
    </JseSelect>

    <JseCheckbox
      v-else-if="isCheckbox"
      :model-value="value as boolean"
      class="jse-field__checkbox"
      :disabled="readonly"
      @update:model-value="value = $event"
    />

    <JseInput
      v-else
      :model-value="value as string | number"
      class="jse-field__input"
      :type="inputType"
      :disabled="readonly"
      @update:model-value="value = $event"
    />
  </JseSchemaFormField>
</template>
