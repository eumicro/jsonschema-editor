import { useEffect, useId, useState } from "react";
import { formatConditionInput, parseConditionInput } from "@jsonschema-editor/ui-schema/rules";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import type { ConditionInputProps } from "../../../registry/condition-input-registry.js";
import { JseInput } from "../../atoms/JseInput.js";
import { JseSelect } from "../../atoms/JseSelect.js";

/** Default value input for condition rows. */
export function ConditionValueInput({ condition, label, readonly, onChange }: ConditionInputProps) {
  const { t } = useJseI18n();
  const id = useId();
  const formatted = formatConditionInput(condition.value);
  const [text, setText] = useState(formatted);
  const { input, fieldType, choices } = condition;

  useEffect(() => {
    setText((current) =>
      formatConditionInput(parseConditionInput(current, fieldType, input)) === formatted ? current : formatted,
    );
  }, [fieldType, formatted, input]);

  if (input === "none") return null;

  const numeric = input === "number" || input === "count" || (input === "value" && (fieldType === "number" || fieldType === "integer"));
  const selectOptions =
    input === "value" && choices?.length
      ? choices.map((choice) => ({ value: formatConditionInput(choice), label: formatConditionInput(choice), raw: choice }))
      : input === "value" && fieldType === "boolean"
        ? [
            { value: "true", label: t("rules.values.yes"), raw: true },
            { value: "false", label: t("rules.values.no"), raw: false },
          ]
        : undefined;

  return (
    <div className="jse-rule-control">
      <label className="jse-rule-control__label" htmlFor={id}>
        {label}
      </label>
      {selectOptions ? (
        <JseSelect
          id={id}
          modelValue={formatted}
          disabled={readonly}
          onModelValueChange={(next) => {
            const option = selectOptions.find((entry) => entry.value === String(next));
            if (option) onChange(option.raw);
          }}
        >
          {selectOptions.some((entry) => entry.value === formatted) ? null : <option value={formatted}>{formatted}</option>}
          {selectOptions.map((entry) => (
            <option key={entry.value} value={entry.value}>
              {entry.label}
            </option>
          ))}
        </JseSelect>
      ) : (
        <JseInput
          id={id}
          type={numeric ? "number" : "text"}
          min={input === "count" ? 0 : undefined}
          modelValue={text}
          disabled={readonly}
          aria-invalid={condition.valid ? undefined : true}
          onModelValueChange={(next) => {
            setText(next);
            onChange(parseConditionInput(next, fieldType, input));
          }}
        />
      )}
    </div>
  );
}
