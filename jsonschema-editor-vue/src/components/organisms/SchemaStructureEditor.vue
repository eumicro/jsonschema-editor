<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import SchemaTreeNode from "../molecules/tree/SchemaTreeNode.vue";
import SchemaDefsTreeNode from "../molecules/tree/SchemaDefsTreeNode.vue";
import SchemaAttributesPanel from "../molecules/panels/SchemaAttributesPanel.vue";
import JseFloatingPanel from "../molecules/JseFloatingPanel.vue";
import SchemaElementActions from "../molecules/SchemaElementActions.vue";
import {
  DEFS_SEGMENT,
  getDocumentKindLabel,
  getDocumentNodeLabel,
  isDefsContainerPath,
  isValidDocumentPath,
  removeNodeAtPath,
  tryGetNodeAtPath,
} from "../../utils/schema-document";
import { schemaPathKey, type SchemaPath } from "../../utils/schema-editor";
import { useJseI18n } from "../../composables/useJseI18n";
import { onTreeKeydown } from "../../composables/useTreeKeyboard";
import { useEditorContext } from "../../composables/useEditorContext";
import JseButton from "../atoms/JseButton.vue";
import RuleNotice from "../molecules/rules/RuleNotice.vue";

const props = defineProps<{
  document: SchemaDocument;
  selectedPath: SchemaPath;
}>();

const emit = defineEmits<{
  "update:document": [document: SchemaDocument];
  "update:selectedPath": [path: SchemaPath];
}>();

const { t } = useJseI18n();

const expandedKeys = ref(new Set<string>(["root", DEFS_SEGMENT]));
const addDialogOpen = ref(false);
const attributesDialogOpen = ref(false);
const addTargetPath = ref<SchemaPath>([]);
const attributesTargetPath = ref<SchemaPath>([]);
watch(
  () => props.document,
  (document) => {
    expandedKeys.value.add("root");
    expandedKeys.value.add(DEFS_SEGMENT);

    if (!isValidDocumentPath(document, attributesTargetPath.value)) {
      attributesDialogOpen.value = false;
      attributesTargetPath.value = [];
    }
    if (!isDefsContainerPath(addTargetPath.value) && !isValidDocumentPath(document, addTargetPath.value)) {
      addDialogOpen.value = false;
      addTargetPath.value = [];
    }
    if (!isValidDocumentPath(document, props.selectedPath)) {
      emit("update:selectedPath", []);
    }
  },
);

const selectedLabel = computed(() => {
  const node = tryGetNodeAtPath(props.document, props.selectedPath);
  if (!node) return t("schemaStructure.noSelection");
  return getDocumentNodeLabel(node, props.selectedPath);
});

const selectedKind = computed(() => {
  const node = tryGetNodeAtPath(props.document, props.selectedPath);
  return node ? getDocumentKindLabel(node) : "";
});

const attributesPanelTitle = computed(() => {
  const node = tryGetNodeAtPath(props.document, attributesTargetPath.value);
  if (!node) return t("schemaStructure.attributesFallback");
  const label = getDocumentNodeLabel(node, attributesTargetPath.value);
  return t("schemaStructure.attributesTitle", { label });
});

function pathsOverlap(deletedPath: SchemaPath, targetPath: SchemaPath): boolean {
  if (targetPath.length === 0) return false;
  if (deletedPath.length > targetPath.length) return false;
  return deletedPath.every((segment, index) => segment === targetPath[index]);
}

function selectPath(path: SchemaPath) {
  emit("update:selectedPath", path);
}

