<script setup lang="ts">
import JseButton from "../../atoms/JseButton.vue";
import JseIconButton from "../../atoms/JseIconButton.vue";
import RuleFieldSelect from "./RuleFieldSelect.vue";

type Option = { value: string; label: string };

defineProps<{
  fieldKey: string;
  operator: string;
  fields: readonly Option[];
  operators: readonly Option[];
  labels: { field: string; operator: string; remove: string; optional: string; requirePresence: string };
  optional: boolean;
  readonly?: boolean;
}>();
defineEmits<{
  fieldChange: [value: string];
  operatorChange: [value: string];
  requirePresence: [];
  remove: [];
}>();
</script>

<template>
  <div class="jse-condition-row">
    <div class="jse-rule-row">
      <RuleFieldSelect :label="labels.field" :value="fieldKey" :options="fields" :disabled="readonly" @change="$emit('fieldChange', $event)" />
      <RuleFieldSelect
        :label="labels.operator"
        :value="operator"
        :options="operators"
        :disabled="readonly"
        @change="$emit('operatorChange', $event)"
      />
      <slot />
      <JseIconButton :label="labels.remove" variant="danger" :disabled="readonly" @click="$emit('remove')">×</JseIconButton>
    </div>
    <p v-if="optional" class="jse-rule-hint">
      {{ labels.optional }}
      <JseButton v-if="!readonly" @click="$emit('requirePresence')">{{ labels.requirePresence }}</JseButton>
    </p>
  </div>
</template>
