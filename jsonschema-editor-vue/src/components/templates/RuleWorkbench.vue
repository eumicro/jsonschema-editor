<script setup lang="ts">
import { onBeforeUnmount, toRaw, watch } from "vue";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import type { UiSchema } from "@jsonschema-editor/ui-schema/bridge";
import { RuleWorkbenchController, type RuleWorkbenchRequest } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../composables/useJseI18n";
import { useRuleServices } from "../../composables/useRegistries";
import { useViewModel } from "../../composables/useViewModel";
import RuleEditor from "../organisms/rules/RuleEditor.vue";
import RuleList from "../organisms/rules/RuleList.vue";
import RulePreview from "../organisms/rules/RulePreview.vue";

const props = withDefaults(
  defineProps<{
    document: SchemaDocument;
    uiSchema: UiSchema;
    readonly?: boolean;
    request?: RuleWorkbenchRequest;
  }>(),
  { readonly: false },
);
const emit = defineEmits<{
  "update:document": [document: SchemaDocument];
  "update:uiSchema": [uiSchema: UiSchema];
}>();

const { t } = useJseI18n();
const controller = new RuleWorkbenchController({
  document: toRaw(props.document),
  uiSchema: toRaw(props.uiSchema),
  readonly: props.readonly,
  services: useRuleServices(),
  t,
  onDocumentChange: (next) => emit("update:document", next),
  onUiSchemaChange: (next) => emit("update:uiSchema", next),
});
if (props.request) controller.open(props.request);

watch(
  () => [props.document, props.uiSchema] as const,
  ([document, uiSchema]) => controller.update(toRaw(document), toRaw(uiSchema)),
);
watch(() => props.readonly, (readonly) => controller.setReadonly(readonly));
watch(() => props.request, (request) => {
  if (request) controller.open(request);
});
onBeforeUnmount(() => controller.dispose());

const list = useViewModel(controller.list);
</script>

<template>
  <p v-if="list.hosts.length === 0" class="jse-rule-hint">{{ t("rules.workbench.noHost") }}</p>
  <div v-else class="jse-rule-workbench">
    <RuleList :view-model="controller.list" @create="controller.createRule()" />
    <RuleEditor :view-model="controller.editor" />
    <RulePreview :view-model="controller.preview" />
  </div>
</template>
