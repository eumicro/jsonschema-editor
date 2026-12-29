<script setup lang="ts">
import { computed, provide, useId } from "vue";
import { isRequiredAtScope } from "@jsonschema-editor/json-schema";
import { useFieldValidation, useFormValidation } from "../../../composables/useFormValidation";
import { jseFieldControlIdKey } from "../../../composables/useFieldControlId";
import { jseFieldRequiredKey } from "../../../composables/useFieldRequired";
import { isRuleHighlighted, readFormRules, useFormRules } from "../../../composables/useFormRules";
import { useJseI18n } from "../../../composables/useJseI18n";

const props = defineProps<{
  label: string;
  description?: string;
  boolean?: boolean;
  scope?: string;
}>();

const { error, onBlur } = useFieldValidation(() => props.scope ?? "");
const validation = useFormValidation();
const fieldId = useId();
const rules = useFormRules();
const { t } = useJseI18n();
const required = computed(() => {
  if (!props.scope) return false;
  const reader = readFormRules(rules);
  if (reader?.active) return reader.isRequired(props.scope);
  if (!validation?.schema.value) return false;
  return isRequiredAtScope(validation.schema.value, props.scope);
});
const forbidden = computed(() => !!props.scope && !!readFormRules(rules)?.isForbidden(props.scope));
const highlighted = computed(() => isRuleHighlighted(rules, props.scope));
provide(jseFieldControlIdKey, fieldId);
provide(jseFieldRequiredKey, required);

function onFieldFocusOut(event: FocusEvent) {
  if (!props.scope) return;
  const current = event.currentTarget as HTMLElement;
  const next = event.relatedTarget as Node | null;
  if (!next || !current.contains(next)) {
    onBlur();
  }
}
</script>

<template>
  <div
    class="jse-field"
    :class="{ 'jse-field--invalid': !!error, 'jse-field--rule-highlight': highlighted }"
    @focusout="onFieldFocusOut"
  >
    <label class="jse-field__label" :for="boolean ? undefined : fieldId">
      <template v-if="boolean">
        <slot />
        {{ label }}
      </template>
      <template v-else>
        {{ label }}
      </template>
      <span v-if="required" class="jse-field__required" aria-hidden="true">*</span>
      <span v-if="description" class="jse-field__hint">{{ description }}</span>
    </label>
    <slot v-if="!boolean" />
    <p v-if="forbidden && !error" class="jse-field__hint">{{ t("form.rules.forbidden") }}</p>
    <p v-if="error" class="jse-field__error" role="alert">{{ error }}</p>
  </div>
</template>
