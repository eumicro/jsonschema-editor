import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { resolveFormatPreview } from "@jsonschema-editor/json-schema";
import { JseInput } from "../../atoms/JseInput.js";
import { JseFormField } from "../JseFormField.js";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import type { AttributeControlProps } from "../../../types/attribute-control-props.js";

function formatValue(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

function asEnumValues(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function EnumAttributeControl({
  label,
  readonly,
  modelValue,
  onModelValueChange,
}: AttributeControlProps) {
  const { t } = useJseI18n();
  const errorId = useId();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const values = asEnumValues(modelValue);

  useEffect(() => {
    setError("");
  }, [modelValue]);

  function commitDraft() {
    const next = draft.trim();
    if (!next) {
      setDraft("");
      setError("");
      return;
    }
    if (values.some((value) => formatValue(value) === next)) {
      setError(t("validation.enumDuplicate", { value: next }));
      return;
    }
    onModelValueChange?.([...values, next]);
    setDraft("");
    setError("");
  }

  function removeAt(index: number) {
    if (readonly) return;
    const next = values.filter((_, current) => current !== index);
    onModelValueChange?.(next.length ? next : undefined);
    setError("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (readonly) return;
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commitDraft();
      return;
    }
    if (event.key === "Backspace" && !draft && values.length) {
      event.preventDefault();
      removeAt(values.length - 1);
    }
  }

  return (
    <JseFormField label={label}>
      <div className="jse-enum-tags">
        {values.map((value, index) => {
          const preview = resolveFormatPreview(formatValue(value));
          return (
            <button
              key={formatValue(value)}
              type="button"
              className="jse-enum-tag"
              disabled={readonly}
              aria-label={t("schemaAttributes.enumRemove", { value: formatValue(value) })}
              onClick={() => removeAt(index)}
            >
              {preview ? (
                <span
                  className="jse-enum-tag__swatch"
                  style={{ background: preview.color }}
                  aria-hidden="true"
                />
              ) : null}
              {formatValue(value)}
            </button>
          );
        })}
        {readonly ? null : (
          <JseInput
            modelValue={draft}
            placeholder={t("schemaAttributes.enumPlaceholder")}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onModelValueChange={(value) => {
              setDraft(value);
              setError("");
            }}
            onKeyDown={onKeyDown}
            onBlur={commitDraft}
          />
        )}
      </div>
      {error ? (
        <p id={errorId} className="jse-attribute-control__error" role="alert">
          {error}
        </p>
      ) : null}
    </JseFormField>
  );
}
