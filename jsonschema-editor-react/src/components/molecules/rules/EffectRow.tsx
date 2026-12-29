import type { ReactNode } from "react";
import { JseButton } from "../../atoms/JseButton.js";
import { JseIconButton } from "../../atoms/JseIconButton.js";
import { RuleFieldSelect } from "./RuleFieldSelect.js";

export interface EffectRowProps {
  fieldKey: string;
  fields: readonly { value: string; label: string }[];
  propertyLabel: string;
  labels: { field: string; property: string; choose: string; remove: string };
  editing: boolean;
  readonly?: boolean;
  valueInput?: ReactNode;
  picker?: ReactNode;
  onFieldChange: (value: string) => void;
  onChoose: () => void;
  onRemove: () => void;
}

export function EffectRow({
  fieldKey,
  fields,
  propertyLabel,
  labels,
  editing,
  readonly,
  valueInput,
  picker,
  onFieldChange,
  onChoose,
  onRemove,
}: EffectRowProps) {
  return (
    <div className="jse-effect-row">
      <div className="jse-rule-row">
        <RuleFieldSelect label={labels.field} value={fieldKey} options={fields} disabled={readonly} onChange={onFieldChange} />
        <div className="jse-rule-control">
          <span className="jse-rule-control__label">{labels.property}</span>
          <JseButton
            aria-expanded={editing}
            aria-label={`${labels.choose}: ${propertyLabel}`}
            disabled={readonly}
            onClick={onChoose}
          >
            {propertyLabel}
          </JseButton>
        </div>
        <JseIconButton label={labels.remove} variant="danger" disabled={readonly} onClick={onRemove}>
          ×
        </JseIconButton>
      </div>
      {picker}
      {valueInput}
    </div>
  );
}
