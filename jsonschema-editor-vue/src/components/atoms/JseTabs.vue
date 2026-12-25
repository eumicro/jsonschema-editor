<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  modelValue: string;
  tabs: { id: string; label: string; description?: string }[];
  panelIdPrefix?: string;
}>();

const emit = defineEmits<{ "update:modelValue": [id: string] }>();

const prefix = computed(() => props.panelIdPrefix ?? "jse-tabpanel");

const activeDescription = computed(
  () => props.tabs.find((tab) => tab.id === props.modelValue)?.description,
);

function panelId(tabId: string) {
  return `${prefix.value}-${tabId}`;
}

function onTablistKeydown(event: KeyboardEvent) {
  const currentIndex = props.tabs.findIndex((tab) => tab.id === props.modelValue);
  if (currentIndex < 0) return;
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  event.preventDefault();
  const delta = event.key === "ArrowRight" ? 1 : -1;
  const next = props.tabs[(currentIndex + delta + props.tabs.length) % props.tabs.length];
  if (next) {
    emit("update:modelValue", next.id);
    (event.currentTarget as HTMLElement)
      .querySelector<HTMLButtonElement>(`#${CSS.escape(`${prefix.value}-tab-${next.id}`)}`)
      ?.focus();
  }
}
</script>

<template>
  <div class="jse-tabs-wrap">
    <div class="jse-tabs" role="tablist" @keydown="onTablistKeydown">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        role="tab"
        class="jse-tabs__tab"
        :class="{ 'jse-tabs__tab--active': modelValue === tab.id }"
        :aria-selected="modelValue === tab.id"
        :aria-controls="panelId(tab.id)"
        :id="`${prefix}-tab-${tab.id}`"
        :tabindex="modelValue === tab.id ? 0 : -1"
        @click="$emit('update:modelValue', tab.id)"
      >
        {{ tab.label }}
      </button>
    </div>
    <p v-if="activeDescription" class="jse-tabs__description">
      {{ activeDescription }}
    </p>
  </div>
</template>
