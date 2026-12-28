<script setup lang="ts">
import { useFieldControlId } from "../../composables/useFieldControlId";
import { useFieldRequired } from "../../composables/useFieldRequired";

const props = defineProps<{
  modelValue?: string;
  rows?: number;
  disabled?: boolean;
  readonly?: boolean;
  placeholder?: string;
  id?: string;
}>();

defineEmits<{ "update:modelValue": [value: string] }>();

const controlId = useFieldControlId(props.id);
const required = useFieldRequired();
</script>

<template>
  <textarea
    :id="controlId"
    class="jse-textarea"
    :value="modelValue"
    :rows="rows ?? 3"
    :disabled="disabled"
    :readonly="readonly"
    :placeholder="placeholder"
    :required="required"
    :aria-required="required || undefined"
    spellcheck="false"
    @input="$emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
  />
</template>
