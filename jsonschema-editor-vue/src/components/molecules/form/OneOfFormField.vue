<script setup lang="ts">
import { computed, ref, toRef, useId, watch } from "vue";
import type { SchemaDocument, SchemaNode, ObjectSchema } from "@jsonschema-editor/json-schema";
import {
  createOneOfBranchValue,
  getValueAtPath,
  inferOneOfBranchIndex,
  rememberOneOfBranch,
  setValueAtPath,
} from "@jsonschema-editor/json-schema";
import { buildPropertyScope, resolveUiI18nString, scopeToPath } from "@jsonschema-editor/ui-schema";
import { resolveCompositionAtScope } from "@jsonschema-editor/ui-schema/bridge";
import JseLabel from "../../atoms/JseLabel.vue";
import { useFormFieldLabel } from "../../../composables/useFormFieldLabel";
import { useJseI18n } from "../../../composables/useJseI18n";
import { useScopedField } from "../../../composables/useScopedField";
import JseSelect from "../../atoms/JseSelect.vue";
import SchemaFormFieldResolver from "./SchemaFormFieldResolver.vue";

const props = defineProps<{
  schema: SchemaNode;
  document?: SchemaDocument;
  scope: string;
  label?: string;
  i18nKey?: string;
  readonly?: boolean;
}>();

const data = defineModel<Record<string, unknown>>({ required: true });

const { t, te } = useJseI18n();
const branchCache = new Map<number, Record<string, unknown>>();
const typeSelectId = useId();

const rootSchemaRef = toRef(props, "schema");
const documentRef = toRef(props, "document");
const labelRef = toRef(props, "label");
const i18nKeyRef = toRef(props, "i18nKey");
const { fieldSchema } = useScopedField(rootSchemaRef, data, props.scope, documentRef);
const { displayLabel } = useFormFieldLabel(
  rootSchemaRef,
  props.scope,
  labelRef,
  fieldSchema,
  i18nKeyRef,
);

const rootSchema = computed(() => props.document?.root ?? props.schema);
const dataPath = computed(() => scopeToPath(props.scope));

const composition = computed(() => {
  const resolveRef = props.document
    ? (ref: string) => props.document!.resolveRef(ref)
    : undefined;
  return resolveCompositionAtScope(rootSchema.value, props.scope, resolveRef);
});

const branches = computed(() => {
  const comp = composition.value;
  if (!comp) return [];
  return comp.oneOf.length > 0 ? comp.oneOf : comp.anyOf;
});

const branchLabels = computed(() =>
  branches.value.map((branch, index) => {
    const resolved = props.document ? props.document.resolveNode(branch) : branch;
    const title = resolved.title ?? branch.title ?? `Option ${index + 1}`;
    return (
      resolveUiI18nString({ defaultMessage: title, suffix: "label" }, (key) =>
        te(key) ? t(key) : undefined,
      ) ?? title
    );
  }),
);

const selectedIndex = ref(0);

function isObjectSchemaNode(node: SchemaNode): node is ObjectSchema {
  return node.nodeKind === "object";
}

function branchPropertyKeys(branch: SchemaNode): string[] {
  const resolved = props.document ? props.document.resolveNode(branch) : branch;
  if (!isObjectSchemaNode(resolved)) return [];
  return [...resolved.properties.keys()];
}

function resolvedBranch(index: number): SchemaNode {
  const branch = branches.value[index];
  return props.document ? props.document.resolveNode(branch) : branch;
}

function readBranchData(formData: Record<string, unknown>): Record<string, unknown> {
  const value = getValueAtPath(formData, dataPath.value);
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function inferSelectedIndex(branchRecord: Record<string, unknown>): number {
  return inferOneOfBranchIndex(
    branches.value,
    branchRecord,
    (node) => (props.document ? props.document.resolveNode(node) : node),
    selectedIndex.value,
  );
}

watch(
  () => data.value,
  (formData) => {
    selectedIndex.value = inferSelectedIndex(readBranchData(formData));
  },
  { immediate: true, deep: true },
);

const activeBranch = computed(() => {
  const branch = branches.value[selectedIndex.value];
  if (!branch) return undefined;
  return props.document ? props.document.resolveNode(branch) : branch;
});

const activeBranchProperties = computed(() => {
  const branch = activeBranch.value;
  if (!branch || !isObjectSchemaNode(branch)) return [];
  return [...branch.properties.entries()].filter(([, propSchema]) => {
    if (branches.value.length > 1 && propSchema.constValue !== undefined) return false;
    return true;
  });
});

function writeBranchData(next: Record<string, unknown>) {
  if (dataPath.value.length === 0) {
    data.value = next;
    return;
  }
  data.value = setValueAtPath(data.value, dataPath.value, next);
}

function onVariantChange(raw: string | number) {
  const index = Number(raw);
  if (Number.isNaN(index) || index < 0 || index >= branches.value.length) return;

  const current = readBranchData(data.value);
  rememberOneOfBranch(branchCache, selectedIndex.value, current);
  selectedIndex.value = index;

  const oneOfKeys = new Set(branches.value.flatMap(branchPropertyKeys));
  const preserved: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(current)) {
    if (!oneOfKeys.has(key)) preserved[key] = value;
  }

  writeBranchData({
    ...preserved,
    ...createOneOfBranchValue(resolvedBranch(index), current, branchCache.get(index)),
  });
}
</script>

<template>
  <fieldset v-if="composition && activeBranch" class="jse-group jse-oneof-field">
    <legend v-if="displayLabel">{{ displayLabel }}</legend>

    <div v-if="branches.length > 1" class="jse-field">
      <JseLabel :for-id="typeSelectId">{{ t("form.oneOf.type") }}</JseLabel>
      <JseSelect
        :id="typeSelectId"
        :model-value="selectedIndex"
        class="jse-field__input"
        :disabled="readonly"
        @update:model-value="onVariantChange"
      >
        <option v-for="(optionLabel, index) in branchLabels" :key="index" :value="index">
          {{ optionLabel }}
        </option>
      </JseSelect>
    </div>

    <SchemaFormFieldResolver
      v-for="[name] in activeBranchProperties"
      :key="`${selectedIndex}-${name}`"
      v-model="data"
      :schema="rootSchema"
      :document="document"
      :scope="buildPropertyScope(scope, name)"
      :readonly="readonly"
    />
  </fieldset>
</template>
