<script setup lang="ts">
import { useFieldControlId } from "../../composables/useFieldControlId";
import { useFieldRequired } from "../../composables/useFieldRequired";

const props = defineProps<{
  modelValue?: string | number;
  type?: string;
  disabled?: boolean;
  readonly?: boolean;
  placeholder?: string;
  id?: string;
  lang?: string;
}>();

defineEmits<{ "update:modelValue": [value: string | number] }>();

const controlId = useFieldControlId(props.id);
const required = useFieldRequired();
</script>

<template>
  <input
    :id="controlId"
    class="jse-input"
    :value="modelValue"
    :type="type ?? 'text'"
    :disabled="disabled"
    :readonly="readonly"
    :placeholder="placeholder"
    :lang="lang"
    :required="required"
    :aria-required="required || undefined"
    @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
  />
</template>
