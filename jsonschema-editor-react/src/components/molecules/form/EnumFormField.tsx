import { useMemo, useState } from "react";
import { resolveFormatPreview } from "@jsonschema-editor/json-schema";
import { useFormFieldLabel } from "../../../hooks/useFormFieldLabel.js";
import { useScopedField } from "../../../hooks/useScopedField.js";
import type { FormFieldProps } from "../../../types/form-field-props.js";
import { JseSelect } from "../../atoms/JseSelect.js";
import { JseSchemaFormField } from "./JseSchemaFormField.js";

function EnumPreviewSelect({
  id,
  modelValue,
  options,
  disabled,
  required,
  "aria-required": ariaRequired,
  onModelValueChange,
}: {
  id?: string;
  modelValue: string | number;
  options: Array<{ value: unknown; label: string; preview: { color: string } | null }>;
  disabled?: boolean;
  required?: boolean;
  "aria-required"?: boolean;
  onModelValueChange: (value: unknown) => void;
}) {
  const [open, setOpen] = useState(false);
  const currentLabel = modelValue === "" ? "" : String(modelValue);
  const currentPreview = resolveFormatPreview(currentLabel);

  return (
    <div className="jse-enum-select">
      <button
        id={id}
        type="button"
        className="jse-select jse-field__input"
        role="combobox"
        disabled={disabled}
        aria-expanded={open}
        aria-required={ariaRequired ?? required}
        aria-label={currentLabel || undefined}
        aria-haspopup="listbox"
        onClick={() => setOpen((current) => !current)}
        onBlur={() => setOpen(false)}
      >
        {currentPreview ? (
          <span
            className="jse-enum-select__swatch"
            style={{ background: currentPreview.color }}
            aria-hidden="true"
          />
        ) : (
          <span>{currentLabel}</span>
        )}
      </button>
      {open && !disabled ? (
        <div className="jse-enum-select__list" role="listbox">
          {options.map((option) => (
            <div
              key={option.label}
              role="option"
              tabIndex={-1}
              className="jse-enum-select__option"
              aria-label={option.label}
              onMouseDown={(event) => {
                event.preventDefault();
                onModelValueChange(option.value);
                setOpen(false);
              }}
            >
              {option.preview ? (
                <span
                  className="jse-enum-select__swatch"
                  style={{ background: option.preview.color }}
                  aria-hidden="true"
                />
              ) : (
                <span>{option.label}</span>
              )}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function EnumFormField(props: FormFieldProps) {
  const { schema, document, scope, label, i18nKey, readonly } = props;
  const { fieldSchema, value, setValue } = useScopedField(schema, scope, document);
  const { resolvedSchema, displayLabel, description } = useFormFieldLabel(
    schema,
    scope,
    label,
    fieldSchema,
    i18nKey,
  );

  const enumValues = useMemo(() => resolvedSchema?.enumValues ?? [], [resolvedSchema]);
  const options = useMemo(
    () =>
      enumValues.map((option) => ({
        value: option,
        label: String(option),
        preview: resolveFormatPreview(String(option)),
      })),
    [enumValues],
  );
  const usePreviewList = options.some((option) => option.preview);

  return (
    <JseSchemaFormField label={displayLabel} description={description} scope={scope}>
      {usePreviewList ? (
        <EnumPreviewSelect
          modelValue={typeof value === "string" || typeof value === "number" ? value : ""}
          options={options}
          disabled={readonly}
          onModelValueChange={setValue}
        />
      ) : (
        <JseSelect
          modelValue={typeof value === "string" || typeof value === "number" ? value : ""}
          className="jse-field__input"
          disabled={readonly}
          onModelValueChange={(next) => setValue(next)}
        >
          {value == null || value === "" ? <option value=""></option> : null}
          {enumValues.map((option) => (
            <option key={String(option)} value={option as string | number}>
              {String(option)}
            </option>
          ))}
        </JseSelect>
      )}
    </JseSchemaFormField>
  );
}
