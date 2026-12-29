<script setup lang="ts">
import { computed } from "vue";
import type { UiRule } from "@jsonschema-editor/ui-schema";
import type { RuleReferenceState } from "@jsonschema-editor/ui-schema/rules";
import { useEditorContext } from "../../../composables/useEditorContext";
import { useJseI18n } from "../../../composables/useJseI18n";
import JseButton from "../../atoms/JseButton.vue";
import RuleSummaryItem from "../../molecules/rules/RuleSummaryItem.vue";

const props = defineProps<{ path?: readonly string[]; scope?: string; uiRule?: UiRule }>();
const { t } = useJseI18n();
const { ruleOverview, openRules, readonly } = useEditorContext();
const attributes = computed(() => (ruleOverview && props.path ? ruleOverview.value.attributes(props.path) : undefined));
const rules = computed<readonly RuleReferenceState[]>(
  () => attributes.value?.rules ?? (ruleOverview && props.scope ? ruleOverview.value.forScope(props.scope) : []),
);
const visible = computed(() => {
  if (!ruleOverview || !openRules) return false;
  if (props.path && !attributes.value?.hostId && rules.value.length === 0) return false;
  if (props.scope && rules.value.length === 0 && !props.uiRule) return false;
  return true;
});
function create() {
  if (attributes.value?.hostId) openRules?.({ hostId: attributes.value.hostId, create: true, target: attributes.value.target });
}
</script>

<template>
  <fieldset v-if="visible" class="jse-attributes-group jse-rule-attributes">
    <legend>{{ t("rules.attributes.group") }}</legend>
    <p v-if="uiRule" class="jse-rule-hint">{{ t("rules.attributes.uiRule", { effect: uiRule.effect, scope: uiRule.conditionScope }) }}</p>
    <p v-if="rules.length === 0 && !uiRule" class="jse-rule-hint">{{ t("rules.attributes.empty") }}</p>
    <ul v-if="rules.length > 0" class="jse-rule-items">
      <RuleSummaryItem
        v-for="rule in rules"
        :key="`${rule.hostId}-${rule.ruleId}`"
        :title="rule.title"
        :summary="rule.summary"
        :badge="rule.role ? t(`rules.attributes.${rule.role}`) : undefined"
        :label="t('rules.attributes.open', { rule: rule.title })"
        @select="openRules?.({ hostId: rule.hostId, ruleId: rule.ruleId })"
      />
    </ul>
    <JseButton v-if="attributes?.hostId && !readonly" @click="create">{{ t("rules.list.add") }}</JseButton>
  </fieldset>
</template>
