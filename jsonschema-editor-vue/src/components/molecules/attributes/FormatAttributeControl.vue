<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { listFormatPlugins, resolveFormatPreview } from "@jsonschema-editor/json-schema";
import JseInput from "../../atoms/JseInput.vue";
import JseFormField from "../JseFormField.vue";
import { useJseI18n } from "../../../composables/useJseI18n";

defineProps<{
  label: string;
  readonly?: boolean;
}>();

const modelValue = defineModel<string>({ default: "" });
const listId = useId();
const open = ref(false);
const { t } = useJseI18n();
const formats = listFormatPlugins();

function optionLabel(format: { name: string; label?: string; labelKey?: string }): string {
  if (format.labelKey) return t(format.labelKey);
  return format.label ?? format.name;
}

const entries = computed(() => {
  const query = modelValue.value.trim().toLowerCase();
  const options = formats.map((format) => ({
    value: format.name,
    label: optionLabel(format),
    preview: resolveFormatPreview(format.name),
  }));
  const typed = modelValue.value.trim();
  const typedListed = options.some((entry) => entry.value === typed);
  const visible = options.filter((entry) => {
    if (!query) return true;
    return entry.value.toLowerCase().includes(query) || entry.label.toLowerCase().includes(query);
  });
  if (typed && !typedListed) {
    visible.unshift({
      value: typed,
      label: typed,
      preview: resolveFormatPreview(typed),
    });
  }
  return visible;
});

function choose(value: string) {
  modelValue.value = value;
  open.value = false;
}
</script>

<template>
  <JseFormField :label="label">
    <div class="jse-format-combobox">
      <JseInput
        v-model="modelValue"
        :readonly="readonly"
        role="combobox"
        aria-autocomplete="list"
        :aria-controls="listId"
        :aria-expanded="open"
        @focus="open = true"
        @blur="open = false"
      />
      <div v-if="open && !readonly" :id="listId" class="jse-format-combobox__list" role="listbox">
        <div
          v-for="entry in entries"
          :key="entry.value"
          role="option"
          tabindex="-1"
          class="jse-format-combobox__option"
          @mousedown.prevent="choose(entry.value)"
        >
          <span
            v-if="entry.preview"
            class="jse-format-combobox__swatch"
            :style="{ background: entry.preview.color }"
            aria-hidden="true"
          />
          <span>{{ entry.label }}</span>
        </div>
      </div>
    </div>
  </JseFormField>
</template>
