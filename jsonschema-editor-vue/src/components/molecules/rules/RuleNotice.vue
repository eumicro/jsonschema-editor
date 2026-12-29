<script setup lang="ts">
defineProps<{
  severity: "error" | "warning" | "info";
  message: string;
}>();
</script>

<template>
  <p :class="`jse-rule-notice jse-rule-notice--${severity}`" :role="severity === 'error' ? 'alert' : 'status'">
    {{ message }}
  </p>
</template>
