import { StringSchema } from "@jsonschema-editor/json-schema";
import { formatIsoDateForLocale, formatIsoDateTimeForLocale } from "@jsonschema-editor/ui-schema";
import { JseInput } from "../../atoms/JseInput.js";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import { useFormFieldLabel } from "../../../hooks/useFormFieldLabel.js";
import { useScopedField } from "../../../hooks/useScopedField.js";
import type { FormFieldProps } from "../../../types/form-field-props.js";
import { JseSchemaFormField } from "./JseSchemaFormField.js";

export function StringFormField({
  schema,
  document,
  scope,
  label,
  i18nKey,
  readonly,
}: FormFieldProps) {
  const { locale } = useJseI18n();
  const { fieldSchema, value, setValue } = useScopedField(schema, scope, document);
  const { resolvedSchema, displayLabel, description } = useFormFieldLabel(
    schema,
    scope,
    label,
    fieldSchema,
    i18nKey,
  );

  let inputType = "text";
  if (resolvedSchema instanceof StringSchema) {
    if (resolvedSchema.format === "date") inputType = "date";
    else if (resolvedSchema.format === "date-time") inputType = "datetime-local";
  }

  const raw = typeof value === "string" ? value : String(value ?? "");
  const localeDateLabel =
    inputType === "date"
      ? formatIsoDateForLocale(raw, locale)
      : inputType === "datetime-local"
        ? formatIsoDateTimeForLocale(raw, locale)
        : "";
  const isDateInput = inputType === "date" || inputType === "datetime-local";

  return (
    <JseSchemaFormField label={displayLabel} description={description} scope={scope}>
      {isDateInput ? (
        <div className={`jse-date-input${localeDateLabel ? " jse-date-input--filled" : ""}`}>
          {localeDateLabel ? (
            <span className="jse-date-input__display" aria-hidden="true">
              {localeDateLabel}
            </span>
          ) : null}
          <JseInput
            className="jse-field__input"
            type={inputType}
            lang={locale}
            modelValue={raw}
            disabled={readonly}
            onModelValueChange={setValue}
          />
        </div>
      ) : (
        <JseInput
          className="jse-field__input"
          type={inputType}
          modelValue={raw}
          disabled={readonly}
          onModelValueChange={setValue}
        />
      )}
    </JseSchemaFormField>
  );
}
