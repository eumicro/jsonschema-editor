<script setup lang="ts">
import JseButton from "../../atoms/JseButton.vue";
import JseIconButton from "../../atoms/JseIconButton.vue";
import RuleFieldSelect from "./RuleFieldSelect.vue";

defineProps<{
  fieldKey: string;
  fields: readonly { value: string; label: string }[];
  propertyLabel: string;
  labels: { field: string; property: string; choose: string; remove: string };
  editing: boolean;
  readonly?: boolean;
}>();
defineEmits<{ fieldChange: [value: string]; choose: []; remove: [] }>();
</script>

<template>
  <div class="jse-effect-row">
    <div class="jse-rule-row">
      <RuleFieldSelect :label="labels.field" :value="fieldKey" :options="fields" :disabled="readonly" @change="$emit('fieldChange', $event)" />
      <div class="jse-rule-control">
        <span class="jse-rule-control__label">{{ labels.property }}</span>
        <JseButton :aria-expanded="editing" :aria-label="`${labels.choose}: ${propertyLabel}`" :disabled="readonly" @click="$emit('choose')">
          {{ propertyLabel }}
        </JseButton>
      </div>
      <JseIconButton :label="labels.remove" variant="danger" :disabled="readonly" @click="$emit('remove')">×</JseIconButton>
    </div>
    <slot name="picker" />
    <slot />
  </div>
</template>
