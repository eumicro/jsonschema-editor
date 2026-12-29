<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string;
    label?: string;
    tone?: "default" | "muted" | "success" | "warning";
  }>(),
  { tone: "default" },
);
</script>

<template>
  <span :class="`jse-badge jse-badge--${tone}`" :title="title" :aria-label="label" :role="label ? 'img' : undefined">
    <slot />
  </span>
</template>
