<script setup lang="ts">
import {
  formatRuleValue,
  type EffectiveFieldItemState,
  type RulePreviewViewModel,
  type RuleStatusItemState,
} from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../composables/useJseI18n";
import { useViewModel } from "../../../composables/useViewModel";
import JseButton from "../../atoms/JseButton.vue";
import RuleStatusItem from "../../molecules/rules/RuleStatusItem.vue";
import JsonSchemaForm from "../../templates/JsonSchemaForm.vue";

const props = defineProps<{ viewModel: RulePreviewViewModel }>();
const i18n = useJseI18n();
const { t, te } = i18n;
const state = useViewModel(props.viewModel);

const statusOf = (status: RuleStatusItemState) => (status.failed || status.hasErrors ? "error" : status.matched ? "on" : "off");
const statusLabel = (status: RuleStatusItemState) =>
  t(status.failed ? "rules.preview.failed" : status.matched ? "rules.preview.matched" : "rules.preview.unmatched");
const branchLabel = (status: RuleStatusItemState) =>
  t(
    status.failed
      ? "rules.preview.failed"
      : status.branch === "then"
        ? "rules.preview.then"
        : status.branch === "else"
          ? "rules.preview.else"
          : "rules.preview.none",
  );
const describe = (field: EffectiveFieldItemState) =>
  [
    field.required ? t("rules.preview.required") : "",
    field.forbidden ? t("rules.preview.forbidden") : "",
    field.hidden ? t("rules.preview.hidden") : "",
    ...field.properties.map((property) => {
      const key = `schemaAttributes.${property.name}`;
      return `${te(key) ? t(key) : property.name} = ${formatRuleValue(property.value, t)}`;
    }),
  ]
    .filter(Boolean)
    .join(" · ");
</script>

<template>
  <section class="jse-rule-panel jse-rule-preview" :aria-label="t('rules.preview.title')">
    <h3 class="jse-rule-panel__title">{{ t("rules.preview.title") }}</h3>
    <div class="jse-rule-actions">
      <JseButton @click="viewModel.reset()">{{ t("rules.preview.reset") }}</JseButton>
      <JseButton @click="viewModel.satisfySelected()">{{ t("rules.preview.satisfy") }}</JseButton>
    </div>
    <ul class="jse-rule-statuses" aria-live="polite">
      <RuleStatusItem
        v-for="status in state.statuses"
        :key="status.id"
        :title="status.title"
        :status="statusOf(status)"
        :status-label="statusLabel(status)"
        :branch-label="branchLabel(status)"
      />
    </ul>
    <p v-if="state.errorCount > 0" class="jse-rule-hint">{{ t("rules.preview.errors", { count: state.errorCount }) }}</p>
    <details v-if="state.fields.length > 0" class="jse-rule-effective">
      <summary>{{ t("rules.preview.effective") }}</summary>
      <ul>
        <li v-for="field in state.fields" :key="field.id"><strong>{{ field.label }}</strong>: {{ describe(field) }}</li>
      </ul>
    </details>
    <JsonSchemaForm
      v-if="state.document && state.uiSchema"
      :schema="state.document"
      :ui-schema="state.uiSchema"
      :model-value="state.data"
      :locale="i18n.locale"
      :fallback-locale="i18n.fallbackLocale"
      :messages="i18n.messages"
      :translate="i18n.translate"
      :highlighted-rule-fields="state.highlightedScopes"
      @update:model-value="viewModel.setData($event)"
    />
  </section>
</template>
