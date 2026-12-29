<script setup lang="ts">
import JseBadge from "../../atoms/JseBadge.vue";

defineProps<{
  title: string;
  summary: string;
  badge?: string;
  selected?: boolean;
  label?: string;
}>();
defineEmits<{ select: [] }>();
</script>

<template>
  <li class="jse-rule-item" :class="{ 'jse-rule-item--selected': selected }">
    <button type="button" class="jse-rule-item__select" :aria-pressed="selected" :aria-label="label" @click="$emit('select')">
      <span class="jse-rule-item__title">
        {{ title }} <JseBadge v-if="badge" tone="muted">{{ badge }}</JseBadge>
      </span>
      <span class="jse-rule-item__summary">{{ summary }}</span>
    </button>
    <div v-if="$slots.actions" class="jse-rule-item__actions"><slot name="actions" /></div>
  </li>
</template>
