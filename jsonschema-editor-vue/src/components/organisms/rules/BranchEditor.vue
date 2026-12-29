<script setup lang="ts">
import { computed } from "vue";
import type { RuleBranchName } from "@jsonschema-editor/json-schema";
import type { RuleEditorViewModel } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../composables/useJseI18n";
import { useViewModel } from "../../../composables/useViewModel";
import JseButton from "../../atoms/JseButton.vue";
import AttributeControlResolver from "../../molecules/attributes/AttributeControlResolver.vue";
import EffectRow from "../../molecules/rules/EffectRow.vue";
import PropertyList from "./PropertyList.vue";

const props = defineProps<{ viewModel: RuleEditorViewModel; branch: RuleBranchName }>();
const { t } = useJseI18n();
const state = useViewModel(props.viewModel);
const labels = computed(() => ({
  field: t("rules.effect.field"),
  property: t("rules.effect.property"),
  choose: t("rules.effect.choose"),
  remove: t("rules.effect.remove"),
}));
</script>

<template>
  <div class="jse-branch-editor">
    <EffectRow
      v-for="effect in state[branch]"
      :key="effect.id"
      :field-key="effect.fieldKey"
      :fields="state.fields"
      :property-label="effect.propertyLabel"
      :labels="labels"
      :editing="state.editingEffect === effect.id"
      :readonly="state.readonly"
      @field-change="viewModel.setEffectField(effect.id, $event)"
      @choose="viewModel.editEffect(effect.id)"
      @remove="viewModel.removeEffect(effect.id)"
    >
      <template #picker>
        <PropertyList v-if="state.editingEffect === effect.id" :view-model="viewModel.propertyList" />
      </template>
      <AttributeControlResolver
        v-if="effect.control !== 'none' && effect.node"
        :key="effect.property"
        :node="effect.node"
        :attribute-name="effect.property"
        :label="effect.propertyLabel"
        :control="effect.control"
        mode="schema"
        :readonly="state.readonly"
        :model-value="effect.value"
        @update:model-value="viewModel.setEffectValue(effect.id, $event)"
      />
    </EffectRow>
    <JseButton v-if="!state.readonly" @click="viewModel.addEffect(branch)">{{ t("rules.effect.add") }}</JseButton>
  </div>
</template>
