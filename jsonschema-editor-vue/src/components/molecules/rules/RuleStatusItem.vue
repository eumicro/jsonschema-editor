<script setup lang="ts">
import JseStatusDot from "../../atoms/JseStatusDot.vue";

defineProps<{
  title: string;
  status: "on" | "off" | "error";
  statusLabel: string;
  branchLabel: string;
}>();
</script>

<template>
  <li class="jse-rule-status">
    <JseStatusDot :status="status" :label="statusLabel" />
    <span class="jse-rule-status__title">{{ title }}</span>
    <span class="jse-rule-status__branch">{{ branchLabel }}</span>
  </li>
</template>
