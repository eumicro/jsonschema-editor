<script setup lang="ts">
import { computed, useId } from "vue";
import type { PresentationEffect, RuleEditorViewModel } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../composables/useJseI18n";
import { useViewModel } from "../../../composables/useViewModel";
import JseBadge from "../../atoms/JseBadge.vue";
import JseButton from "../../atoms/JseButton.vue";
import JseCheckbox from "../../atoms/JseCheckbox.vue";
import JseInput from "../../atoms/JseInput.vue";
import JseTextarea from "../../atoms/JseTextarea.vue";
import RuleFieldSelect from "../../molecules/rules/RuleFieldSelect.vue";
import RuleNotice from "../../molecules/rules/RuleNotice.vue";
import BranchEditor from "./BranchEditor.vue";
import ConditionBuilder from "./ConditionBuilder.vue";

const props = defineProps<{ viewModel: RuleEditorViewModel }>();
const { t } = useJseI18n();
const state = useViewModel(props.viewModel);
const nameId = useId();
const elseId = useId();
const tone = computed(() => (state.value.status === "saved" ? "success" : state.value.status === "invalid" ? "warning" : "muted"));
const presentationOptions = computed(() => [
  { value: "", label: t("rules.presentation.none") },
  { value: "SHOW", label: t("rules.presentation.show") },
  { value: "ENABLE", label: t("rules.presentation.enable") },
]);
function setPresentation(fieldKey: string, value: string) {
  props.viewModel.setPresentation(fieldKey, (value || undefined) as PresentationEffect | undefined);
}
</script>

<template>
  <section class="jse-rule-panel jse-rule-editor" :aria-label="t('rules.editor.title')">
    <p v-if="!state.ruleId || state.status === 'empty'" class="jse-rule-hint">{{ t("rules.editor.empty") }}</p>
    <template v-else>
      <header class="jse-rule-editor__header">
        <div class="jse-rule-control">
          <label class="jse-rule-control__label" :for="nameId">{{ t("rules.editor.name") }}</label>
          <JseInput :id="nameId" :model-value="state.name" :disabled="state.readonly" @update:model-value="viewModel.setName(String($event))" />
        </div>
        <span class="jse-rule-hint">{{ t("rules.editor.host", { host: state.hostLabel }) }}</span>
        <JseBadge :tone="tone">{{ t(`rules.editor.status.${state.status}`) }}</JseBadge>
      </header>

      <RuleNotice v-for="notice in state.notices" :key="notice.message" :severity="notice.severity" :message="notice.message" />

      <div v-if="state.structured" class="jse-rule-actions">
        <JseButton :aria-pressed="state.jsonMode" @click="viewModel.setJsonMode(!state.jsonMode)">
          {{ state.jsonMode ? t("rules.editor.structured") : t("rules.editor.json") }}
        </JseButton>
      </div>

      <div v-if="state.jsonMode" class="jse-rule-section">
        <JseTextarea
          :aria-label="t('rules.editor.json')"
          :rows="14"
          :model-value="state.json"
          :readonly="state.readonly"
          :aria-invalid="state.jsonError ? true : undefined"
          @update:model-value="viewModel.setJson($event)"
        />
        <RuleNotice v-if="state.jsonError" severity="error" :message="state.jsonError" />
      </div>
      <template v-else>
        <fieldset class="jse-rule-section">
          <legend>{{ t("rules.editor.if") }}</legend>
          <ConditionBuilder :view-model="viewModel.conditions" :readonly="state.readonly" />
        </fieldset>
        <fieldset class="jse-rule-section">
          <legend>{{ t("rules.editor.then") }}</legend>
          <BranchEditor :view-model="viewModel" branch="then" />
        </fieldset>
        <fieldset class="jse-rule-section">
          <legend>{{ t("rules.editor.else") }}</legend>
          <div class="jse-rule-check">
            <JseCheckbox :id="elseId" :model-value="state.hasElse" :disabled="state.readonly" @update:model-value="viewModel.setHasElse($event)" />
            <label :for="elseId">{{ t("rules.editor.enableElse") }}</label>
          </div>
          <BranchEditor v-if="state.hasElse" :view-model="viewModel" branch="else" />
        </fieldset>
      </template>

      <fieldset v-if="state.presentation.length > 0" class="jse-rule-section">
        <legend>{{ t("rules.editor.presentation") }}</legend>
        <template v-for="option in state.presentation" :key="option.fieldKey">
          <RuleFieldSelect
            v-if="option.available"
            :label="option.label"
            :value="option.effect ?? ''"
            :options="presentationOptions"
            :disabled="state.readonly"
            @change="setPresentation(option.fieldKey, $event)"
          />
          <p v-else class="jse-rule-hint">{{ option.label }}: {{ t("rules.presentation.unavailable") }}</p>
        </template>
        <div v-if="state.pendingPresentation" class="jse-rule-confirm">
          <RuleNotice severity="warning" :message="t('rules.presentation.replace')" />
          <div class="jse-rule-actions">
            <JseButton @click="viewModel.confirmPresentation(true)">{{ t("rules.presentation.confirm") }}</JseButton>
            <JseButton @click="viewModel.confirmPresentation(false)">{{ t("rules.presentation.cancel") }}</JseButton>
          </div>
        </div>
      </fieldset>

      <div v-if="!state.readonly && state.conditionalFields.length > 0" class="jse-rule-actions">
        <JseButton v-for="field in state.conditionalFields" :key="field.value" @click="viewModel.promoteField(field.value)">
          {{ t("rules.editor.promote", { field: field.label }) }}
        </JseButton>
      </div>

      <div v-if="!state.readonly" class="jse-rule-actions">
        <JseButton :disabled="state.status === 'saved'" @click="viewModel.apply()">{{ t("rules.editor.apply") }}</JseButton>
        <JseButton :disabled="state.status === 'saved'" @click="viewModel.discard()">{{ t("rules.editor.discard") }}</JseButton>
      </div>
    </template>
  </section>
</template>
