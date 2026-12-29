<script setup lang="ts">
defineProps<{
  status: "on" | "off" | "error";
  label: string;
}>();
</script>

<template>
  <span :class="`jse-status-dot jse-status-dot--${status}`" role="img" :aria-label="label" :title="label" />
</template>
