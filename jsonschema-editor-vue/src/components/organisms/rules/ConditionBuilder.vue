<script setup lang="ts">
import type { ConditionEditorViewModel } from "@jsonschema-editor/ui-schema/rules";
import { useViewModel } from "../../../composables/useViewModel";
import ConditionGroupView from "./ConditionGroupView.vue";

const props = defineProps<{ viewModel: ConditionEditorViewModel; readonly?: boolean }>();
const state = useViewModel(props.viewModel);
</script>

<template>
  <ConditionGroupView :view-model="viewModel" :group="state.root" :fields="state.fields" :readonly="readonly" />
</template>
