<script setup lang="ts">
import { useFieldControlId } from "../../composables/useFieldControlId";
import { useFieldRequired } from "../../composables/useFieldRequired";

const props = defineProps<{
  modelValue?: string | number;
  disabled?: boolean;
  id?: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: string | number] }>();
const controlId = useFieldControlId(props.id);
const required = useFieldRequired();

function parseSelectValue(raw: string): string | number {
  if (raw !== "" && !Number.isNaN(Number(raw)) && /^\d+$/.test(raw)) {
    return Number(raw);
  }
  return raw;
}

function emitValue(event: Event) {
  const target = event.target as HTMLSelectElement;
  emit("update:modelValue", parseSelectValue(target.value));
}
</script>

<template>
  <select
    :id="controlId"
    class="jse-select"
    :value="modelValue ?? ''"
    :disabled="disabled"
    :required="required"
    :aria-required="required || undefined"
    @change="emitValue($event)"
  >
    <slot />
  </select>
</template>
