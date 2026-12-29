<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import { formatConditionInput, parseConditionInput, type ConditionRowState } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../composables/useJseI18n";
import JseInput from "../../atoms/JseInput.vue";
import JseSelect from "../../atoms/JseSelect.vue";

const props = defineProps<{
  condition: ConditionRowState;
  label: string;
  readonly?: boolean;
}>();
const emit = defineEmits<{ change: [value: unknown] }>();
const { t } = useJseI18n();
const id = useId();
const formatted = computed(() => formatConditionInput(props.condition.value));
const text = ref(formatted.value);

watch([formatted, () => props.condition.input, () => props.condition.fieldType], () => {
  const current = formatConditionInput(parseConditionInput(text.value, props.condition.fieldType, props.condition.input));
  if (current !== formatted.value) text.value = formatted.value;
});

const numeric = computed(() => {
  const { input, fieldType } = props.condition;
  return input === "number" || input === "count" || (input === "value" && (fieldType === "number" || fieldType === "integer"));
});

const selectOptions = computed(() => {
  const { input, fieldType, choices } = props.condition;
  if (input !== "value") return undefined;
  if (choices?.length) {
    return choices.map((choice) => ({ value: formatConditionInput(choice), label: formatConditionInput(choice), raw: choice }));
  }
  if (fieldType === "boolean") {
    return [
      { value: "true", label: t("rules.values.yes"), raw: true as unknown },
      { value: "false", label: t("rules.values.no"), raw: false as unknown },
    ];
  }
  return undefined;
});

function onSelect(next: string | number) {
  const option = selectOptions.value?.find((entry) => entry.value === String(next));
  if (option) emit("change", option.raw);
}

function onInput(next: string | number) {
  text.value = String(next);
  emit("change", parseConditionInput(text.value, props.condition.fieldType, props.condition.input));
}
</script>

<template>
  <div v-if="condition.input !== 'none'" class="jse-rule-control">
    <label class="jse-rule-control__label" :for="id">{{ label }}</label>
    <JseSelect v-if="selectOptions" :id="id" :model-value="formatted" :disabled="readonly" @update:model-value="onSelect">
      <option v-if="!selectOptions.some((entry) => entry.value === formatted)" :value="formatted">{{ formatted }}</option>
      <option v-for="entry in selectOptions" :key="entry.value" :value="entry.value">{{ entry.label }}</option>
    </JseSelect>
    <JseInput
      v-else
      :id="id"
      :type="numeric ? 'number' : 'text'"
      :min="condition.input === 'count' ? 0 : undefined"
      :model-value="text"
      :disabled="readonly"
      :aria-invalid="condition.valid ? undefined : true"
      @update:model-value="onInput"
    />
  </div>
</template>
