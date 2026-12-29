<script setup lang="ts">
import { computed } from "vue";
import type { RuleListViewModel } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../composables/useJseI18n";
import { useViewModel } from "../../../composables/useViewModel";
import JseButton from "../../atoms/JseButton.vue";
import JseIconButton from "../../atoms/JseIconButton.vue";
import JseInput from "../../atoms/JseInput.vue";
import RuleFieldSelect from "../../molecules/rules/RuleFieldSelect.vue";
import RuleSummaryItem from "../../molecules/rules/RuleSummaryItem.vue";

const props = defineProps<{ viewModel: RuleListViewModel }>();
defineEmits<{ create: [] }>();
const { t } = useJseI18n();
const state = useViewModel(props.viewModel);
const hosts = computed(() =>
  state.value.hosts.map((host) => ({ value: host.id, label: host.ruleCount ? `${host.label} (${host.ruleCount})` : host.label })),
);
</script>

<template>
  <section class="jse-rule-panel jse-rule-list" :aria-label="t('rules.list.title')">
    <h3 class="jse-rule-panel__title">{{ t("rules.list.title") }}</h3>
    <RuleFieldSelect :label="t('rules.list.host')" :value="state.hostId" :options="hosts" @change="viewModel.selectHost($event)" />
    <JseInput
      type="search"
      :aria-label="t('rules.list.filter')"
      :placeholder="t('rules.list.filter')"
      :model-value="state.filter"
      @update:model-value="viewModel.setFilter(String($event))"
    />
    <JseButton v-if="!state.readonly" @click="$emit('create')">{{ t("rules.list.add") }}</JseButton>
    <p v-if="state.items.length === 0" class="jse-rule-hint">{{ t("rules.list.empty") }}</p>
    <ul v-else class="jse-rule-items">
      <RuleSummaryItem
        v-for="item in state.items"
        :key="item.id"
        :title="item.title"
        :summary="item.summary"
        :badge="item.structured ? undefined : t('rules.list.raw')"
        :selected="item.selected"
        @select="viewModel.select(item.id)"
      >
        <template v-if="!state.readonly" #actions>
          <JseIconButton :label="t('rules.list.moveUp', { rule: item.title })" :disabled="!item.canMoveUp" @click="viewModel.move(item.id, -1)">↑</JseIconButton>
          <JseIconButton :label="t('rules.list.moveDown', { rule: item.title })" :disabled="!item.canMoveDown" @click="viewModel.move(item.id, 1)">↓</JseIconButton>
          <JseIconButton :label="t('rules.list.duplicate', { rule: item.title })" @click="viewModel.duplicate(item.id)">⧉</JseIconButton>
          <JseIconButton :label="t('rules.list.delete', { rule: item.title })" variant="danger" @click="viewModel.remove(item.id)">×</JseIconButton>
        </template>
      </RuleSummaryItem>
    </ul>
  </section>
</template>
