<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import { resolveFormatPreview } from "@jsonschema-editor/json-schema";
import JseInput from "../../atoms/JseInput.vue";
import JseFormField from "../JseFormField.vue";
import { useJseI18n } from "../../../composables/useJseI18n";

const props = defineProps<{
  label: string;
  readonly?: boolean;
}>();

const modelValue = defineModel<unknown>();
const { t } = useJseI18n();
const draft = ref("");
const error = ref("");
const errorId = useId();

const values = computed(() => (Array.isArray(modelValue.value) ? modelValue.value : []));

watch(
  () => modelValue.value,
  () => {
    error.value = "";
  },
);

function formatValue(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

function tagPreview(value: unknown) {
  return resolveFormatPreview(formatValue(value));
}

function commitDraft() {
  const next = draft.value.trim();
  if (!next) {
    draft.value = "";
    error.value = "";
    return;
  }
  if (values.value.some((value) => formatValue(value) === next)) {
    error.value = t("validation.enumDuplicate", { value: next });
    return;
  }
  modelValue.value = [...values.value, next];
  draft.value = "";
  error.value = "";
}

function removeAt(index: number) {
  if (props.readonly) return;
  const next = values.value.filter((_, current) => current !== index);
  modelValue.value = next.length ? next : undefined;
  error.value = "";
}

function onKeydown(event: KeyboardEvent) {
  if (props.readonly) return;
  if (event.key === "Enter" || event.key === ",") {
    event.preventDefault();
    commitDraft();
    return;
  }
  if (event.key === "Backspace" && !draft.value && values.value.length) {
    event.preventDefault();
    removeAt(values.value.length - 1);
  }
}
</script>

<template>
  <JseFormField :label="label">
    <div class="jse-enum-tags">
      <button
        v-for="(value, index) in values"
        :key="`${formatValue(value)}-${index}`"
        type="button"
        class="jse-enum-tag"
        :disabled="readonly"
        :aria-label="t('schemaAttributes.enumRemove', { value: formatValue(value) })"
        @click="removeAt(index)"
      >
        <span
          v-if="tagPreview(value)"
          class="jse-enum-tag__swatch"
          :style="{ background: tagPreview(value)?.color }"
          aria-hidden="true"
        />
        {{ formatValue(value) }}
      </button>
      <JseInput
        v-if="!readonly"
        :model-value="draft"
        :placeholder="t('schemaAttributes.enumPlaceholder')"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? errorId : undefined"
        @update:model-value="(value) => { draft = String(value); error = ''; }"
        @keydown="onKeydown"
        @blur="commitDraft"
      />
    </div>
    <p v-if="error" :id="errorId" class="jse-attribute-control__error" role="alert">{{ error }}</p>
  </JseFormField>
</template>
