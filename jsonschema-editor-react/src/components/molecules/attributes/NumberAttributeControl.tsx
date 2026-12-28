import { useEffect, useState } from "react";
import { JseInput } from "../../atoms/JseInput.js";
import { JseFormField } from "../JseFormField.js";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import type { AttributeControlProps } from "../../../types/attribute-control-props.js";

export function NumberAttributeControl({
  label,
  readonly,
  modelValue,
  onModelValueChange,
}: AttributeControlProps) {
  const { t } = useJseI18n();
  const [draft, setDraft] = useState(
    typeof modelValue === "number" ? String(modelValue) : "",
  );
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(typeof modelValue === "number" ? String(modelValue) : "");
    setError("");
  }, [modelValue]);

  function commit(raw: string) {
    const text = raw.trim();
    setDraft(text);
    if (text === "") {
      setError("");
      onModelValueChange?.(undefined);
      return;
    }
    const parsed = Number(text);
    if (!Number.isFinite(parsed)) {
      setError(t("validation.numberInvalid"));
      return;
    }
    setError("");
    onModelValueChange?.(parsed);
  }

  return (
    <JseFormField label={label}>
      <JseInput
        type="number"
        modelValue={draft}
        readOnly={readonly}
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
