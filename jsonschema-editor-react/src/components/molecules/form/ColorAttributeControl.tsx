import { cssColorToInputValue } from "../../../utils/color-input.js";

export function ColorAttributeControl({
  modelValue,
  label,
  readonly,
  onModelValueChange,
}: {
  modelValue: string;
  label: string;
  readonly?: boolean;
  onModelValueChange: (value: string) => void;
}) {
  return (
    <div className="jse-color-field">
      <input
        className="jse-color-attribute__picker"
        type="color"
        value={cssColorToInputValue(modelValue)}
        disabled={readonly}
        aria-label={label}
        onChange={(event) => onModelValueChange(event.target.value)}
      />
    </div>
  );
}
