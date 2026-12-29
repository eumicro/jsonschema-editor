<script setup lang="ts">
import { computed } from "vue";
import type { SchemaDocument, SchemaNode } from "@jsonschema-editor/json-schema";
import { evaluateUiRule, type UiElement } from "@jsonschema-editor/ui-schema";
import { useUiFormTypeRegistry } from "../../../composables/useRegistries";
import ControlUiElement from "./ControlUiElement.vue";
import { useFormRules } from "../../../composables/useFormRules";

const props = defineProps<{
  element: UiElement;
  schema: SchemaNode;
  document?: SchemaDocument;
  readonly?: boolean;
  scopePrefix?: string;
}>();

const data = defineModel<Record<string, unknown>>({ required: true });
const typeRegistry = useUiFormTypeRegistry();

const rules = useFormRules();
const ruleState = computed(() => evaluateUiRule(props.element.rule, data.value, rules?.uiRuleValidator.value));

const resolvedComponent = computed(
  () => typeRegistry.resolve(props.element) ?? ControlUiElement,
);
</script>

<template>
  <component
    :is="resolvedComponent"
    v-if="ruleState.visible"
    v-model="data"
    :element="element"
    :schema="schema"
    :document="document"
    :readonly="readonly || !ruleState.enabled"
    :scope-prefix="scopePrefix"
  />
</template>
