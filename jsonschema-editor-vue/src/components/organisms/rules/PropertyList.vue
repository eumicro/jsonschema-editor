<script setup lang="ts">
import { formatRuleValue, type PropertyListViewModel } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../composables/useJseI18n";
import { useViewModel } from "../../../composables/useViewModel";
import JseInput from "../../atoms/JseInput.vue";
import PropertyListItem from "../../molecules/rules/PropertyListItem.vue";

const props = defineProps<{ viewModel: PropertyListViewModel }>();
const { t } = useJseI18n();
const state = useViewModel(props.viewModel);
const show = (value: unknown) => (value === undefined || value === "" ? "–" : formatRuleValue(value, t));
</script>

<template>
  <div class="jse-property-list">
    <JseInput
      type="search"
      :aria-label="t('rules.properties.search')"
      :placeholder="t('rules.properties.search')"
      :model-value="state.query"
      @update:model-value="viewModel.setQuery(String($event))"
    />
    <div v-for="group in state.groups" :key="group.group">
      <h5 class="jse-property-list__group">{{ t(`rules.properties.${group.group}`) }}</h5>
      <ul class="jse-property-list__items">
        <PropertyListItem
          v-for="item in group.items"
          :key="item.id"
          :label="item.label"
          :base-label="t('rules.properties.base')"
          :base-value="show(item.baseValue)"
          :value-label="t('rules.properties.conditional')"
          :value="show(item.value)"
          :taken-label="item.taken ? t('rules.properties.taken') : undefined"
          :selected="item.selected"
          :disabled="item.taken"
          @select="viewModel.select(item.id)"
        />
      </ul>
    </div>
  </div>
</template>
