<script setup lang="ts">
import { computed, ref, toRaw, toRef, watch } from "vue";
import { registerDefaultControls } from "../../registry/register-defaults.js";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import type { UiSchema } from "@jsonschema-editor/ui-schema/bridge";
import type { JseI18nOptions, JseLocale } from "../../i18n/types";
import UiElementRenderer from "../molecules/ui/UiElementRenderer.vue";
import { resolveJseI18nOptions, setupJseI18n } from "../../composables/useJseI18n";
import {
  setupFormValidation,
  type FormValidationMode,
} from "../../composables/useFormValidation";
import { provideFormData } from "../../composables/useFormData";
import { useFormDataSync } from "../../composables/useFormDataSync";
import { provideFormRules } from "../../composables/useFormRules";
import { createFormRuleState } from "@jsonschema-editor/ui-schema/rules";
import { setupJseVueExtensions, type JseVueExtension } from "../../registry/vue-extension";

const props = withDefaults(
  defineProps<{
    schema: SchemaDocument;
    uiSchema: UiSchema;
    readonly?: boolean;
    locale?: JseLocale;
    fallbackLocale?: JseLocale;
    messages?: JseI18nOptions["messages"];
    translate?: JseI18nOptions["translate"];
    extensions?: JseVueExtension[];
    validation?: boolean;
    validationMode?: FormValidationMode;
    /** Removes values of fields that are forbidden or only defined in an inactive rule branch. */
    pruneInactiveRuleValues?: boolean;
    /** Field paths (`a/b`) highlighted by the rule preview. */
    highlightedRuleFields?: readonly string[];
  }>(),
  {
    validation: true,
    validationMode: "blur",
  },
);

const emit = defineEmits<{
  submit: [payload: { valid: boolean }];
  validated: [payload: { valid: boolean }];
}>();

setupJseI18n(() => resolveJseI18nOptions(props));
setupJseVueExtensions(props.extensions);
registerDefaultControls();

const data = defineModel<Record<string, unknown>>({ required: true });
provideFormData(data);
useFormDataSync(toRef(props, "schema"), data);
provideFormRules(toRef(props, "schema"), data, toRef(props, "highlightedRuleFields"));

const pruner = computed(() => (props.pruneInactiveRuleValues ? createFormRuleState(toRaw(props.schema)) : undefined));
watch(
  [pruner, data],
  () => {
    if (!pruner.value) return;
    const current = toRaw(data.value);
    const next = pruner.value.pruneInactiveValues(current);
    if (next !== current) data.value = next;
  },
  { immediate: true },
);

const validationEnabled = computed(() => props.validation !== false);
const validation = setupFormValidation({
  schema: toRef(props, "schema"),
  data,
  enabled: validationEnabled,
  mode: computed(() => props.validationMode),
});

const rootElement = computed(() => props.uiSchema.root);
const formSession = ref(0);

watch([() => props.schema, () => props.uiSchema], () => {
  formSession.value += 1;
});

function onSubmit() {
  if (!validationEnabled.value) {
    emit("submit", { valid: true });
    return;
  }

  validation.submitted.value = true;
  const valid = validation.validateAll();
  emit("validated", { valid });
  emit("submit", { valid });
}

defineExpose({
  validate: validation.validateAll,
  isValid: validation.isValid,
});
</script>

<template>
  <form class="jse-form" novalidate @submit.prevent="onSubmit">
    <UiElementRenderer
      :key="formSession"
      v-model="data"
      :element="rootElement"
      :schema="schema.root"
      :document="schema"
      :readonly="readonly"
    />
  </form>
</template>
