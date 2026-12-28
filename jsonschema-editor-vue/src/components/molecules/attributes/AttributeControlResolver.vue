<script setup lang="ts">
import { computed } from "vue";
import type { SchemaDocument, SchemaNode } from "@jsonschema-editor/json-schema";
import type { UiElement } from "@jsonschema-editor/ui-schema";
import {
  useSchemaAttributeControlRegistry,
  useUiAttributeControlRegistry,
} from "../../../composables/useRegistries";
import StringAttributeControl from "./StringAttributeControl.vue";
import DescriptionAttributeControl from "./DescriptionAttributeControl.vue";
import NumberAttributeControl from "./NumberAttributeControl.vue";
import BooleanAttributeControl from "./BooleanAttributeControl.vue";
import JsonAttributeControl from "./JsonAttributeControl.vue";
import EnumAttributeControl from "./EnumAttributeControl.vue";
import FormatAttributeControl from "./FormatAttributeControl.vue";

const props = defineProps<{
  node: SchemaNode | UiElement;
  attributeName: string;
  label: string;
  readonly?: boolean;
  mode: "schema" | "ui";
  document?: SchemaDocument;
  control?: string;
}>();

const controlsByKind = {
  string: StringAttributeControl,
  description: DescriptionAttributeControl,
  number: NumberAttributeControl,
  boolean: BooleanAttributeControl,
  json: JsonAttributeControl,
  enum: EnumAttributeControl,
  format: FormatAttributeControl,
} as const;

const modelValue = defineModel<unknown>();
const schemaRegistry = useSchemaAttributeControlRegistry();
const uiRegistry = useUiAttributeControlRegistry();

const resolvedComponent = computed(() => {
  const context = {
    node: props.node,
    attributeName: props.attributeName,
    label: props.label,
    value: modelValue.value,
    readonly: props.readonly,
  };

  if (props.mode === "schema") {
    const named = schemaRegistry.resolveByAttributeName(props.attributeName);
    if (named) return named;
    if (props.control && props.control in controlsByKind) {
      return controlsByKind[props.control as keyof typeof controlsByKind];
    }
    return schemaRegistry.resolve(context as never) ?? StringAttributeControl;
  }

  return uiRegistry.resolve(context as never) ?? StringAttributeControl;
});
</script>

<template>
  <component
    :is="resolvedComponent"
    v-model="modelValue"
    :label="label"
    :readonly="readonly"
    :document="document"
  />
</template>
