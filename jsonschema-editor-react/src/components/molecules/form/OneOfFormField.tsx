import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ObjectSchema, SchemaNode } from "@jsonschema-editor/json-schema";
import {
  createOneOfBranchValue,
  getValueAtPath,
  inferOneOfBranchIndex,
  rememberOneOfBranch,
  setValueAtPath,
} from "@jsonschema-editor/json-schema";
import { buildPropertyScope, resolveUiI18nString, scopeToPath } from "@jsonschema-editor/ui-schema";
import { resolveCompositionAtScope } from "@jsonschema-editor/ui-schema/bridge";
import { JseLabel } from "../../atoms/JseLabel.js";
import { JseSelect } from "../../atoms/JseSelect.js";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import { useFormFieldLabel } from "../../../hooks/useFormFieldLabel.js";
import { useScopedField } from "../../../hooks/useScopedField.js";
import type { FormFieldProps } from "../../../types/form-field-props.js";
import { SchemaFormFieldResolver } from "./SchemaFormFieldResolver.js";

function isObjectSchemaNode(node: SchemaNode): node is ObjectSchema {
  return node.nodeKind === "object";
}

function branchPropertyKeys(branch: SchemaNode, document?: FormFieldProps["document"]): string[] {
  const resolved = document ? document.resolveNode(branch) : branch;
  if (!isObjectSchemaNode(resolved)) return [];
  return [...resolved.properties.keys()];
}

export function OneOfFormField({
  schema,
  document,
  scope,
  label,
  i18nKey,
  readonly,
  data,
  onDataChange,
}: FormFieldProps) {
  const { t, te } = useJseI18n();
  const branchCache = useRef(new Map<number, Record<string, unknown>>());
  const typeSelectId = useId();
  const { fieldSchema } = useScopedField(schema, scope, document);
  const { displayLabel } = useFormFieldLabel(schema, scope, label, fieldSchema, i18nKey);
  const rootSchema = document?.root ?? schema;
  const dataPath = useMemo(() => scopeToPath(scope), [scope]);

  const composition = useMemo(() => {
    const resolveRef = document ? (ref: string) => document.resolveRef(ref) : undefined;
    return resolveCompositionAtScope(rootSchema, scope, resolveRef);
  }, [document, rootSchema, scope]);

  const branches = useMemo(() => {
    if (!composition) return [];
    return composition.oneOf.length > 0 ? composition.oneOf : composition.anyOf;
  }, [composition]);

  const branchLabels = useMemo(
    () =>
      branches.map((branch, index) => {
        const resolved = document ? document.resolveNode(branch) : branch;
        const title = resolved.title ?? branch.title ?? `Option ${index + 1}`;
        return (
          resolveUiI18nString({ defaultMessage: title, suffix: "label" }, (key) =>
            te(key) ? t(key) : undefined,
          ) ?? title
        );
      }),
    [branches, document, t, te],
  );

  const [selectedIndex, setSelectedIndex] = useState(0);

  function readBranchData(formData: Record<string, unknown>): Record<string, unknown> {
    const value = getValueAtPath(formData, dataPath);
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }
    return {};
  }

  function resolvedBranch(index: number): SchemaNode {
    const branch = branches[index];
    return document ? document.resolveNode(branch) : branch;
  }

  function inferSelectedIndex(branchRecord: Record<string, unknown>): number {
    return inferOneOfBranchIndex(
      branches,
      branchRecord,
      (node) => (document ? document.resolveNode(node) : node),
      selectedIndex,
    );
  }

  useEffect(() => {
    setSelectedIndex(inferSelectedIndex(readBranchData(data)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-sync when branch data changes
  }, [data, branches]);

  const activeBranch = useMemo(() => {
    const branch = branches[selectedIndex];
    if (!branch) return undefined;
    return document ? document.resolveNode(branch) : branch;
  }, [branches, document, selectedIndex]);

  const activeBranchProperties = useMemo(() => {
    if (!activeBranch || !isObjectSchemaNode(activeBranch)) return [];
    return [...activeBranch.properties.entries()].filter(([, propSchema]) => {
      if (branches.length > 1 && propSchema.constValue !== undefined) return false;
      return true;
    });
  }, [activeBranch, branches.length]);

  function writeBranchData(next: Record<string, unknown>) {
    if (dataPath.length === 0) {
      onDataChange(next);
      return;
    }
    onDataChange(setValueAtPath(data, dataPath, next));
  }

  function onVariantChange(raw: string | number) {
    const index = Number(raw);
    if (Number.isNaN(index) || index < 0 || index >= branches.length) return;

    const current = readBranchData(data);
    rememberOneOfBranch(branchCache.current, selectedIndex, current);
    setSelectedIndex(index);

    const oneOfKeys = new Set(branches.flatMap((branch) => branchPropertyKeys(branch, document)));
    const preserved: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(current)) {
      if (!oneOfKeys.has(key)) preserved[key] = value;
    }

    writeBranchData({
      ...preserved,
      ...createOneOfBranchValue(
        resolvedBranch(index),
        current,
        branchCache.current.get(index),
      ),
    });
  }

  if (!composition || !activeBranch) return null;

  return (
    <fieldset className="jse-group jse-oneof-field">
      {displayLabel ? <legend>{displayLabel}</legend> : null}

      {branches.length > 1 ? (
        <div className="jse-field">
          <JseLabel htmlFor={typeSelectId}>{t("form.oneOf.type")}</JseLabel>
          <JseSelect
            id={typeSelectId}
            modelValue={selectedIndex}
            onModelValueChange={onVariantChange}
            className="jse-field__input"
            disabled={readonly}
          >
            {branchLabels.map((optionLabel, index) => (
              <option key={`${optionLabel}-${String(index)}`} value={index}>
                {optionLabel}
              </option>
            ))}
          </JseSelect>
        </div>
      ) : null}

      {activeBranchProperties.map(([name]) => (
        <SchemaFormFieldResolver
          key={`${selectedIndex}-${name}`}
          schema={rootSchema}
          document={document}
          scope={buildPropertyScope(scope, name)}
          readonly={readonly}
          data={data}
          onDataChange={onDataChange}
        />
      ))}
    </fieldset>
  );
}
