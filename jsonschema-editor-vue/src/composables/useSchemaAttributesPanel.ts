import { computed, ref, watch, type Ref } from "vue";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import { ArraySchema, ObjectSchema, RefSchema, parseDefRef } from "@jsonschema-editor/json-schema";
import {
  getNodeAtPath,
  getPropertyParentPathInDocument,
  isDefRootPath,
  isValidDocumentPath,
  renameDefinition,
  renamePropertyInDocument,
  setArrayItemsInDocument,
  setArrayItemsRefInDocument,
  setPropertyKindInDocument,
  setPropertyRefInDocument,
  setPropertyRequiredInDocument,
  applyFieldAttributeToDescendants,
} from "../utils/schema-document";
import {
  getArrayItemsKind,
  resolveSchemaDisplayKind,
  type SchemaPath,
} from "../utils/schema-editor";
import {
  getSchemaAttributeValue,
  patchSchemaAttribute,
  resolveSchemaKeywordStrategies,
} from "../utils/schema-attributes";
import { useJseI18n } from "./useJseI18n";

export interface SchemaAttributesPanelEmits {
  (event: "update:document", document: SchemaDocument): void;
  (event: "update:selectedPath", path: SchemaPath): void;
}

export function useSchemaAttributesPanel(
  document: Ref<SchemaDocument>,
  selectedPath: Ref<SchemaPath>,
  emit: SchemaAttributesPanelEmits,
) {
  const { t } = useJseI18n();
  const propertyNameInput = ref("");
  const propertyNameError = ref("");
  const selectedDefRef = ref("");

  const selectedNode = computed(() => {
    try {
      return getNodeAtPath(document.value, selectedPath.value);
    } catch {
      return document.value.root;
    }
  });

  const isRefNode = computed(() => selectedNode.value instanceof RefSchema);
  const isDefRoot = computed(() => isDefRootPath(selectedPath.value));
  const availableDefs = computed(() => document.value.listDefNames());

  const parentObject = computed(() => {
    const parentPath = getPropertyParentPathInDocument(selectedPath.value);
    if (!parentPath) return null;
    try {
      const parent = getNodeAtPath(document.value, parentPath);
      return parent instanceof ObjectSchema ? parent : null;
    } catch {
      return null;
    }
  });

  const propertyName = computed(() => {
    if (isDefRoot.value) return selectedPath.value[1] ?? null;
    if (!selectedPath.value.length) return null;
    const last = selectedPath.value[selectedPath.value.length - 1];
    if (last === "items" || last === "allOf" || last === "anyOf" || last === "oneOf") return null;
    if (/^\d+$/.test(last)) return null;
    return last;
  });

  const keywordStrategies = computed(() =>
    resolveSchemaKeywordStrategies({
      node: selectedNode.value,
      document: document.value,
      path: selectedPath.value,
    }),
  );

  const showPropertyName = computed(() =>
    keywordStrategies.value.some((entry) => entry.keyword === "propertyName"),
  );

  const attributeFields = computed(() =>
    keywordStrategies.value
      .filter((entry) => !["propertyName", "required", "$ref", "itemsType", "type"].includes(entry.keyword))
      .map((entry) => ({
        name: entry.keyword,
        labelKey: entry.labelKey,
        control: entry.control,
        group: entry.group,
      })),
  );

  const isRequired = computed(() => {
    if (!parentObject.value || !propertyName.value || isDefRoot.value) return false;
    return parentObject.value.isPropertyRequired(propertyName.value);
  });

  const isItemsNode = computed(
    () => selectedPath.value[selectedPath.value.length - 1] === "items",
  );

  const showItemsTypeControl = computed(() =>
    keywordStrategies.value.some((entry) => entry.keyword === "itemsType"),
  );

  const showTypeControl = computed(() =>
    keywordStrategies.value.some((entry) => entry.keyword === "type"),
  );

  const showBulkFieldActions = computed(() => {
    const node = selectedNode.value;
    return node instanceof ObjectSchema && node.propertyCount > 0;
  });

  const itemsTypeKind = computed(() => {
    if (selectedNode.value instanceof ArraySchema) {
      return getArrayItemsKind(selectedNode.value);
    }
    if (isItemsNode.value) return resolveSchemaDisplayKind(selectedNode.value);
    return undefined;
  });

  const itemsDefName = computed(() => {
    const node = selectedNode.value;
    const items = node instanceof ArraySchema ? node.items : isItemsNode.value ? node : undefined;
    if (!(items instanceof RefSchema)) return undefined;
    return parseDefRef(items.ref)?.name;
  });

  watch(
    [propertyName, selectedNode],
    ([name, node]) => {
      propertyNameInput.value = name ?? "";
      propertyNameError.value = "";
      if (node instanceof RefSchema) {
        selectedDefRef.value =
          availableDefs.value.find((def) => node.ref.includes(`/${def}`)) ??
          availableDefs.value[0] ??
          "";
      }
    },
    { immediate: true },
  );

  function commitPropertyRename() {
    if (isDefRoot.value && propertyName.value) {
      const trimmed = propertyNameInput.value.trim();
      if (!trimmed) {
        propertyNameInput.value = propertyName.value;
        propertyNameError.value = t("validation.nameEmpty");
        return;
      }
      if (trimmed === propertyName.value) {
        propertyNameError.value = "";
        return;
      }
      const next = renameDefinition(document.value, propertyName.value, trimmed);
      if (next === document.value) {
        propertyNameError.value = t("validation.defNameExists", { name: trimmed });
        return;
      }
      propertyNameError.value = "";
      emit("update:document", next);
      emit("update:selectedPath", ["$defs", trimmed]);
      return;
    }

    if (!parentObject.value || !propertyName.value) return;

    const parentPath = getPropertyParentPathInDocument(selectedPath.value);
    if (!parentPath) return;

    const trimmed = propertyNameInput.value.trim();
    if (!trimmed) {
      propertyNameInput.value = propertyName.value;
      propertyNameError.value = t("validation.fieldNameEmpty");
      return;
    }
    if (trimmed === propertyName.value) {
      propertyNameError.value = "";
      return;
    }
    if (parentObject.value.getProperty(trimmed)) {
      propertyNameError.value = t("validation.propertyNameExists", { name: trimmed });
      return;
    }

    const next = renamePropertyInDocument(
      document.value,
      parentPath,
      propertyName.value,
      trimmed,
    );
    if (next === document.value) {
      propertyNameError.value = t("validation.propertyNameExists", { name: trimmed });
      return;
    }

    propertyNameError.value = "";
    emit("update:document", next);
    emit("update:selectedPath", [...parentPath, trimmed]);
  }

  function readAttribute(name: string): unknown {
    return getSchemaAttributeValue(selectedNode.value, name);
  }

  function updateAttribute(name: string, value: unknown) {
    if (!isValidDocumentPath(document.value, selectedPath.value)) return;
    emit(
      "update:document",
      patchSchemaAttribute(document.value, selectedPath.value, name, value),
    );
  }

  function setRequired(required: boolean) {
    if (selectedPath.value.length === 0 || isDefRoot.value) return;
    emit(
      "update:document",
      setPropertyRequiredInDocument(document.value, selectedPath.value, required),
    );
  }

  function commitRefChange() {
    if (!selectedDefRef.value) return;
    emit(
      "update:document",
      setPropertyRefInDocument(document.value, selectedPath.value, selectedDefRef.value),
    );
  }

  function setItemsType(kind: string) {
    if (selectedNode.value instanceof ArraySchema) {
      emit(
        "update:document",
        setArrayItemsInDocument(document.value, selectedPath.value, kind),
      );
      return;
    }
    if (isItemsNode.value) {
      emit(
        "update:document",
        setPropertyKindInDocument(document.value, selectedPath.value, kind),
      );
    }
  }

  function setItemsDef(defName: string) {
    if (selectedNode.value instanceof ArraySchema) {
      emit(
        "update:document",
        setArrayItemsRefInDocument(document.value, selectedPath.value, defName),
      );
      return;
    }
    if (isItemsNode.value) {
      emit(
        "update:document",
        setPropertyRefInDocument(document.value, selectedPath.value, defName),
      );
    }
  }

  function applyBulkFieldAttribute(attributeName: string, value: boolean) {
    if (!isValidDocumentPath(document.value, selectedPath.value)) return;
    emit(
      "update:document",
      applyFieldAttributeToDescendants(document.value, selectedPath.value, attributeName, value),
    );
  }

  return {
    propertyNameInput,
    propertyNameError,
    selectedDefRef,
    selectedNode,
    isRefNode,
    isDefRoot,
    availableDefs,
    parentObject,
    propertyName,
    showPropertyName,
    keywordStrategies,
    attributeFields,
    isRequired,
    showItemsTypeControl,
    showTypeControl,
    itemsTypeKind,
    itemsDefName,
    showBulkFieldActions,
    commitPropertyRename,
    readAttribute,
    updateAttribute,
    setRequired,
    commitRefChange,
    setItemsType,
    setItemsDef,
    applyBulkFieldAttribute,
  };
}
