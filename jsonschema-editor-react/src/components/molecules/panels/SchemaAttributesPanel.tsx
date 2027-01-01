import { useId, useMemo } from "react";
import type { SchemaDocument } from "@jsonschema-editor/json-schema";
import { JseCheckbox } from "../../atoms/JseCheckbox.js";
import { JseInput } from "../../atoms/JseInput.js";
import { JseSelect } from "../../atoms/JseSelect.js";
import { JseFormField } from "../JseFormField.js";
import { ArrayItemsTypeControl } from "../ArrayItemsTypeControl.js";
import { AttributeControlResolver } from "../attributes/AttributeControlResolver.js";
import { SchemaFieldBulkActions } from "./SchemaFieldBulkActions.js";
import { RuleAttributesGroup } from "../../organisms/rules/RuleAttributesGroup.js";
import { useEditorContext } from "../../../context/EditorContext.js";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import { useSchemaAttributesPanel } from "../../../hooks/useSchemaAttributesPanel.js";
import type { SchemaPath } from "../../../utils/schema-editor.js";

export interface SchemaAttributesPanelProps {
  document: SchemaDocument;
  selectedPath: SchemaPath;
  onDocumentChange: (document: SchemaDocument) => void;
  onSelectedPathChange: (path: SchemaPath) => void;
}

export function SchemaAttributesPanel({
  document,
  selectedPath,
  onDocumentChange,
  onSelectedPathChange,
}: SchemaAttributesPanelProps) {
  const { t } = useJseI18n();
  const { readonly } = useEditorContext();
  const nameErrorId = useId();

  const {
    propertyNameInput,
    setPropertyNameInput,
    propertyNameError,
    setPropertyNameError,
    selectedDefRef,
    setSelectedDefRef,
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
  } = useSchemaAttributesPanel(document, selectedPath, {
    onDocumentChange,
    onSelectedPathChange,
  });

  const presentationFields = useMemo(
    () => attributeFields.filter((field) => field.group === "presentation"),
    [attributeFields],
  );
  const extensionFields = useMemo(
    () => attributeFields.filter((field) => field.group === "extensions"),
    [attributeFields],
  );
  const validationFields = useMemo(
    () => attributeFields.filter((field) => field.group === "validation"),
    [attributeFields],
  );
  const showRefControl = keywordStrategies.some((entry) => entry.keyword === "$ref");
  const showRequiredControl = keywordStrategies.some((entry) => entry.keyword === "required");
  const showIdentityGroup = keywordStrategies.some((entry) => entry.group === "identity");
  const showStructureGroup = showItemsTypeControl && !readonly;

  return (
    <div className="jse-attributes-panel">
      {showIdentityGroup ? (
        <fieldset className="jse-attributes-group">
          <legend>{t("schemaAttributes.group.identity")}</legend>

          {showPropertyName ? (
            <JseFormField
              label={
                isDefRoot ? t("schemaAttributes.defName") : t("schemaAttributes.fieldName")
              }
            >
              <JseInput
                modelValue={propertyNameInput}
                readOnly={readonly}
                placeholder={
                  isDefRoot
                    ? t("schemaAttributes.defNamePlaceholder")
                    : t("schemaAttributes.fieldNamePlaceholder")
                }
                aria-invalid={propertyNameError ? true : undefined}
                aria-describedby={propertyNameError ? nameErrorId : undefined}
                onModelValueChange={(value) => {
                  setPropertyNameInput(String(value));
                  setPropertyNameError("");
                }}
                onBlur={commitPropertyRename}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    (event.target as HTMLInputElement).blur();
                  }
                }}
              />
              {propertyNameError ? (
                <p id={nameErrorId} className="jse-attribute-control__error" role="alert">
                  {propertyNameError}
                </p>
              ) : null}
            </JseFormField>
          ) : null}

          {showRefControl ? (
            <JseFormField label={t("schemaAttributes.ref")}>
              <JseSelect
                modelValue={selectedDefRef}
                className="jse-field__input"
                disabled={readonly}
                onModelValueChange={(value) => {
                  setSelectedDefRef(String(value));
                  commitRefChange();
                }}
              >
                {availableDefs.map((name) => (
                  <option key={name} value={name}>
                    #/$defs/{name}
                  </option>
                ))}
              </JseSelect>
            </JseFormField>
          ) : null}

          {showRequiredControl ? (
            <JseFormField boolean label={t("schemaAttributes.required")}>
              <JseCheckbox
                modelValue={isRequired}
                disabled={readonly}
                onModelValueChange={setRequired}
              />
            </JseFormField>
          ) : null}
        </fieldset>
      ) : null}

      {presentationFields.length ? (
        <fieldset className="jse-attributes-group">
          <legend>{t("schemaAttributes.group.presentation")}</legend>
          {presentationFields.map((field) => (
            <AttributeControlResolver
              key={field.name}
              node={selectedNode}
              attributeName={field.name}
              label={t(field.labelKey)}
              control={field.control}
              mode="schema"
              document={document}
              readonly={readonly}
              modelValue={readAttribute(field.name)}
              onModelValueChange={(value) => updateAttribute(field.name, value)}
            />
          ))}
        </fieldset>
      ) : null}

      {validationFields.length ? (
        <fieldset className="jse-attributes-group">
          <legend>{t("schemaAttributes.group.validation")}</legend>
          {validationFields.map((field) => (
            <AttributeControlResolver
              key={field.name}
              node={selectedNode}
              attributeName={field.name}
              label={t(field.labelKey)}
              control={field.control}
              mode="schema"
              document={document}
              readonly={readonly}
              modelValue={readAttribute(field.name)}
              onModelValueChange={(value) => updateAttribute(field.name, value)}
            />
          ))}
        </fieldset>
      ) : null}

      {showStructureGroup ? (
        <fieldset className="jse-attributes-group">
          <legend>{t("schemaAttributes.group.structure")}</legend>
          {showItemsTypeControl && !readonly ? (
            <JseFormField label={t("schemaAttributes.itemsType")}>
              <ArrayItemsTypeControl
                compact
                currentKind={itemsTypeKind}
                currentDefName={itemsDefName}
                availableDefs={availableDefs}
                onSelect={setItemsType}
                onSelectDef={setItemsDef}
              />
            </JseFormField>
          ) : null}
        </fieldset>
      ) : null}

      {extensionFields.length ? (
        <fieldset className="jse-attributes-group">
          <legend>{t("schemaAttributes.group.extensions")}</legend>
          {extensionFields.map((field) => (
            <AttributeControlResolver
              key={field.name}
              node={selectedNode}
              attributeName={field.name}
              label={t(field.labelKey)}
              control={field.control}
              mode="schema"
              document={document}
              readonly={readonly}
              modelValue={readAttribute(field.name)}
              onModelValueChange={(value) => updateAttribute(field.name, value)}
            />
          ))}
        </fieldset>
      ) : null}

      <RuleAttributesGroup path={selectedPath} />

      {showBulkFieldActions && !readonly ? (
        <SchemaFieldBulkActions onApply={applyBulkFieldAttribute} />
      ) : null}
    </div>
  );
}
