<script setup lang="ts">
import { computed } from "vue";
import { cssColorToInputValue } from "../../../utils/color-input";

const props = defineProps<{
  modelValue?: string;
  label: string;
  readonly?: boolean;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const pickerValue = computed(() => cssColorToInputValue(props.modelValue ?? ""));

function onPickerInput(event: Event) {
  emit("update:modelValue", (event.target as HTMLInputElement).value);
}
</script>

<template>
  <div class="jse-color-field">
    <input
      class="jse-color-attribute__picker"
      type="color"
      :value="pickerValue"
      :disabled="readonly"
      :aria-label="label"
      @input="onPickerInput"
    />
  </div>
</template>
