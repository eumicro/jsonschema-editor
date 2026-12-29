<script setup lang="ts">
import { computed } from "vue";
import type { ConditionEditorViewModel, ConditionGroupState, RuleOption } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../composables/useJseI18n";
import { useConditionInputRegistry } from "../../../composables/useRegistries";
import JseButton from "../../atoms/JseButton.vue";
import ConditionRow from "../../molecules/rules/ConditionRow.vue";
import ConditionValueInput from "../../molecules/rules/ConditionValueInput.vue";
import RuleFieldSelect from "../../molecules/rules/RuleFieldSelect.vue";

defineProps<{
  viewModel: ConditionEditorViewModel;
  group: ConditionGroupState;
  fields: readonly RuleOption[];
  nested?: boolean;
  readonly?: boolean;
}>();
const { t } = useJseI18n();
const registry = useConditionInputRegistry();
const labels = computed(() => ({
  field: t("rules.condition.field"),
  operator: t("rules.condition.operator"),
  remove: t("rules.condition.remove"),
  optional: t("rules.condition.optional"),
  requirePresence: t("rules.condition.requirePresence"),
}));
const groupOptions = computed(() => [
  { value: "all", label: t("rules.condition.all") },
  { value: "any", label: t("rules.condition.any") },
]);
const translate = (options: readonly RuleOption[]) =>
  options.map((option) => ({ value: option.value, label: option.labelKey ? t(option.labelKey) : option.label }));
</script>

<template>
  <div class="jse-condition-group" :class="{ 'jse-condition-group--nested': nested }">
    <RuleFieldSelect
      v-if="group.children.length > 1 || nested"
      :label="t('rules.condition.group')"
      :value="group.operator"
      :options="groupOptions"
      :disabled="readonly"
      @change="viewModel.setGroupOperator(group.id, $event === 'any' ? 'any' : 'all')"
    />
    <template v-for="child in group.children" :key="child.id">
      <ConditionGroupView v-if="child.type === 'group'" :view-model="viewModel" :group="child" :fields="fields" nested :readonly="readonly" />
      <ConditionRow
        v-else
        :field-key="child.fieldKey"
        :operator="child.operator"
        :fields="fields"
        :operators="translate(child.operators)"
        :labels="labels"
        :optional="!child.requirePresence"
        :readonly="readonly"
        @field-change="viewModel.setField(child.id, $event)"
        @operator-change="viewModel.setOperator(child.id, $event)"
        @require-presence="viewModel.setRequirePresence(child.id, true)"
        @remove="viewModel.remove(child.id)"
      >
        <component
          :is="registry.resolve(child.input) ?? ConditionValueInput"
          :condition="child"
          :label="t('rules.condition.value')"
          :readonly="readonly"
          @change="viewModel.setValue(child.id, $event)"
        />
      </ConditionRow>
    </template>
    <div v-if="!readonly" class="jse-rule-actions">
      <JseButton @click="viewModel.addCondition(group.id)">{{ t("rules.condition.add") }}</JseButton>
      <JseButton @click="viewModel.addGroup(group.id)">{{ t("rules.condition.addGroup") }}</JseButton>
    </div>
  </div>
</template>