function togglePath(path: SchemaPath) {
  const key = schemaPathKey(path);
  const next = new Set(expandedKeys.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  expandedKeys.value = next;
}

function patchDocument(next: SchemaDocument, newPath?: SchemaPath) {
  emit("update:document", next);
  if (newPath) emit("update:selectedPath", newPath);
}

function expandPath(path: SchemaPath) {
  expandedKeys.value = new Set([...expandedKeys.value, schemaPathKey(path)]);
}

function openAddDialog(path: SchemaPath) {
  attributesDialogOpen.value = false;
  addTargetPath.value = path;
  emit("update:selectedPath", path);
  addDialogOpen.value = true;
}

function openAttributesDialog(path: SchemaPath) {
  if (!isValidDocumentPath(props.document, path)) return;
  addDialogOpen.value = false;
  attributesTargetPath.value = path;
  emit("update:selectedPath", path);
  attributesDialogOpen.value = true;
}

function deleteAtPath(path: SchemaPath) {
  if (path.length === 0 || isDefsContainerPath(path)) return;
  if (pathsOverlap(path, attributesTargetPath.value)) {
    attributesDialogOpen.value = false;
    attributesTargetPath.value = [];
  }
  if (pathsOverlap(path, addTargetPath.value)) {
    addDialogOpen.value = false;
    addTargetPath.value = [];
  }
  patchDocument(removeNodeAtPath(props.document, path), []);
}

const { ruleOverview } = useEditorContext();
const pendingDelete = ref<{ path: SchemaPath; rules: string } | null>(null);

function requestDelete(path: SchemaPath) {
  const affected = ruleOverview?.value.affectedByRemoval(path) ?? [];
  if (affected.length > 0) {
    pendingDelete.value = { path, rules: affected.map((rule) => rule.title).join(", ") };
    return;
  }
  deleteAtPath(path);
}

function confirmDelete() {
  if (pendingDelete.value) deleteAtPath(pendingDelete.value.path);
  pendingDelete.value = null;
}

function onDocumentUpdated(next: SchemaDocument) {
  patchDocument(next);
  expandPath(addTargetPath.value);
}

function onItemsSet(arrayPath: SchemaPath) {
  expandPath(arrayPath);
  expandPath([...arrayPath, "items"]);
}

function onAttributesPathChange(path: SchemaPath) {
  attributesTargetPath.value = path;
  emit("update:selectedPath", path);
}
</script>

<template>
  <div class="jse-structure-editor">
    <div v-if="pendingDelete" class="jse-rule-confirm">
      <RuleNotice severity="warning" :message="t('rules.delete.warning', { rules: pendingDelete.rules })" />
      <div class="jse-rule-actions">
        <JseButton variant="danger" @click="confirmDelete">{{ t("rules.delete.confirm") }}</JseButton>
        <JseButton @click="pendingDelete = null">{{ t("rules.delete.cancel") }}</JseButton>
      </div>
    </div>
    <p class="jse-structure-editor__hint jse-structure-editor__hint--top">
      {{ t("schemaStructure.hint") }}
    </p>

    <div
      class="jse-structure-editor__tree"
      role="tree"
      :aria-label="t('schemaStructure.treeAria')"
      @keydown="onTreeKeydown"
    >
      <SchemaTreeNode
        :document="document"
        :path="[]"
        :selected-path="selectedPath"
        :expanded-keys="expandedKeys"
        @select="selectPath"
        @toggle="togglePath"
        @add="openAddDialog"
        @edit="openAttributesDialog"
        @delete="requestDelete"
      />

      <SchemaDefsTreeNode
        :document="document"
        :selected-path="selectedPath"
        :expanded-keys="expandedKeys"
        @select="selectPath"
        @toggle="togglePath"
        @add="openAddDialog"
        @edit="openAttributesDialog"
        @delete="requestDelete"
      />
    </div>

    <div class="jse-structure-editor__status" aria-live="polite">
      <span class="jse-structure-editor__status-label">{{ t("schemaStructure.selected") }}</span>
      <span v-if="selectedKind" class="jse-tree-node__kind">{{ selectedKind }}</span>
      <span class="jse-structure-editor__status-name">{{ selectedLabel }}</span>
    </div>

    <JseFloatingPanel
      v-model="addDialogOpen"
      :title="t('schemaStructure.addElement')"
      persist-key="schema-add"
    >
      <SchemaElementActions
        :document="document"
        :target-path="addTargetPath"
        @update:document="onDocumentUpdated"
        @done="addDialogOpen = false"
        @items-set="(path) => onItemsSet(path)"
      />
    </JseFloatingPanel>

    <JseFloatingPanel
      v-model="attributesDialogOpen"
      :title="attributesPanelTitle"
      persist-key="schema-attributes"
      :initial-width="360"
      :initial-height="420"
    >
      <SchemaAttributesPanel
        v-if="isValidDocumentPath(document, attributesTargetPath)"
        :document="document"
        :selected-path="attributesTargetPath"
        @update:document="(next) => patchDocument(next)"
        @update:selected-path="onAttributesPathChange"
      />
    </JseFloatingPanel>
  </div>
</template>
