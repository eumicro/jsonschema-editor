import { useId, useMemo, useState } from "react";
import { listFormatPlugins, resolveFormatPreview } from "@jsonschema-editor/json-schema";
import { JseInput } from "../../atoms/JseInput.js";
import { JseFormField } from "../JseFormField.js";
import { useJseI18n } from "../../../context/JseI18nContext.js";
import type { AttributeControlProps } from "../../../types/attribute-control-props.js";

function optionLabel(
  format: { name: string; label?: string; labelKey?: string },
  t: (key: string) => string,
): string {
  if (format.labelKey) return t(format.labelKey);
  return format.label ?? format.name;
}

export function FormatAttributeControl({
  label,
  readonly,
  modelValue,
  onModelValueChange,
}: AttributeControlProps) {
  const listId = useId();
  const { t } = useJseI18n();
  const formats = listFormatPlugins();
  const [open, setOpen] = useState(false);
  const value = typeof modelValue === "string" ? modelValue : String(modelValue ?? "");

  const entries = useMemo(() => {
    const query = value.trim().toLowerCase();
    const options = formats.map((format) => ({
      value: format.name,
      label: optionLabel(format, t),
      preview: resolveFormatPreview(format.name),
    }));
    const typed = value.trim();
    const typedListed = options.some((entry) => entry.value === typed);
    const visible = options.filter((entry) => {
      if (!query) return true;
      return entry.value.toLowerCase().includes(query) || entry.label.toLowerCase().includes(query);
    });
    if (typed && !typedListed) {
      visible.unshift({
        value: typed,
        label: typed,
        preview: resolveFormatPreview(typed),
      });
    }
    return visible;
  }, [formats, t, value]);

  return (
    <JseFormField label={label}>
      <div className="jse-format-combobox">
        <JseInput
          modelValue={value}
          readOnly={readonly}
          role="combobox"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={open}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onModelValueChange={(next) => onModelValueChange?.(next)}
        />
        {open && !readonly ? (
          <div id={listId} className="jse-format-combobox__list" role="listbox">
            {entries.map((entry) => (
              <div
                key={entry.value}
                role="option"
                tabIndex={-1}
                className="jse-format-combobox__option"
                onMouseDown={(event) => {
                  event.preventDefault();
                  onModelValueChange?.(entry.value);
                  setOpen(false);
                }}
              >
                {entry.preview ? (
                  <span
                    className="jse-format-combobox__swatch"
                    style={{ background: entry.preview.color }}
                    aria-hidden="true"
                  />
                ) : null}
                <span>{entry.label}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </JseFormField>
  );
}
