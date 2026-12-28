import { JseTextarea } from "../../atoms/JseTextarea.js";
import { JseFormField } from "../JseFormField.js";
import type { AttributeControlProps } from "../../../types/attribute-control-props.js";

export function DescriptionAttributeControl({
  label,
  readonly,
  modelValue,
  onModelValueChange,
}: AttributeControlProps) {
  return (
    <JseFormField label={label}>
      <JseTextarea
        modelValue={typeof modelValue === "string" ? modelValue : String(modelValue ?? "")}
        readOnly={readonly}
        rows={3}
        onModelValueChange={(value) => onModelValueChange?.(value)}
      />
    </JseFormField>
  );
}
