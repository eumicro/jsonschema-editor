<script setup lang="ts">
import { computed, useId } from "vue";
import JseSelect from "../../atoms/JseSelect.vue";

const props = defineProps<{
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
}>();
defineEmits<{ change: [value: string] }>();
const id = useId();
const known = computed(() => props.options.some((option) => option.value === props.value));
</script>

<template>
  <div class="jse-rule-control">
    <label class="jse-rule-control__label" :for="id">{{ label }}</label>
    <JseSelect :id="id" :model-value="value" :disabled="disabled" @update:model-value="$emit('change', String($event))">
      <option v-if="!known" :value="value">{{ value }}</option>
      <option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </JseSelect>
  </div>
</template>
