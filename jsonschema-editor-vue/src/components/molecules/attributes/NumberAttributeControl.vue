<script setup lang="ts">
import { ref, watch } from "vue";
import JseInput from "../../atoms/JseInput.vue";
import JseFormField from "../JseFormField.vue";
import { useJseI18n } from "../../../composables/useJseI18n";

defineProps<{
  label: string;
  readonly?: boolean;
}>();

const modelValue = defineModel<number | undefined>();
const { t } = useJseI18n();
const draft = ref(modelValue.value === undefined ? "" : String(modelValue.value));
const error = ref("");

watch(
  () => modelValue.value,
  (value) => {
    draft.value = value === undefined ? "" : String(value);
    error.value = "";
  },
);

function commit(raw: string | number) {
  const text = String(raw).trim();
  draft.value = text;
  if (text === "") {
    error.value = "";
    modelValue.value = undefined;
    return;
  }
  const parsed = Number(text);
  if (!Number.isFinite(parsed)) {
    error.value = t("validation.numberInvalid");
    return;
  }
  error.value = "";
  modelValue.value = parsed;
}
</script>

<template>
  <JseFormField :label="label">
    <JseInput
      :model-value="draft"
      type="number"
      :readonly="readonly"
      :aria-invalid="error ? true : undefined"
      @update:model-value="commit"
    />
    <p v-if="error" class="jse-attribute-control__error" role="alert">{{ error }}</p>
  </JseFormField>
</template>
