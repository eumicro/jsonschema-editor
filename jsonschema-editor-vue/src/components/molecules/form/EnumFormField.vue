<script setup lang="ts">
import { computed, ref, toRef } from "vue";
import type { SchemaDocument, SchemaNode } from "@jsonschema-editor/json-schema";
import { resolveFormatPreview } from "@jsonschema-editor/json-schema";
import { useFieldControlId } from "../../../composables/useFieldControlId";
import { useFieldRequired } from "../../../composables/useFieldRequired";
import { useFormFieldLabel } from "../../../composables/useFormFieldLabel";
import { useScopedField } from "../../../composables/useScopedField";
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

const enumValues = computed(() => resolvedSchema.value?.enumValues ?? []);
const options = computed(() =>
  enumValues.value.map((option) => ({
    value: option,
    label: String(option),
    preview: resolveFormatPreview(String(option)),
  })),
);
const usePreviewList = computed(() => options.value.some((option) => option.preview));
const currentLabel = computed(() =>
  value.value == null || value.value === "" ? "" : String(value.value),
);
const currentPreview = computed(() => resolveFormatPreview(currentLabel.value));
const listOpen = ref(false);
const controlId = useFieldControlId();
const required = useFieldRequired();

function choose(option: unknown) {
  value.value = option;
  listOpen.value = false;
}
</script>

<template>
  <JseSchemaFormField :label="displayLabel" :description="description" :scope="scope">
    <div v-if="usePreviewList" class="jse-enum-select">
      <button
        :id="controlId"
        type="button"
        class="jse-select jse-field__input"
        role="combobox"
        :disabled="readonly"
        :aria-expanded="listOpen"
        :aria-required="required || undefined"
        :aria-label="currentLabel || undefined"
        aria-haspopup="listbox"
        @click="listOpen = !listOpen"
        @blur="listOpen = false"
      >
        <span
          v-if="currentPreview"
          class="jse-enum-select__swatch"
          :style="{ background: currentPreview.color }"
          aria-hidden="true"
        />
        <span v-else>{{ currentLabel }}</span>
      </button>
      <div v-if="listOpen && !readonly" class="jse-enum-select__list" role="listbox">
        <div
          v-for="option in options"
          :key="option.label"
          role="option"
          tabindex="-1"
          class="jse-enum-select__option"
          :aria-label="option.label"
          @mousedown.prevent="choose(option.value)"
        >
          <span
            v-if="option.preview"
            class="jse-enum-select__swatch"
            :style="{ background: option.preview.color }"
            aria-hidden="true"
          />
          <span v-else>{{ option.label }}</span>
        </div>
      </div>
    </div>
    <JseSelect
      v-else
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
  </JseSchemaFormField>
</template>
