<script setup lang="ts">
import { computed, toRef, useId } from "vue";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import JseCheckbox from "../../atoms/JseCheckbox.vue";
import JseInput from "../../atoms/JseInput.vue";
import JseFormField from "../JseFormField.vue";
import JseSelect from "../../atoms/JseSelect.vue";
import ArrayItemsTypeControl from "../ArrayItemsTypeControl.vue";
import AttributeControlResolver from "../attributes/AttributeControlResolver.vue";
import SchemaFieldBulkActions from "./SchemaFieldBulkActions.vue";
import RuleAttributesGroup from "../../organisms/rules/RuleAttributesGroup.vue";
import { useJseI18n } from "../../../composables/useJseI18n";
import { useEditorContext } from "../../../composables/useEditorContext";
import { useSchemaAttributesPanel } from "../../../composables/useSchemaAttributesPanel";
import type { SchemaPath } from "../../../utils/schema-editor";

const props = defineProps<{
  document: SchemaDocument;
  selectedPath: SchemaPath;
}>();

const emit = defineEmits<{
  "update:document": [document: SchemaDocument];
  "update:selectedPath": [path: SchemaPath];
}>();

const { t } = useJseI18n();
const { readonly } = useEditorContext();
const nameErrorId = useId();

const {
  propertyNameInput,
  propertyNameError,
  selectedDefRef,
  selectedNode,
  isDefRoot,
  availableDefs,
  showPropertyName,
  keywordStrategies,
  attributeFields,
  isRequired,
  showItemsTypeControl,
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
} = useSchemaAttributesPanel(toRef(props, "document"), toRef(props, "selectedPath"), emit);

const presentationFields = computed(() =>
  attributeFields.value.filter((field) => field.group === "presentation"),
);
const extensionFields = computed(() =>
  attributeFields.value.filter((field) => field.group === "extensions"),
);
const validationFields = computed(() =>
  attributeFields.value.filter((field) => field.group === "validation"),
);
const showRefControl = computed(() =>
  keywordStrategies.value.some((entry) => entry.keyword === "$ref"),
);
const showRequiredControl = computed(() =>
  keywordStrategies.value.some((entry) => entry.keyword === "required"),
);
const showIdentityGroup = computed(() =>
  keywordStrategies.value.some((entry) => entry.group === "identity"),
);
const showStructureGroup = computed(
  () => showItemsTypeControl.value && !readonly.value,
);
</script>

<template>
  <div class="jse-attributes-panel">
    <fieldset v-if="showIdentityGroup" class="jse-attributes-group">
      <legend>{{ t("schemaAttributes.group.identity") }}</legend>

      <JseFormField
        v-if="showPropertyName"
        :label="isDefRoot ? t('schemaAttributes.defName') : t('schemaAttributes.fieldName')"
      >
        <JseInput
          :model-value="propertyNameInput"
          :placeholder="isDefRoot ? t('schemaAttributes.defNamePlaceholder') : t('schemaAttributes.fieldNamePlaceholder')"
          :readonly="readonly"
          :aria-invalid="propertyNameError ? true : undefined"
          :aria-describedby="propertyNameError ? nameErrorId : undefined"
          @update:model-value="(value) => { propertyNameInput = String(value); propertyNameError = ''; }"
          @blur="commitPropertyRename"
          @keydown.enter="($event.target as HTMLInputElement).blur()"
        />
        <p
          v-if="propertyNameError"
          :id="nameErrorId"
          class="jse-attribute-control__error"
          role="alert"
        >
          {{ propertyNameError }}
        </p>
      </JseFormField>

      <JseFormField v-if="showRefControl" :label="t('schemaAttributes.ref')">
        <JseSelect
          :model-value="selectedDefRef"
          class="jse-field__input"
          :disabled="readonly"
          @update:model-value="(value) => { selectedDefRef = String(value); commitRefChange(); }"
        >
          <option v-for="name in availableDefs" :key="name" :value="name">
            #/$defs/{{ name }}
          </option>
        </JseSelect>
      </JseFormField>

      <JseFormField
        v-if="showRequiredControl"
        boolean
        :label="t('schemaAttributes.required')"
      >
        <JseCheckbox
          :model-value="isRequired"
          :disabled="readonly"
          @update:model-value="setRequired($event)"
        />
      </JseFormField>
    </fieldset>

    <fieldset v-if="presentationFields.length" class="jse-attributes-group">
      <legend>{{ t("schemaAttributes.group.presentation") }}</legend>
      <AttributeControlResolver
        v-for="field in presentationFields"
        :key="field.name"
        :node="selectedNode"
        :attribute-name="field.name"
        :label="t(field.labelKey)"
        :control="field.control"
        mode="schema"
        :document="document"
        :readonly="readonly"
        :model-value="readAttribute(field.name)"
        @update:model-value="updateAttribute(field.name, $event)"
      />
    </fieldset>

    <fieldset v-if="validationFields.length" class="jse-attributes-group">
      <legend>{{ t("schemaAttributes.group.validation") }}</legend>
      <AttributeControlResolver
        v-for="field in validationFields"
        :key="field.name"
        :node="selectedNode"
        :attribute-name="field.name"
        :label="t(field.labelKey)"
        :control="field.control"
        mode="schema"
        :document="document"
        :readonly="readonly"
        :model-value="readAttribute(field.name)"
        @update:model-value="updateAttribute(field.name, $event)"
      />
    </fieldset>

    <fieldset v-if="showStructureGroup" class="jse-attributes-group">
      <legend>{{ t("schemaAttributes.group.structure") }}</legend>
      <JseFormField v-if="showItemsTypeControl && !readonly" :label="t('schemaAttributes.itemsType')">
        <ArrayItemsTypeControl
          compact
          :current-kind="itemsTypeKind"
          :current-def-name="itemsDefName"
          :available-defs="availableDefs"
          @select="setItemsType"
          @select-def="setItemsDef"
        />
      </JseFormField>
    </fieldset>

    <fieldset v-if="extensionFields.length" class="jse-attributes-group">
      <legend>{{ t("schemaAttributes.group.extensions") }}</legend>
      <AttributeControlResolver
        v-for="field in extensionFields"
        :key="field.name"
        :node="selectedNode"
        :attribute-name="field.name"
        :label="t(field.labelKey)"
        :control="field.control"
        mode="schema"
        :document="document"
        :readonly="readonly"
        :model-value="readAttribute(field.name)"
        @update:model-value="updateAttribute(field.name, $event)"
      />
    </fieldset>

    <RuleAttributesGroup :path="selectedPath" />

    <SchemaFieldBulkActions
      v-if="showBulkFieldActions && !readonly"
      @apply="applyBulkFieldAttribute"
    />
  </div>
</template>
