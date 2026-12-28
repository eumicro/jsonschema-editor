<script setup lang="ts">
import { ref, watch } from "vue";
import JseTextarea from "../../atoms/JseTextarea.vue";
import JseFormField from "../JseFormField.vue";
import { useJseI18n } from "../../../composables/useJseI18n";

defineProps<{
  label: string;
  readonly?: boolean;
}>();

const modelValue = defineModel<unknown>();
const { t } = useJseI18n();

function stringify(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === undefined) return "";
  return JSON.stringify(value, null, 2);
}

const draft = ref(stringify(modelValue.value));
const error = ref("");

watch(
  () => modelValue.value,
  (value) => {
    draft.value = stringify(value);
    error.value = "";
  },
);

function commit(raw: string) {
  draft.value = raw;
  if (!raw.trim()) {
    error.value = "";
    modelValue.value = undefined;
    return;
  }
  try {
    modelValue.value = JSON.parse(raw);
    error.value = "";
  } catch {
    error.value = t("validation.jsonInvalid");
  }
}
</script>

<template>
  <JseFormField :label="label">
    <JseTextarea
      :model-value="draft"
      :readonly="readonly"
      :rows="3"
      :aria-invalid="error ? true : undefined"
      @update:model-value="commit"
    />
    <p v-if="error" class="jse-attribute-control__error" role="alert">{{ error }}</p>
  </JseFormField>
</template>
