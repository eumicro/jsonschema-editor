<script setup lang="ts">
import { toRef } from "vue";
import type { SchemaDocument, SchemaNode } from "@jsonschema-editor/json-schema";
import {
  useFormFieldLabel,
  useScopedField,
  JseSwitch,
  JseSchemaFormField,
} from "@jsonschema-editor/vue";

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
const { displayLabel, description } = useFormFieldLabel(
  rootSchema,
  props.scope,
  labelRef,
  fieldSchema,
  i18nKeyRef,
);
</script>

<template>
  <JseSchemaFormField boolean :label="displayLabel" :description="description" :scope="scope">
    <JseSwitch
      :model-value="value === true"
      :disabled="readonly"
      :aria-label="displayLabel"
      @update:model-value="value = $event"
    />
  </JseSchemaFormField>
</template>
