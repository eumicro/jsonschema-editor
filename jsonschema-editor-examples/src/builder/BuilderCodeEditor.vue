<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  createBuilderCodeEditor,
  type BuilderCodeEditorHandle,
  type BuilderCodeEditorLanguage,
} from "./createBuilderCodeEditor";

const props = defineProps<{
  modelValue: string;
  language?: BuilderCodeEditorLanguage;
  ariaLabel?: string;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const host = ref<HTMLElement | null>(null);
let editor: BuilderCodeEditorHandle | null = null;

onMounted(() => {
  if (!host.value) return;
  editor = createBuilderCodeEditor(host.value, {
    value: props.modelValue,
    language: props.language ?? "json",
    ariaLabel: props.ariaLabel,
    onChange: (value) => emit("update:modelValue", value),
  });
});

watch(
  () => props.modelValue,
  (value) => {
    editor?.setValue(value);
  },
);

onBeforeUnmount(() => {
  editor?.destroy();
  editor = null;
});
</script>

<template>
  <div ref="host" class="jsb-code-editor"></div>
</template>
