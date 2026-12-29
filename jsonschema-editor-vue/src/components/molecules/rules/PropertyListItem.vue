<script setup lang="ts">
defineProps<{
  label: string;
  baseLabel: string;
  baseValue: string;
  valueLabel: string;
  value: string;
  takenLabel?: string;
  selected: boolean;
  disabled?: boolean;
}>();
defineEmits<{ select: [] }>();
</script>

<template>
  <li>
    <button
      type="button"
      class="jse-property-item"
      :class="{ 'jse-property-item--selected': selected }"
      :aria-pressed="selected"
      :disabled="disabled"
      @click="$emit('select')"
    >
      <span class="jse-property-item__label">{{ label }}</span>
      <span class="jse-property-item__meta">{{ baseLabel }}: {{ baseValue }}</span>
      <span class="jse-property-item__meta">{{ takenLabel ?? `${valueLabel}: ${value}` }}</span>
    </button>
  </li>
</template>
