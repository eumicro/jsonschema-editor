<script setup lang="ts">
import { provide, useId } from "vue";
import JseLabel from "../atoms/JseLabel.vue";
import { jseFieldControlIdKey } from "../../composables/useFieldControlId";

defineProps<{
  label?: string;
  boolean?: boolean;
}>();

const fieldId = useId();
provide(jseFieldControlIdKey, fieldId);
</script>

<template>
  <div
    class="jse-attribute-control"
    :class="{ 'jse-attribute-control--boolean': boolean }"
  >
    <template v-if="boolean">
      <slot />
      <slot name="label">
        <JseLabel v-if="label" :for-id="fieldId">{{ label }}</JseLabel>
      </slot>
    </template>
    <template v-else>
      <slot name="label">
        <JseLabel v-if="label" :for-id="fieldId">{{ label }}</JseLabel>
      </slot>
      <slot />
    </template>
  </div>
</template>
