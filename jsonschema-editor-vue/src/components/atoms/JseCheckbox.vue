<script setup lang="ts">
import { useFieldControlId } from "../../composables/useFieldControlId";
import { useFieldRequired } from "../../composables/useFieldRequired";

const props = defineProps<{
  modelValue?: boolean;
  disabled?: boolean;
  id?: string;
}>();

defineEmits<{ "update:modelValue": [value: boolean] }>();

const controlId = useFieldControlId(props.id);
const required = useFieldRequired();
</script>

<template>
  <input
    :id="controlId"
    class="jse-checkbox"
    type="checkbox"
    :checked="modelValue"
    :disabled="disabled"
    :required="required"
    :aria-required="required || undefined"
    @change="$emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
  />
</template>
