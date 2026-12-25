import { useEffect, useId, useState } from "react";
import { cloneJsonCompatible } from "@jsonschema-editor/json-schema";
import {
  isRelationExtensionConfig,
  normalizeRelationConfig,
  type RelationExtensionConfig,
  type RelationTargetAllow,
} from "@jsonschema-editor/json-schema-extensions";
import { JseInput, useJseI18n, type AttributeControlProps } from "@jsonschema-editor/react";
import "../relation-field.css";

function readConfig(value: unknown): RelationExtensionConfig {
  return isRelationExtensionConfig(value) ? value : { targets: [] };
}

export function RelationAttributeControl({
  label,
  readonly,
  modelValue,
  onModelValueChange,
}: AttributeControlProps) {
  const { t } = useJseI18n();
  const fieldIdPrefix = useId();
  const [draft, setDraft] = useState<RelationExtensionConfig>(readConfig(modelValue));

  useEffect(() => {
    setDraft(readConfig(modelValue));
  }, [modelValue]);

  function commit(next: RelationExtensionConfig): void {
    setDraft(next);
    onModelValueChange?.(cloneJsonCompatible(normalizeRelationConfig(next)));
  }

  function updateTarget(index: number, patch: Partial<RelationTargetAllow>): void {
    commit({
      ...draft,
      targets: draft.targets.map((target, i) => (i === index ? { ...target, ...patch } : target)),
    });
  }

  return (
    <div className="jse-relation-attr">
      <span className="jse-relation-attr__label">{label}</span>
      {draft.targets.map((target, index) => (
        <div key={`${target.contextId}-${target.schemaIds.join(",")}-${String(index)}`} className="jse-relation-attr__target">
          <label className="jse-relation-attr__field" htmlFor={`${fieldIdPrefix}-context-${String(index)}`}>
            <span className="jse-relation-attr__label">{t("schemaAttributes.x-relation.contextId")}</span>
            <JseInput
              id={`${fieldIdPrefix}-context-${String(index)}`}
              modelValue={target.contextId}
              readOnly={readonly}
              onModelValueChange={(value) => updateTarget(index, { contextId: value })}
            />
          </label>
          <label className="jse-relation-attr__field" htmlFor={`${fieldIdPrefix}-schemas-${String(index)}`}>
            <span className="jse-relation-attr__label">{t("schemaAttributes.x-relation.schemaIds")}</span>
            <JseInput
              id={`${fieldIdPrefix}-schemas-${String(index)}`}
              modelValue={target.schemaIds.join(", ")}
              readOnly={readonly}
              placeholder="*, schema-id"
              onModelValueChange={(text) => {
                const schemaIds = text
                  .split(",")
                  .map((part) => part.trim())
                  .filter(Boolean);
                updateTarget(index, { schemaIds: schemaIds.length > 0 ? schemaIds : ["*"] });
              }}
            />
          </label>
          {!readonly ? (
            <button
              type="button"
              className="jse-relation-attr__remove"
              onClick={() =>
                commit({ ...draft, targets: draft.targets.filter((_, i) => i !== index) })
              }
            >
              {t("schemaAttributes.x-relation.removeTarget")}
            </button>
          ) : null}
        </div>
      ))}
      {!readonly ? (
        <button
          type="button"
          className="jse-relation-attr__add"
          onClick={() =>
            commit({
              ...draft,
              targets: [...draft.targets, { contextId: "", schemaIds: ["*"] }],
            })
          }
        >
          {t("schemaAttributes.x-relation.addTarget")}
        </button>
      ) : null}
    </div>
  );
}
