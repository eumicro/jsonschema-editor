<script setup lang="ts">
import { computed } from "vue";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import type { UiElement } from "@jsonschema-editor/ui-schema";
import { VerticalLayout } from "@jsonschema-editor/ui-schema";
import {
  canAcceptUiChild,
  controlPathOfDetail,
  createUiElement,
  ensureControlDetailLayout,
  getUiElementAt,
  getUiElementLabel,
  getUiInsertParentPath,
  insertUiElement,
  listUiChildren,
  type UiPath,
} from "../../utils/ui-editor";
import {
  encodePaletteDragData,
  setActivePaletteKind,
} from "../../utils/ui-layout-drag";
import {
  createPaletteUiElement,
  UI_PALETTE_KINDS,
  type UiPaletteKind,
} from "../../utils/ui-palette";
import { useJseI18n } from "../../composables/useJseI18n";

const props = defineProps<{
  root: UiElement;
  selectedPath: UiPath;
  document?: SchemaDocument | null;
}>();

const emit = defineEmits<{
  "palette-drag": [kind: string | null];
  "palette-insert": [root: UiElement, path: UiPath];
}>();

const { t } = useJseI18n();

const insertParentPath = computed(() =>
  getUiInsertParentPath(props.root, props.selectedPath, props.document),
);

const insertParent = computed((): UiElement => {
  const path = insertParentPath.value;
  if (path[path.length - 1] === "detail") {
    try {
      return getUiElementAt(props.root, path);
    } catch {
      return new VerticalLayout();
    }
  }
  return getUiElementAt(props.root, path);
});

const targetLabel = computed(() => {
  const path = insertParentPath.value;
  if (path[path.length - 1] === "detail") {
    try {
      const control = getUiElementAt(props.root, controlPathOfDetail(path));
      return t("layout.detailTarget", { label: getUiElementLabel(control) });
    } catch {
      return t("layout.detailHint");
    }
  }
  return getUiElementLabel(insertParent.value);
});

function isKindAllowed(kind: UiPaletteKind): boolean {
  return canAcceptUiChild(insertParent.value, createUiElement(kind, { translate: t }));
}

function onDragStart(kind: UiPaletteKind, event: DragEvent) {
  if (!isKindAllowed(kind)) {
    event.preventDefault();
    return;
  }
  setActivePaletteKind(kind);
  emit("palette-drag", kind);
  event.dataTransfer?.setData("text/plain", encodePaletteDragData(kind));
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "copy";
  }
}

function onDragEnd() {
  setActivePaletteKind(null);
  emit("palette-drag", null);
}

function insertKind(kind: UiPaletteKind) {
  if (!isKindAllowed(kind)) return;
  let workingRoot = props.root;
  let workingParentPath = insertParentPath.value;
  if (workingParentPath[workingParentPath.length - 1] === "detail") {
    workingRoot = ensureControlDetailLayout(
      workingRoot,
      controlPathOfDetail(workingParentPath),
    );
  }
  const parent = getUiElementAt(workingRoot, workingParentPath);
  const element = createPaletteUiElement(kind, {
    root: workingRoot,
    document: props.document,
    translate: t,
    parentPath: workingParentPath,
  });
  if (!canAcceptUiChild(parent, element)) return;
  const insertIndex = listUiChildren(parent, workingParentPath).length;
  emit(
    "palette-insert",
    insertUiElement(workingRoot, workingParentPath, element, insertIndex),
    [...workingParentPath, insertIndex],
  );
}
</script>

<template>
  <div class="jse-structure-editor__toolbar" data-testid="ui-add-toolbar">
    <p class="jse-structure-editor__hint">
      {{ t("uiStructure.toolbarDragHint", { label: targetLabel }) }}
    </p>

    <div class="jse-structure-editor__buttons jse-structure-editor__buttons--palette">
      <button
        v-for="kind in UI_PALETTE_KINDS"
        :key="kind"
        type="button"
        class="jse-palette-chip"
        :class="{ 'jse-palette-chip--disabled': !isKindAllowed(kind) }"
        :draggable="isKindAllowed(kind)"
        :disabled="!isKindAllowed(kind)"
        :aria-disabled="!isKindAllowed(kind)"
        :title="
          isKindAllowed(kind)
            ? t('uiStructure.paletteDragTitle', { kind })
            : t('uiStructure.paletteDisabledTitle', { kind, label: targetLabel })
        "
        @dragstart="onDragStart(kind, $event)"
        @dragend="onDragEnd"
        @click="insertKind(kind)"
      >
        {{ t("elementActions.addKind", { kind }) }}
      </button>
    </div>
  </div>
</template>
