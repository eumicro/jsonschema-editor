import { useEffect, useState } from "react";
import { JseTextarea } from "../../atoms/JseTextarea.js";
import { JseFormField } from "../JseFormField.js";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import type { AttributeControlProps } from "../../../types/attribute-control-props.js";

function stringify(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === undefined) return "";
  return JSON.stringify(value, null, 2);
}

export function JsonAttributeControl({
  label,
  readonly,
  modelValue,
  onModelValueChange,
}: AttributeControlProps) {
  const { t } = useJseI18n();
  const [draft, setDraft] = useState(stringify(modelValue));
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(stringify(modelValue));
    setError("");
  }, [modelValue]);

  function commit(raw: string) {
    setDraft(raw);
    if (!raw.trim()) {
      setError("");
      onModelValueChange?.(undefined);
      return;
    }
    try {
      onModelValueChange?.(JSON.parse(raw));
      setError("");
    } catch {
      setError(t("validation.jsonInvalid"));
    }
  }

  return (
    <JseFormField label={label}>
      <JseTextarea
        modelValue={draft}
        readOnly={readonly}
        rows={3}
        aria-invalid={error ? true : undefined}
        onModelValueChange={commit}
      />
      {error ? (
        <p className="jse-attribute-control__error" role="alert">
          {error}
        </p>
      ) : null}
    </JseFormField>
  );
}
